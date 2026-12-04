"use server";

import { revalidatePath, updateTag } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog, reservations } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";
import {
  createStoreOrder,
  PUBLIC_STORE_CACHE_TAG,
  StoreError,
} from "@/lib/store";

export interface CounterSaleFeedback {
  ok: boolean;
  message: string | null;
}

const counterSaleSchema = z.object({
  mode: z.enum(["mostrador_pago", "cargar_habitacion"]),
  paymentMethod: z
    .enum(["efectivo", "yape", "plin", "tarjeta", "transferencia"])
    .optional(),
  reservationId: z.string().uuid().optional().or(z.literal("")),
  notes: z.string().trim().max(200).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1, "Agrega al menos un producto."),
});

export async function createCounterSaleAction(input: {
  mode: "mostrador_pago" | "cargar_habitacion";
  paymentMethod?: "efectivo" | "yape" | "plin" | "tarjeta" | "transferencia";
  reservationId?: string;
  notes?: string;
  items: Array<{ productId: string; quantity: number }>;
}): Promise<CounterSaleFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const parsed = counterSaleSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Revisa los datos de venta.",
      };
    }

    const { mode, paymentMethod, reservationId, notes, items } = parsed.data;

    if (mode === "cargar_habitacion") {
      if (!reservationId) {
        return {
          ok: false,
          message: "Selecciona la habitación En casa para cargar el consumo.",
        };
      }
      const [res] = await db
        .select({ id: reservations.id })
        .from(reservations)
        .where(
          and(
            eq(reservations.id, reservationId),
            eq(reservations.status, "en_casa")
          )
        )
        .limit(1);

      if (!res) {
        return {
          ok: false,
          message: "La reserva seleccionada ya no está en casa.",
        };
      }

      const created = await createStoreOrder({
        items,
        channel: "mostrador",
        reservationId: res.id,
        chargedToRoom: true,
        status: "entregado",
        notes: notes ?? null,
        createdBy: session.userId,
      });

      await db.insert(auditLog).values({
        userId: session.userId,
        action: "venta_mostrador_cargo_habitacion",
        entity: "orders",
        entityId: created.orderId,
        detail: { code: created.code, reservationId: res.id, totalCents: created.totalCents },
      });

      updateTag(PUBLIC_STORE_CACHE_TAG);
      revalidatePath("/panel/caja");
      revalidatePath("/panel/pedidos");
      revalidatePath("/panel/productos");
      revalidatePath("/bar-y-tienda");
      return {
        ok: true,
        message: `Consumo ${created.code} cargado a la habitación.`,
      };
    }

    const method = paymentMethod ?? "efectivo";
    const created = await createStoreOrder({
      items,
      channel: "mostrador",
      chargedToRoom: false,
      paymentMethod: method,
      status: "entregado",
      notes: notes ?? null,
      createdBy: session.userId,
    });

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "venta_mostrador_caja",
      entity: "orders",
      entityId: created.orderId,
      detail: { code: created.code, method, totalCents: created.totalCents },
    });

    updateTag(PUBLIC_STORE_CACHE_TAG);
    revalidatePath("/panel/caja");
    revalidatePath("/panel/pedidos");
    revalidatePath("/panel/productos");
    revalidatePath("/bar-y-tienda");

    return {
      ok: true,
      message: `Venta ${created.code} registrada en caja (${method}).`,
    };
  } catch (err) {
    if (err instanceof PermissionError || err instanceof StoreError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo registrar la venta de mostrador." };
  }
}
