"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog, waConversations, waMessages } from "@/db/schema";
import { getSession } from "@/lib/auth";
import {
  processIncomingWhatsAppMessage,
  simulatedWhatsAppSender,
} from "@/lib/bot/runner";
import type { BotReply } from "@/lib/bot/types";
import { normalizePhoneE164 } from "@/lib/guests";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";
import { sendWhatsAppText } from "@/lib/whatsapp-api";

export interface WhatsAppActionFeedback {
  ok: boolean;
  message: string | null;
}

function revalidateWhatsAppPaths(): void {
  revalidatePath("/panel");
  revalidatePath("/panel/whatsapp");
  revalidatePath("/panel/whatsapp/simulador");
  revalidatePath("/panel/calendario");
  revalidatePath("/panel/reservas");
  revalidatePath("/panel/huespedes");
}

const replySchema = z.object({
  conversationId: z.string().uuid("Conversación inválida."),
  body: z.string().trim().min(1, "Escribe un mensaje para enviar."),
});

export async function sendReceptionReplyAction(
  _prev: WhatsAppActionFeedback,
  formData: FormData
): Promise<WhatsAppActionFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const parsed = replySchema.safeParse({
      conversationId: formData.get("conversationId"),
      body: formData.get("body"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Mensaje inválido.",
      };
    }

    const [conv] = await db
      .select()
      .from(waConversations)
      .where(eq(waConversations.id, parsed.data.conversationId))
      .limit(1);

    if (!conv) {
      return { ok: false, message: "Conversación no encontrada." };
    }

    const sendRes = await sendWhatsAppText(conv.phone, parsed.data.body);

    await db.insert(waMessages).values({
      conversationId: conv.id,
      waMessageId: sendRes.waMessageId ?? null,
      direction: "out",
      sender: "recepcion",
      body: parsed.data.body,
    });

    await db
      .update(waConversations)
      .set({ lastMessageAt: new Date() })
      .where(eq(waConversations.id, conv.id));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "responder_whatsapp_recepcion",
      entity: "wa_conversations",
      entityId: conv.id,
      detail: {
        phone: conv.phone,
        sentViaMeta: sendRes.sent,
      },
    });

    revalidateWhatsAppPaths();
    return {
      ok: true,
      message: sendRes.sent
        ? "Mensaje enviado por WhatsApp Cloud API."
        : "Mensaje guardado en historial (modo sin credenciales Meta).",
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    console.error("Error enviando respuesta WhatsApp:", err);
    return { ok: false, message: "No se pudo enviar el mensaje." };
  }
}

export async function returnToBotAction(
  formData: FormData
): Promise<void> {
  const session = assertAuthorizedSession(await getSession(), [
    "propietario",
    "recepcion",
  ]);

  const conversationId = String(formData.get("conversationId") ?? "");
  if (!z.string().uuid().safeParse(conversationId).success) {
    return;
  }

  await db
    .update(waConversations)
    .set({
      handoff: false,
      state: "MENU",
      unknownCount: 0,
    })
    .where(eq(waConversations.id, conversationId));

  await db.insert(auditLog).values({
    userId: session.userId,
    action: "devolver_conversacion_al_bot",
    entity: "wa_conversations",
    entityId: conversationId,
    detail: {},
  });

  revalidateWhatsAppPaths();
}

export interface SimulatorSendResult {
  ok: boolean;
  error: string | null;
  replies: BotReply[];
  state: string;
  handoff: boolean;
  createdReservationCode: string | null;
}

const simulatorInputSchema = z.object({
  phone: z.string().trim().min(7, "Ingresa un celular válido para simular."),
  body: z.string().trim().min(1, "Escribe un mensaje."),
  interactiveId: z.string().optional().nullable(),
});

export async function simulateIncomingAction(input: {
  phone: string;
  body: string;
  interactiveId?: string | null;
}): Promise<SimulatorSendResult> {
  try {
    assertAuthorizedSession(await getSession(), ["propietario", "recepcion"]);

    const parsed = simulatorInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Entrada inválida.",
        replies: [],
        state: "MENU",
        handoff: false,
        createdReservationCode: null,
      };
    }

    const result = await processIncomingWhatsAppMessage({
      phone: parsed.data.phone,
      body: parsed.data.body,
      interactiveId: parsed.data.interactiveId ?? null,
      sender: simulatedWhatsAppSender,
    });

    revalidateWhatsAppPaths();
    return {
      ok: true,
      error: null,
      replies: result.replies,
      state: result.state,
      handoff: result.handoff,
      createdReservationCode: result.createdReservationCode,
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return {
        ok: false,
        error: err.message,
        replies: [],
        state: "MENU",
        handoff: false,
        createdReservationCode: null,
      };
    }
    console.error("Error en simulador WhatsApp:", err);
    return {
      ok: false,
      error: "Ocurrió un error al procesar el mensaje en la prueba del bot.",
      replies: [],
      state: "MENU",
      handoff: false,
      createdReservationCode: null,
    };
  }
}

export async function resetSimulatorConversationAction(
  rawPhone: string
): Promise<void> {
  assertAuthorizedSession(await getSession(), ["propietario", "recepcion"]);
  const phone = normalizePhoneE164(rawPhone) ?? rawPhone.trim();

  await db
    .update(waConversations)
    .set({
      state: "MENU",
      data: {},
      handoff: false,
      unknownCount: 0,
    })
    .where(eq(waConversations.phone, phone));

  revalidateWhatsAppPaths();
}
