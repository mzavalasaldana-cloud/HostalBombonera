"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { reservations } from "@/db/schema";
import { hasVerifiedBookingAccess } from "@/lib/booking-access";

export interface CesActionResult {
  ok: boolean;
  submitted: boolean;
  message: string | null;
}

const schema = z.object({
  code: z.string().trim().min(3),
  score: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
});

export async function submitCesFeedbackAction(
  _prev: CesActionResult,
  formData: FormData
): Promise<CesActionResult> {
  const parsed = schema.safeParse({
    code: formData.get("code"),
    score: formData.get("score"),
    comment: formData.get("comment") || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      submitted: false,
      message: "Selecciona una puntuación del 1 al 5.",
    };
  }

  const allowed = await hasVerifiedBookingAccess(parsed.data.code);
  if (!allowed) {
    return {
      ok: false,
      submitted: false,
      message: "Sesión de reserva no verificada.",
    };
  }

  await db
    .update(reservations)
    .set({
      cesScore: parsed.data.score,
      cesComment: parsed.data.comment ?? null,
      cesSubmittedAt: new Date(),
    })
    .where(eq(reservations.code, parsed.data.code));

  return {
    ok: true,
    submitted: true,
    message: "¡Gracias por ayudarnos a mejorar la reserva en línea!",
  };
}
