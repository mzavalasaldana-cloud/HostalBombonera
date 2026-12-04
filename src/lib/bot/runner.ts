import { asc, eq } from "drizzle-orm";
import { db, type Database } from "@/lib/db";
import {
  auditLog,
  consents,
  guests,
  reservations,
  roomTypes,
  settings,
  waConversations,
  waMessages,
} from "@/db/schema";
import {
  AvailabilityError,
  createReservationWithAssignment,
  getAvailabilityByRoomType,
} from "@/lib/availability";
import { normalizePhoneE164, revokePromotionalConsent } from "@/lib/guests";
import { computeReceptionHoldExpiry } from "@/lib/public-booking";
import {
  DEFAULT_FAQ_ITEMS,
  DEFAULT_HOSTEL_INFO,
  getPublicSiteUrl,
} from "@/lib/public-constants";
import { handleIncoming } from "./engine";
import type { BotDeps, BotReply, BotStateName } from "./types";

export interface WhatsAppSender {
  sendReply: (phone: string, reply: BotReply) => Promise<void>;
}

export const simulatedWhatsAppSender: WhatsAppSender = {
  async sendReply() {
    // El simulador persiste en wa_messages y muestra la respuesta directamente en el panel
  },
};

async function loadBotDeps(
  database: Database,
  now: Date = new Date()
): Promise<BotDeps> {
  const [settingRows, typeRows] = await Promise.all([
    database.select().from(settings),
    database.select().from(roomTypes).orderBy(asc(roomTypes.basePrice)),
  ]);

  const settingsMap = new Map(settingRows.map((s) => [s.key, s.value]));
  const infoRaw = settingsMap.get("hostel_info") as
    | Partial<BotDeps["hostelInfo"]>
    | undefined;
  const policiesRaw = settingsMap.get("policies") as
    | { checkInTime?: string; checkOutTime?: string }
    | undefined;
  const faqRaw = settingsMap.get("faq") as
    | Array<{ question: string; answer: string }>
    | undefined;

  return {
    now,
    appUrl: getPublicSiteUrl(),
    hostelInfo: {
      name: infoRaw?.name ?? DEFAULT_HOSTEL_INFO.name,
      address: infoRaw?.address ?? DEFAULT_HOSTEL_INFO.address,
      reference: DEFAULT_HOSTEL_INFO.reference,
      phone: infoRaw?.phone ?? DEFAULT_HOSTEL_INFO.phoneDisplay,
      checkInTime: policiesRaw?.checkInTime ?? DEFAULT_HOSTEL_INFO.checkInTime,
      checkOutTime:
        policiesRaw?.checkOutTime ?? DEFAULT_HOSTEL_INFO.checkOutTime,
    },
    faq:
      Array.isArray(faqRaw) && faqRaw.length > 0
        ? faqRaw
        : DEFAULT_FAQ_ITEMS.map((f) => ({
            question: f.question,
            answer: f.answer,
          })),
    roomTypesSummary: typeRows.map((t) => ({
      code: t.code,
      name: t.name,
      basePrice: Number(t.basePrice),
      capacity: t.capacity,
    })),
    checkAvailability: async ({ checkIn, checkOut, guestsCount }) => {
      const avail = await getAvailabilityByRoomType(
        { checkIn, checkOut, guestsCount, now },
        database
      );
      return avail.map((a) => ({
        roomTypeId: a.roomTypeId,
        code: a.code,
        name: a.name,
        capacity: a.capacity,
        basePrice: a.basePrice,
        total: a.total,
        availableCount: a.availableCount,
      }));
    },
  };
}

export async function processIncomingWhatsAppMessage(
  params: {
    phone: string;
    body: string;
    interactiveId?: string | null;
    waMessageId?: string | null;
    sender?: WhatsAppSender;
  },
  database: Database = db
): Promise<{
  deduplicated: boolean;
  conversationId: string;
  replies: BotReply[];
  state: BotStateName;
  handoff: boolean;
  createdReservationCode: string | null;
}> {
  const normalizedPhone = normalizePhoneE164(params.phone) ?? params.phone.trim();
  const sender = params.sender ?? simulatedWhatsAppSender;
  const now = new Date();

  // Idempotencia por wa_message_id (SPEC §8)
  if (params.waMessageId) {
    const [existingMsg] = await database
      .select({ id: waMessages.id, conversationId: waMessages.conversationId })
      .from(waMessages)
      .where(eq(waMessages.waMessageId, params.waMessageId))
      .limit(1);

    if (existingMsg) {
      return {
        deduplicated: true,
        conversationId: existingMsg.conversationId,
        replies: [],
        state: "MENU",
        handoff: false,
        createdReservationCode: null,
      };
    }
  }

  let [conversation] = await database
    .select()
    .from(waConversations)
    .where(eq(waConversations.phone, normalizedPhone))
    .limit(1);

  if (!conversation) {
    const [existingGuest] = await database
      .select({ id: guests.id })
      .from(guests)
      .where(eq(guests.phone, normalizedPhone))
      .limit(1);

    [conversation] = await database
      .insert(waConversations)
      .values({
        phone: normalizedPhone,
        guestId: existingGuest?.id ?? null,
        state: "MENU",
        data: {},
        handoff: false,
        unknownCount: 0,
        lastMessageAt: now,
      })
      .returning();
  }

  // Registrar mensaje entrante del cliente
  await database.insert(waMessages).values({
    conversationId: conversation.id,
    waMessageId: params.waMessageId ?? null,
    direction: "in",
    body: params.body,
    sender: "cliente",
    createdAt: now,
  });

  const deps = await loadBotDeps(database, now);
  const result = await handleIncoming(
    {
      id: conversation.id,
      phone: conversation.phone,
      guestId: conversation.guestId,
      state: conversation.state,
      data: conversation.data,
      handoff: conversation.handoff,
      unknownCount: conversation.unknownCount,
    },
    { body: params.body, interactiveId: params.interactiveId },
    deps
  );

  let nextGuestId = conversation.guestId;
  let finalState = result.newState;
  const finalData = { ...result.newData };
  const finalReplies = [...result.replies];
  let createdReservationCode: string | null = null;

  for (const action of result.actions) {
    if (action.type === "REVOKE_PROMOTIONS") {
      let targetGuestId = nextGuestId;
      if (!targetGuestId) {
        const [g] = await database
          .select({ id: guests.id })
          .from(guests)
          .where(eq(guests.phone, normalizedPhone))
          .limit(1);
        targetGuestId = g?.id ?? null;
      }
      if (targetGuestId) {
        await revokePromotionalConsent(
          {
            guestId: targetGuestId,
            userId: null,
            reason: "comando_baja_whatsapp",
          },
          database
        );
      }
    }

    if (action.type === "NOTIFY_HANDOFF") {
      await database.insert(auditLog).values({
        userId: null,
        action: "derivacion_whatsapp",
        entity: "wa_conversations",
        entityId: conversation.id,
        detail: {
          phone: normalizedPhone,
          reason: action.reason,
        },
      });
    }

    if (action.type === "CREATE_WHATSAPP_RESERVATION") {
      const p = action.payload;
      try {
        const created = await database.transaction(async (tx) => {
          const txDb = tx as unknown as Database;

          let guestId = nextGuestId;
          if (!guestId) {
            const [existingGuest] = await tx
              .select({ id: guests.id })
              .from(guests)
              .where(eq(guests.phone, normalizedPhone))
              .limit(1);
            if (existingGuest) {
              guestId = existingGuest.id;
            }
          }

          if (guestId) {
            await tx
              .update(guests)
              .set({
                firstName: p.firstName,
                lastName: p.lastName,
              })
              .where(eq(guests.id, guestId));
          } else {
            const [newGuest] = await tx
              .insert(guests)
              .values({
                firstName: p.firstName,
                lastName: p.lastName,
                phone: normalizedPhone,
                segment: "otro",
                sourceChannel: "whatsapp",
              })
              .returning();
            guestId = newGuest.id;
          }

          await tx.insert(consents).values({
            guestId,
            purpose: "reserva",
            granted: true,
            medium: "whatsapp",
          });

          if (p.acceptPromotions) {
            await tx.insert(consents).values({
              guestId,
              purpose: "promociones",
              granted: true,
              medium: "whatsapp",
            });
          }

          const resObj = await createReservationWithAssignment(
            {
              guestId,
              roomTypeId: p.roomTypeId,
              checkIn: p.checkIn,
              checkOut: p.checkOut,
              adults: p.adults,
              children: 0,
              channel: "whatsapp",
              status: "pendiente_pago",
              holdMinutes: 15,
              arrivalTime: p.arrivalTime,
              notes:
                p.paymentMode === "recepcion"
                  ? `[WhatsApp: pagará en recepción — llegada ${p.arrivalTime}]`
                  : "[WhatsApp: Yape/Plin simulado — pendiente de verificar]",
            },
            txDb
          );

          const receptionExpiry =
            p.paymentMode === "recepcion" && p.arrivalTime
              ? computeReceptionHoldExpiry(p.checkIn, p.arrivalTime, now)
              : undefined;

          await tx
            .update(reservations)
            .set({
              invoiceType: p.invoiceType,
              ruc: p.ruc,
              ...(receptionExpiry ? { holdExpiresAt: receptionExpiry } : {}),
            })
            .where(eq(reservations.id, resObj.reservation.id));

          await tx.insert(auditLog).values({
            userId: null,
            action: "crear_reserva_whatsapp",
            entity: "reservations",
            entityId: resObj.reservation.id,
            detail: {
              code: resObj.reservation.code,
              roomNumber: resObj.room.number,
              phone: normalizedPhone,
            },
          });

          return {
            guestId,
            code: resObj.reservation.code,
            roomNumber: resObj.room.number,
          };
        });

        nextGuestId = created.guestId;
        createdReservationCode = created.code;
        finalData.reservationCode = created.code;

        if (finalReplies.length > 0) {
          const lastIdx = finalReplies.length - 1;
          finalReplies[lastIdx] = {
            ...finalReplies[lastIdx],
            body: `*Código de reserva: ${created.code}* (Hab. ${created.roomNumber})\n\n${finalReplies[lastIdx].body}`,
          };
        }
      } catch (err) {
        if (err instanceof AvailabilityError && err.code === "NO_AVAILABILITY") {
          finalState = "BOOK_CHECK_IN";
          finalReplies.splice(0, finalReplies.length, {
            type: "text",
            body: "Lo sentimos, la última habitación disponible para esas fechas se ocupó hace un instante. Escribe otra fecha de ingreso o *menú* para reiniciar.",
          });
        } else {
          throw err;
        }
      }
    }
  }

  await database
    .update(waConversations)
    .set({
      guestId: nextGuestId,
      state: finalState,
      data: finalData as Record<string, unknown>,
      handoff: result.newHandoff,
      unknownCount: result.newUnknownCount,
      lastMessageAt: new Date(),
    })
    .where(eq(waConversations.id, conversation.id));

  for (const reply of finalReplies) {
    await database.insert(waMessages).values({
      conversationId: conversation.id,
      direction: "out",
      body: reply.body,
      sender: "bot",
      createdAt: new Date(),
    });
    await sender.sendReply(normalizedPhone, reply);
  }

  return {
    deduplicated: false,
    conversationId: conversation.id,
    replies: finalReplies,
    state: finalState,
    handoff: result.newHandoff,
    createdReservationCode,
  };
}
