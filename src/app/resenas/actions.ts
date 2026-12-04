"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { reviews } from "@/db/schema";

export interface ReviewSubmitState {
  ok: boolean;
  message: string | null;
}

const submitReviewSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Ingresa tu nombre (mínimo 2 caracteres).")
    .max(80, "El nombre es demasiado largo."),
  rating: z.coerce
    .number()
    .int()
    .min(1, "La calificación mínima es 1 estrella.")
    .max(5, "La calificación máxima es 5 estrellas."),
  comment: z
    .string()
    .trim()
    .min(10, "Cuéntanos un poco más en tu comentario (mínimo 10 caracteres).")
    .max(800, "El comentario no debe superar 800 caracteres."),
});

export async function submitReviewAction(
  _prev: ReviewSubmitState,
  formData: FormData
): Promise<ReviewSubmitState> {
  const parsed = submitReviewSchema.safeParse({
    name: formData.get("name"),
    rating: formData.get("rating"),
    comment: formData.get("comment"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Revisa los datos de tu reseña.",
    };
  }

  try {
    await db.insert(reviews).values({
      name: parsed.data.name,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      approved: false,
    });

    revalidatePath("/panel/resenas");
    return {
      ok: true,
      message:
        "¡Gracias por tu comentario! Tu reseña quedó pendiente de revisión y aparecerá publicada tras ser aprobada.",
    };
  } catch {
    return {
      ok: false,
      message:
        "No pudimos registrar tu reseña en este momento. Intenta nuevamente.",
    };
  }
}
