"use server";

import { randomInt } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { giftVouchers, roomTypes } from "@/db/schema";
import { addDaysISO, todayLimaISO } from "@/lib/dates";
import { toNumber } from "@/lib/money";
import { detectRealProofMimeType, MAX_PROOF_FILE_BYTES } from "@/lib/payment-proofs";

export interface VoucherSubmitState {
  ok: boolean;
  code?: string;
  voucherId?: string;
  message: string | null;
}

const schema = z.object({
  purchaserName: z.string().trim().min(2, "Ingresa tu nombre.").max(80),
  purchaserPhone: z.string().trim().min(6, "Ingresa tu celular.").max(20),
  recipientName: z.string().trim().min(2, "Ingresa el nombre del agasajado.").max(80),
  recipientEmail: z.string().trim().email().optional().or(z.literal("")),
  roomTypeId: z.string().uuid(),
  nights: z.coerce.number().int().min(1).max(14),
  paymentMethod: z.enum(["yape", "plin", "transferencia"]),
  payerName: z.string().trim().min(2, "Ingresa el nombre del pagador.").max(80),
});

function generateVoucherCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[randomInt(0, chars.length)];
  }
  return `VALE-${suffix}`;
}

export async function createGiftVoucherAction(
  _prev: VoucherSubmitState,
  formData: FormData
): Promise<VoucherSubmitState> {
  try {
    const parsed = schema.safeParse({
      purchaserName: formData.get("purchaserName"),
      purchaserPhone: formData.get("purchaserPhone"),
      recipientName: formData.get("recipientName"),
      recipientEmail: formData.get("recipientEmail") || "",
      roomTypeId: formData.get("roomTypeId"),
      nights: formData.get("nights") || 1,
      paymentMethod: formData.get("paymentMethod") || "yape",
      payerName: formData.get("payerName"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Revisa los campos del vale.",
      };
    }

    const proofFile = formData.get("proofFile");
    if (!(proofFile instanceof File) || proofFile.size <= 0) {
      return {
        ok: false,
        message: "Adjunta la captura de pago para emitir el vale.",
      };
    }
    if (proofFile.size > MAX_PROOF_FILE_BYTES) {
      return {
        ok: false,
        message: "La captura supera el límite de 5 MB.",
      };
    }

    const buf = Buffer.from(await proofFile.arrayBuffer());
    const mime = detectRealProofMimeType(buf);
    if (!mime) {
      return {
        ok: false,
        message: "Formato permitido: JPG, PNG, WEBP o PDF.",
      };
    }

    const [rt] = await db
      .select()
      .from(roomTypes)
      .where(eq(roomTypes.id, parsed.data.roomTypeId))
      .limit(1);

    if (!rt) {
      return { ok: false, message: "Tipo de habitación no encontrado." };
    }

    const amount = toNumber(rt.basePrice) * parsed.data.nights;
    const expiresAt = addDaysISO(todayLimaISO(), 180);
    const code = generateVoucherCode();

    const [created] = await db
      .insert(giftVouchers)
      .values({
        code,
        purchaserName: parsed.data.purchaserName,
        purchaserPhone: parsed.data.purchaserPhone,
        recipientName: parsed.data.recipientName,
        recipientEmail: parsed.data.recipientEmail || null,
        roomTypeId: rt.id,
        nights: parsed.data.nights,
        amount: amount.toFixed(2),
        status: "pendiente_pago",
        expiresAt,
        proofMimeType: mime,
        proofFileData: buf,
        payerName: parsed.data.payerName,
        paymentMethod: parsed.data.paymentMethod,
      })
      .returning();

    return {
      ok: true,
      code: created.code,
      voucherId: created.id,
      message: `Solicitud de vale ${created.code} registrada. Recepción verificará tu pago para activarlo.`,
    };
  } catch {
    return {
      ok: false,
      message: "No se pudo registrar el vale de regalo en este momento.",
    };
  }
}
