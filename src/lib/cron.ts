import { and, eq, or } from "drizzle-orm";
import { db, type Database } from "@/lib/db";
import {
  auditLog,
  guests,
  reservations,
  rooms,
  waConversations,
  waMessages,
} from "@/db/schema";
import { releaseExpiredHolds } from "@/lib/availability";
import { addDaysISO, formatDateLima, todayLimaISO } from "@/lib/dates";
import { normalizePhoneE164 } from "@/lib/guests";
import { purgeExpiredProofFiles } from "@/lib/payment-proofs";
import { publishDueScheduledContent } from "@/lib/marketing";
import {
  getWhatsAppConfig,
  sendWhatsAppText,
  WHATSAPP_TEMPLATES,
} from "@/lib/whatsapp-api";

async function recordAutomatedWaMessage(
  params: {
    phone: string;
    guestId: string;
    body: string;
    sendLive: boolean;
  },
  database: Database
): Promise<void> {
  const normalizedPhone = normalizePhoneE164(params.phone);
  if (!normalizedPhone) return;

  let [conv] = await database
    .select()
    .from(waConversations)
    .where(eq(waConversations.phone, normalizedPhone))
    .limit(1);

  if (!conv) {
    [conv] = await database
      .insert(waConversations)
      .values({
        phone: normalizedPhone,
        guestId: params.guestId,
        state: "MENU",
        data: {},
        handoff: false,
        unknownCount: 0,
        lastMessageAt: new Date(),
      })
      .returning();
  }

  let waMessageId: string | null = null;
  if (params.sendLive) {
    const res = await sendWhatsAppText(normalizedPhone, params.body);
    waMessageId = res.waMessageId ?? null;
  }

  await database.insert(waMessages).values({
    conversationId: conv.id,
    waMessageId,
    direction: "out",
    sender: "bot",
    body: params.body,
  });

  await database
    .update(waConversations)
    .set({ lastMessageAt: new Date() })
    .where(eq(waConversations.id, conv.id));
}

export async function runDailyCronJob(
  database: Database = db,
  now: Date = new Date()
): Promise<{
  releasedHolds: number;
  arrivalReminders: number;
  reviewRequests: number;
  templatesUsed: readonly string[];
}> {
  const today = todayLimaISO(now);
  const tomorrow = addDaysISO(today, 1);
  const yesterday = addDaysISO(today, -1);

  // 1. Liberar holds vencidos (SPEC §6.3 y §8)
  const releasedHolds = await releaseExpiredHolds(database, now);

  const cfg = getWhatsAppConfig();
  const sendLive = cfg.isSendingEnabled;

  // 2. Recordatorio a llegadas de mañana (plantilla recordatorio_reserva)
  const tomorrowArrivals = await database
    .select({
      reservationId: reservations.id,
      code: reservations.code,
      checkIn: reservations.checkIn,
      roomNumber: rooms.number,
      guestId: guests.id,
      firstName: guests.firstName,
      phone: guests.phone,
    })
    .from(reservations)
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .innerJoin(rooms, eq(reservations.roomId, rooms.id))
    .where(
      and(
        eq(reservations.checkIn, tomorrow),
        or(
          eq(reservations.status, "confirmada"),
          eq(reservations.status, "pendiente_pago")
        )
      )
    );

  let arrivalReminders = 0;
  for (const row of tomorrowArrivals) {
    if (!row.phone) continue;
    const msg = `[Plantilla: ${WHATSAPP_TEMPLATES.RECORDATORIO_RESERVA}] Hola ${row.firstName}, te recordamos tu reserva ${row.code} (Hab. ${row.roomNumber}) en el Hostal La Bombonera para mañana ${formatDateLima(row.checkIn)}. Check-in desde las 13:00 en Calle Arequipa 712, Chepén.`;
    await recordAutomatedWaMessage(
      {
        phone: row.phone,
        guestId: row.guestId,
        body: msg,
        sendLive,
      },
      database
    );
    arrivalReminders++;
  }

  // 3. Pedido de reseña a salidas de ayer (plantilla pedido_resena)
  const yesterdayDepartures = await database
    .select({
      reservationId: reservations.id,
      code: reservations.code,
      guestId: guests.id,
      firstName: guests.firstName,
      phone: guests.phone,
    })
    .from(reservations)
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .where(
      and(
        eq(reservations.checkOut, yesterday),
        eq(reservations.status, "finalizada")
      )
    );

  let reviewRequests = 0;
  for (const row of yesterdayDepartures) {
    if (!row.phone) continue;
    const msg = `[Plantilla: ${WHATSAPP_TEMPLATES.PEDIDO_RESENA}] ¡Hola ${row.firstName}! Gracias por hospedarte en el Hostal La Bombonera (reserva ${row.code}). ¿Cómo fue tu descanso en Chepén? Tu opinión nos ayuda a seguir mejorando.`;
    await recordAutomatedWaMessage(
      {
        phone: row.phone,
        guestId: row.guestId,
        body: msg,
        sendLive,
      },
      database
    );
    reviewRequests++;
  }

  const purgedProofFiles = await purgeExpiredProofFiles(90, database);
  const scheduledEditorial = await publishDueScheduledContent(database);

  await database.insert(auditLog).values({
    userId: null,
    action: "cron_diario",
    entity: "system",
    entityId: today,
    detail: {
      releasedHolds,
      arrivalReminders,
      reviewRequests,
      purgedProofFiles,
      scheduledEditorial,
      sendLive,
      templates: [
        WHATSAPP_TEMPLATES.RECORDATORIO_RESERVA,
        WHATSAPP_TEMPLATES.PEDIDO_RESENA,
      ],
    },
  });

  return {
    releasedHolds,
    arrivalReminders,
    reviewRequests,
    templatesUsed: [
      WHATSAPP_TEMPLATES.RECORDATORIO_RESERVA,
      WHATSAPP_TEMPLATES.PEDIDO_RESENA,
    ],
  };
}
