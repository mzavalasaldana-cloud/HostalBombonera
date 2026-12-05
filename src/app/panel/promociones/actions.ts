"use server";

import { revalidatePath, updateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog, promotions } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";
import { PUBLIC_PROMOTIONS_CACHE_TAG } from "@/lib/promotions";

export interface PromoActionResult {
  ok: boolean;
  message: string | null;
}

const promoSchema = z.object({
  title: z.string().trim().min(3, "El título es obligatorio.").max(100),
  text: z.string().trim().min(5, "El texto es obligatorio.").max(260),
  image: z.string().trim().default("/fotos/hero-hostal.jpg"),
  link: z.string().trim().default("/reservar"),
  startsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha de inicio inválida."),
  endsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha de fin inválida."),
  active: z.boolean().default(true),
});

function invalidatePromos() {
  updateTag(PUBLIC_PROMOTIONS_CACHE_TAG);
  revalidatePath("/");
  revalidatePath("/habitaciones");
  revalidatePath("/panel/promociones");
}

export async function savePromotionAction(
  _prev: PromoActionResult,
  formData: FormData
): Promise<PromoActionResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "marketing",
    ]);

    const id = String(formData.get("id") ?? "").trim();
    const parsed = promoSchema.safeParse({
      title: formData.get("title"),
      text: formData.get("text"),
      image: formData.get("image") ?? "/fotos/hero-hostal.jpg",
      link: formData.get("link") ?? "/reservar",
      startsAt: formData.get("startsAt"),
      endsAt: formData.get("endsAt"),
      active: formData.get("active") === "on",
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Revisa los datos de la promoción.",
      };
    }

    if (parsed.data.endsAt < parsed.data.startsAt) {
      return {
        ok: false,
        message: "La fecha de fin debe ser igual o posterior al inicio.",
      };
    }

    const safeLink = parsed.data.link.startsWith("/")
      ? parsed.data.link
      : "/reservar";

    if (id) {
      await db
        .update(promotions)
        .set({
          title: parsed.data.title,
          text: parsed.data.text,
          image: parsed.data.image,
          link: safeLink,
          startsAt: parsed.data.startsAt,
          endsAt: parsed.data.endsAt,
          active: parsed.data.active,
          updatedAt: new Date(),
        })
        .where(eq(promotions.id, id));

      await db.insert(auditLog).values({
        userId: session.userId,
        action: "actualizar_promocion",
        entity: "promotions",
        entityId: id,
        detail: { title: parsed.data.title },
      });

      invalidatePromos();
      return { ok: true, message: "Promoción actualizada." };
    }

    const [created] = await db
      .insert(promotions)
      .values({
        title: parsed.data.title,
        text: parsed.data.text,
        image: parsed.data.image,
        link: safeLink,
        startsAt: parsed.data.startsAt,
        endsAt: parsed.data.endsAt,
        active: parsed.data.active,
      })
      .returning();

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "crear_promocion",
      entity: "promotions",
      entityId: created.id,
      detail: { title: parsed.data.title },
    });

    invalidatePromos();
    return { ok: true, message: "Promoción creada correctamente." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo guardar la promoción." };
  }
}

export async function deletePromotionAction(
  id: string
): Promise<PromoActionResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "marketing",
    ]);

    await db.delete(promotions).where(eq(promotions.id, id));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "eliminar_promocion",
      entity: "promotions",
      entityId: id,
      detail: {},
    });

    invalidatePromos();
    return { ok: true, message: "Promoción eliminada." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo eliminar la promoción." };
  }
}
