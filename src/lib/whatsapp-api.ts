import crypto from "node:crypto";
import type { BotReply } from "@/lib/bot/types";

export const WHATSAPP_TEMPLATES = {
  HELLO_WORLD: "hello_world",
  RECORDATORIO_RESERVA: "recordatorio_reserva",
  PEDIDO_RESENA: "pedido_resena",
} as const;

export function getWhatsAppConfig() {
  const token = process.env.WHATSAPP_TOKEN?.trim() || "";
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || "";
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim() || "";
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim() || "";
  const graphVersion =
    process.env.WHATSAPP_GRAPH_VERSION?.trim() || "v21.0";

  return {
    token,
    phoneNumberId,
    verifyToken,
    appSecret,
    graphVersion,
    isSendingEnabled: Boolean(token && phoneNumberId),
    isWebhookEnabled: Boolean(verifyToken && appSecret),
  };
}

/**
 * Valida la firma X-Hub-Signature-256 enviada por Meta usando HMAC-SHA256.
 */
export function verifyWhatsAppSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  appSecret: string
): boolean {
  if (!signatureHeader || !appSecret) return false;
  if (!signatureHeader.startsWith("sha256=")) return false;

  const providedHex = signatureHeader.slice("sha256=".length).trim();
  if (!/^[0-9a-fA-F]{64}$/.test(providedHex)) return false;

  const expectedHex = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  const providedBuf = Buffer.from(providedHex, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (providedBuf.length !== expectedBuf.length) return false;

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * Convierte una respuesta del bot al formato JSON oficial de WhatsApp Cloud API.
 */
export function buildGraphMessagePayload(
  toPhone: string,
  reply: BotReply
): Record<string, unknown> {
  const to = toPhone.replace(/\D/g, "");

  if (reply.type === "buttons") {
    return {
      messaging_product: "whatsapp",
      to,
      type: "interactive",
      interactive: {
        type: "button",
        body: { text: reply.body },
        action: {
          buttons: reply.buttons.slice(0, 3).map((b) => ({
            type: "reply",
            reply: {
              id: b.id,
              title: b.title.slice(0, 20),
            },
          })),
        },
      },
    };
  }

  if (reply.type === "list") {
    return {
      messaging_product: "whatsapp",
      to,
      type: "interactive",
      interactive: {
        type: "list",
        body: { text: reply.body },
        action: {
          button: reply.buttonLabel.slice(0, 20),
          sections: [
            {
              title: "Opciones",
              rows: reply.rows.slice(0, 10).map((r) => ({
                id: r.id,
                title: r.title.slice(0, 24),
                ...(r.description
                  ? { description: r.description.slice(0, 72) }
                  : {}),
              })),
            },
          ],
        },
      },
    };
  }

  return {
    messaging_product: "whatsapp",
    to,
    type: "text",
    text: {
      preview_url: false,
      body: reply.body,
    },
  };
}

export async function sendWhatsAppReply(
  toPhone: string,
  reply: BotReply
): Promise<{ sent: boolean; waMessageId?: string; error?: string }> {
  const cfg = getWhatsAppConfig();
  if (!cfg.isSendingEnabled) {
    return { sent: false, error: "WhatsApp Cloud API no configurada." };
  }

  const endpoint = `https://graph.facebook.com/${cfg.graphVersion}/${cfg.phoneNumberId}/messages`;
  const payload = buildGraphMessagePayload(toPhone, reply);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const text = await res.text();
      return { sent: false, error: `HTTP ${res.status}: ${text}` };
    }

    const data = (await res.json()) as {
      messages?: Array<{ id?: string }>;
    };
    return { sent: true, waMessageId: data.messages?.[0]?.id };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Error de red",
    };
  }
}

export async function sendWhatsAppText(
  toPhone: string,
  body: string
): Promise<{ sent: boolean; waMessageId?: string; error?: string }> {
  return sendWhatsAppReply(toPhone, { type: "text", body });
}
