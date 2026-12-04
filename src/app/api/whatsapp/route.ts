import { after, NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { processIncomingWhatsAppMessage } from "@/lib/bot/runner";
import {
  getWhatsAppConfig,
  sendWhatsAppReply,
  verifyWhatsAppSignature,
} from "@/lib/whatsapp-api";

const waWebhookMessageSchema = z.object({
  id: z.string(),
  from: z.string(),
  type: z.string(),
  text: z.object({ body: z.string() }).optional(),
  button: z.object({ text: z.string(), payload: z.string().optional() }).optional(),
  interactive: z
    .object({
      type: z.string().optional(),
      button_reply: z
        .object({ id: z.string(), title: z.string() })
        .optional(),
      list_reply: z
        .object({ id: z.string(), title: z.string() })
        .optional(),
    })
    .optional(),
});

const waWebhookPayloadSchema = z.object({
  object: z.string().optional(),
  entry: z
    .array(
      z.object({
        changes: z
          .array(
            z.object({
              value: z
                .object({
                  messages: z.array(waWebhookMessageSchema).optional(),
                })
                .optional(),
            })
          )
          .optional(),
      })
    )
    .optional(),
});

export async function GET(request: NextRequest) {
  const cfg = getWhatsAppConfig();
  if (!cfg.verifyToken) {
    return NextResponse.json(
      { error: "Webhook de WhatsApp desactivado en este entorno." },
      { status: 503 }
    );
  }

  const { searchParams } = request.nextUrl;
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === cfg.verifyToken && challenge) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json(
    { error: "Token de verificación inválido." },
    { status: 403 }
  );
}

export async function POST(request: NextRequest) {
  const cfg = getWhatsAppConfig();

  // Si faltan variables de WhatsApp, el webhook queda desactivado sin romper el sistema (SPEC §8)
  if (!cfg.appSecret) {
    return NextResponse.json({
      ok: true,
      disabled: true,
      message: "Webhook desactivado (sin WHATSAPP_APP_SECRET).",
    });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifyWhatsAppSignature(rawBody, signature, cfg.appSecret)) {
    return NextResponse.json(
      { error: "Firma X-Hub-Signature-256 inválida." },
      { status: 401 }
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = waWebhookPayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const tasks: Array<{
    phone: string;
    body: string;
    interactiveId: string | null;
    waMessageId: string;
  }> = [];

  const entries = parsed.data.entry ?? [];
  for (const entry of entries) {
    for (const change of entry.changes ?? []) {
      const messages = change.value?.messages ?? [];
      for (const msg of messages) {
        const body =
          msg.text?.body ??
          msg.interactive?.button_reply?.title ??
          msg.interactive?.list_reply?.title ??
          msg.button?.text ??
          "";

        const interactiveId =
          msg.interactive?.button_reply?.id ??
          msg.interactive?.list_reply?.id ??
          msg.button?.payload ??
          null;

        if (!body.trim() && !interactiveId) {
          continue;
        }

        tasks.push({
          phone: msg.from,
          body: body || interactiveId || "",
          interactiveId,
          waMessageId: msg.id,
        });
      }
    }
  }

  if (tasks.length > 0) {
    after(async () => {
      for (const task of tasks) {
        try {
          await processIncomingWhatsAppMessage({
            phone: task.phone,
            body: task.body,
            interactiveId: task.interactiveId,
            waMessageId: task.waMessageId,
            sender: {
              sendReply: async (phone, reply) => {
                await sendWhatsAppReply(phone, reply);
              },
            },
          });
        } catch (err) {
          console.error(
            "Error procesando mensaje entrante de WhatsApp en after():",
            err
          );
        }
      }
    });
  }

  return NextResponse.json({ ok: true });
}
