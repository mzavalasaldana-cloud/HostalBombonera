"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog, promoCodes } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";

export interface PromoCodeActionResult {
  ok: boolean;
  message: string | null;
}

const schema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,24}$/, "Código inválido (3–24 caracteres alfanuméricos)."),
  discountType: z.enum(["percent", "fixed"]),
  discountValue: z.coerce.number().positive("El descuento debe ser mayor a 0.").max(5000),
  startsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  maxUses: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? Number.parseInt(v, 10) : null)),
  campaign: z.string().trim().max(80).optional(),
  active: z.boolean().default(true),
});

export async function savePromoCodeAction(
  _prev: PromoCodeActionResult,
  formData: FormData
): Promise<PromoCodeActionResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "marketing",
    ]);

    const parsed = schema.safeParse({
      code: formData.get("code"),
      discountType: formData.get("discountType"),
      discountValue: formData.get("discountValue"),
      startsAt: formData.get("startsAt"),
      endsAt: formData.get("endsAt"),
      maxUses: formData.get("maxUses") ?? undefined,
      campaign: formData.get("campaign") || undefined,
      active: formData.get("active") === "on",
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Datos inválidos.",
      };
    }

    if (parsed.data.discountType === "percent" && parsed.data.discountValue > 80) {
      return { ok: false, message: "El porcentaje máximo permitido es 80%." };
    }

    const [created] = await db
      .insert(promoCodes)
      .values({
        code: parsed.data.code,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue.toFixed(2),
        startsAt: parsed.data.startsAt,
        endsAt: parsed.data.endsAt,
        maxUses:
          parsed.data.maxUses && parsed.data.maxUses > 0
            ? parsed.data.maxUses
            : null,
        campaign: parsed.data.campaign ?? null,
        active: parsed.data.active,
      })
      .returning();

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "crear_codigo_promocional",
      entity: "promo_codes",
      entityId: created.id,
      detail: { code: created.code },
    });

    revalidatePath("/panel/codigos");
    return { ok: true, message: `Código ${created.code} creado.` };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo guardar el código (¿ya existe?)." };
  }
}

export async function togglePromoCodeAction(
  id: string,
  nextActive: boolean
): Promise<PromoCodeActionResult> {
  try {
    assertAuthorizedSession(await getSession(), ["propietario", "marketing"]);
    await db
      .update(promoCodes)
      .set({ active: nextActive })
      .where(eq(promoCodes.id, id));
    revalidatePath("/panel/codigos");
    return { ok: true, message: nextActive ? "Código activado." : "Código desactivado." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo actualizar el código." };
  }
}
