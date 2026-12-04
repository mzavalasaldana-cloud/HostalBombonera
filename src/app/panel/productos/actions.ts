"use server";

import { revalidatePath, updateTag } from "next/cache";
import { and, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog, products, stockMovements } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";
import { PUBLIC_STORE_CACHE_TAG, slugifyProductName } from "@/lib/store";

export interface ProductActionResult {
  ok: boolean;
  message: string | null;
}

const productSchema = z.object({
  categoryId: z.string().uuid("Selecciona una categoría válida."),
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres.").max(100),
  description: z.string().trim().max(260).default(""),
  priceSoles: z.coerce.number().min(0, "El precio no puede ser negativo.").max(10000),
  stock: z.coerce.number().int().min(0, "El stock no puede ser negativo.").max(10000),
  minStock: z.coerce.number().int().min(0).max(1000).default(3),
  photo: z.string().trim().min(1).default("/fotos/hero-hostal.jpg"),
  isAlcohol: z.boolean().default(false),
  isReservationExtra: z.boolean().default(false),
  isReferentialPrice: z.boolean().default(true),
  active: z.boolean().default(true),
});

function invalidateStoreCache() {
  updateTag(PUBLIC_STORE_CACHE_TAG);
  revalidatePath("/bar-y-tienda");
  revalidatePath("/panel/productos");
  revalidatePath("/panel/caja");
  revalidatePath("/reservar");
}

export async function saveProductAction(
  _prev: ProductActionResult,
  formData: FormData
): Promise<ProductActionResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);

    const id = String(formData.get("id") ?? "").trim();
    const parsed = productSchema.safeParse({
      categoryId: formData.get("categoryId"),
      name: formData.get("name"),
      description: formData.get("description") ?? "",
      priceSoles: formData.get("priceSoles"),
      stock: formData.get("stock"),
      minStock: formData.get("minStock") ?? 3,
      photo: formData.get("photo") ?? "/fotos/hero-hostal.jpg",
      isAlcohol: formData.get("isAlcohol") === "on",
      isReservationExtra: formData.get("isReservationExtra") === "on",
      isReferentialPrice: formData.get("isReferentialPrice") === "on",
      active: formData.get("active") === "on",
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Revisa los datos del producto.",
      };
    }

    const priceCents = Math.round(parsed.data.priceSoles * 100);
    const photo = parsed.data.photo.startsWith("/fotos/")
      ? parsed.data.photo
      : "/fotos/hero-hostal.jpg";

    if (id) {
      await db
        .update(products)
        .set({
          categoryId: parsed.data.categoryId,
          name: parsed.data.name,
          description: parsed.data.description,
          priceCents,
          stock: parsed.data.stock,
          minStock: parsed.data.minStock,
          photo,
          isAlcohol: parsed.data.isAlcohol,
          isReservationExtra: parsed.data.isReservationExtra,
          isReferentialPrice: parsed.data.isReferentialPrice,
          active: parsed.data.active,
          updatedAt: new Date(),
        })
        .where(eq(products.id, id));

      await db.insert(auditLog).values({
        userId: session.userId,
        action: "actualizar_producto",
        entity: "products",
        entityId: id,
        detail: { name: parsed.data.name, priceCents, stock: parsed.data.stock },
      });

      invalidateStoreCache();
      return { ok: true, message: "Producto actualizado correctamente." };
    }

    const baseSlug = slugifyProductName(parsed.data.name) || `prod-${Date.now()}`;
    const [created] = await db
      .insert(products)
      .values({
        categoryId: parsed.data.categoryId,
        name: parsed.data.name,
        slug: `${baseSlug}-${Math.floor(Math.random() * 900 + 100)}`,
        description: parsed.data.description,
        priceCents,
        stock: parsed.data.stock,
        minStock: parsed.data.minStock,
        photo,
        isAlcohol: parsed.data.isAlcohol,
        isReservationExtra: parsed.data.isReservationExtra,
        isReferentialPrice: parsed.data.isReferentialPrice,
        active: parsed.data.active,
      })
      .returning();

    if (parsed.data.stock > 0) {
      await db.insert(stockMovements).values({
        productId: created.id,
        delta: parsed.data.stock,
        reason: "Stock inicial al crear producto",
        userId: session.userId,
      });
    }

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "crear_producto",
      entity: "products",
      entityId: created.id,
      detail: { name: parsed.data.name, priceCents, stock: parsed.data.stock },
    });

    invalidateStoreCache();
    return { ok: true, message: "Producto creado correctamente." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo guardar el producto." };
  }
}

const adjustStockSchema = z.object({
  productId: z.string().uuid(),
  delta: z.coerce.number().int().refine((v) => v !== 0, "El ajuste debe ser distinto de 0."),
  reason: z.string().trim().min(3, "Indica el motivo del ajuste de stock.").max(200),
});

export async function adjustProductStockAction(
  _prev: ProductActionResult,
  formData: FormData
): Promise<ProductActionResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const parsed = adjustStockSchema.safeParse({
      productId: formData.get("productId"),
      delta: formData.get("delta"),
      reason: formData.get("reason"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Ajuste de stock inválido.",
      };
    }

    const { productId, delta, reason } = parsed.data;

    const updated = await db
      .update(products)
      .set({
        stock: sql`${products.stock} + ${delta}`,
        updatedAt: new Date(),
      })
      .where(
        delta < 0
          ? and(eq(products.id, productId), gte(products.stock, Math.abs(delta)))
          : eq(products.id, productId)
      )
      .returning({ id: products.id, name: products.name, stock: products.stock });

    if (updated.length === 0) {
      return {
        ok: false,
        message: "El stock no puede quedar por debajo de 0.",
      };
    }

    await db.insert(stockMovements).values({
      productId,
      delta,
      reason,
      userId: session.userId,
    });

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "ajustar_stock",
      entity: "products",
      entityId: productId,
      detail: { delta, reason, newStock: updated[0].stock },
    });

    invalidateStoreCache();
    return {
      ok: true,
      message: `Stock de "${updated[0].name}" actualizado a ${updated[0].stock}.`,
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo ajustar el stock." };
  }
}
