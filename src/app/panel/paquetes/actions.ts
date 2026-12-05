"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog, packages } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { slugifyProductName } from "@/lib/store";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";

export interface PackageActionResult {
  ok: boolean;
  message: string | null;
}

const schema = z.object({
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().max(400).default(""),
  roomTypeId: z.string().uuid(),
  nights: z.coerce.number().int().min(1).max(30),
  includedProductLabel: z.string().trim().max(200).optional(),
  packagePrice: z.coerce.number().positive().max(10000),
  startsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  active: z.boolean().default(true),
});

export async function savePackageAction(
  _prev: PackageActionResult,
  formData: FormData
): Promise<PackageActionResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "marketing",
    ]);

    const parsed = schema.safeParse({
      name: formData.get("name"),
      description: formData.get("description") ?? "",
      roomTypeId: formData.get("roomTypeId"),
      nights: formData.get("nights"),
      includedProductLabel: formData.get("includedProductLabel") || undefined,
      packagePrice: formData.get("packagePrice"),
      startsAt: formData.get("startsAt"),
      endsAt: formData.get("endsAt"),
      active: formData.get("active") === "on",
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Revisa los datos del paquete.",
      };
    }

    const slug = `${slugifyProductName(parsed.data.name) || "paquete"}-${Math.floor(Math.random() * 900 + 100)}`;
    const includedProducts = parsed.data.includedProductLabel
      ? [
          {
            productId: "custom",
            name: parsed.data.includedProductLabel,
            quantity: 1,
          },
        ]
      : [];

    const [created] = await db
      .insert(packages)
      .values({
        name: parsed.data.name,
        slug,
        description: parsed.data.description,
        roomTypeId: parsed.data.roomTypeId,
        nights: parsed.data.nights,
        includedProducts,
        packagePrice: parsed.data.packagePrice.toFixed(2),
        startsAt: parsed.data.startsAt,
        endsAt: parsed.data.endsAt,
        active: parsed.data.active,
      })
      .returning();

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "crear_paquete",
      entity: "packages",
      entityId: created.id,
      detail: { name: created.name, packagePrice: created.packagePrice },
    });

    revalidatePath("/");
    revalidatePath("/reservar");
    revalidatePath("/panel/paquetes");
    return { ok: true, message: `Paquete "${created.name}" creado.` };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo guardar el paquete." };
  }
}

export async function togglePackageAction(
  id: string,
  nextActive: boolean
): Promise<PackageActionResult> {
  try {
    assertAuthorizedSession(await getSession(), ["propietario", "marketing"]);
    await db
      .update(packages)
      .set({ active: nextActive })
      .where(eq(packages.id, id));
    revalidatePath("/");
    revalidatePath("/reservar");
    revalidatePath("/panel/paquetes");
    return { ok: true, message: nextActive ? "Paquete activado." : "Paquete desactivado." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo actualizar el paquete." };
  }
}
