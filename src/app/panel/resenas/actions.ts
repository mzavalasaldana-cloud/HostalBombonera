"use server";

import { revalidatePath, updateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { auditLog, reviews } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";
import { PUBLIC_REVIEWS_CACHE_TAG } from "@/lib/reviews";

export interface ReviewModerationResult {
  ok: boolean;
  message: string | null;
}

function invalidateReviewsCache() {
  updateTag(PUBLIC_REVIEWS_CACHE_TAG);
  revalidatePath("/");
  revalidatePath("/resenas");
  revalidatePath("/panel/resenas");
}

export async function replyToReviewAction(
  id: string,
  replyText: string
): Promise<ReviewModerationResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const trimmed = replyText.trim();
    if (trimmed.length < 3 || trimmed.length > 600) {
      return {
        ok: false,
        message: "La respuesta debe tener entre 3 y 600 caracteres.",
      };
    }

    const [existing] = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, id))
      .limit(1);

    if (!existing) {
      return { ok: false, message: "Reseña no encontrada." };
    }

    await db
      .update(reviews)
      .set({
        ownerReply: trimmed,
        ownerRepliedAt: new Date(),
      })
      .where(eq(reviews.id, id));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "responder_resena",
      entity: "reviews",
      entityId: id,
      detail: { name: existing.name },
    });

    invalidateReviewsCache();
    return { ok: true, message: "Respuesta pública guardada." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo guardar la respuesta." };
  }
}

export async function setReviewApprovalAction(
  id: string,
  approved: boolean
): Promise<ReviewModerationResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
      "marketing",
    ]);

    const [existing] = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, id))
      .limit(1);

    if (!existing) {
      return { ok: false, message: "Reseña no encontrada." };
    }

    await db
      .update(reviews)
      .set({ approved })
      .where(eq(reviews.id, id));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: approved ? "aprobar_resena" : "ocultar_resena",
      entity: "reviews",
      entityId: id,
      detail: { name: existing.name, rating: existing.rating },
    });

    invalidateReviewsCache();
    return {
      ok: true,
      message: approved
        ? "Reseña aprobada y publicada en la web."
        : "Reseña ocultada de la web pública.",
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo actualizar la reseña." };
  }
}

export async function deleteReviewAction(
  id: string
): Promise<ReviewModerationResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const [existing] = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, id))
      .limit(1);

    if (!existing) {
      return { ok: false, message: "Reseña no encontrada." };
    }

    await db.delete(reviews).where(eq(reviews.id, id));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "eliminar_resena",
      entity: "reviews",
      entityId: id,
      detail: { name: existing.name, rating: existing.rating },
    });

    invalidateReviewsCache();
    return { ok: true, message: "Reseña eliminada." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo eliminar la reseña." };
  }
}
