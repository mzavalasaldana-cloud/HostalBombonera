"use server";

import { revalidatePath, updateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { auditLog, orders, type OrderStatus } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";
import { PUBLIC_STORE_CACHE_TAG } from "@/lib/store";

export async function updateOrderStatusAction(
  orderId: string,
  nextStatus: OrderStatus
): Promise<{ ok: boolean; message: string }> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const [existing] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!existing) {
      return { ok: false, message: "Pedido no encontrado." };
    }

    await db
      .update(orders)
      .set({ status: nextStatus, updatedAt: new Date() })
      .where(eq(orders.id, orderId));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "cambiar_estado_pedido",
      entity: "orders",
      entityId: orderId,
      detail: { code: existing.code, from: existing.status, to: nextStatus },
    });

    updateTag(PUBLIC_STORE_CACHE_TAG);
    revalidatePath("/panel/pedidos");
    revalidatePath("/panel/caja");

    return {
      ok: true,
      message: `Pedido ${existing.code} actualizado a "${nextStatus}".`,
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo actualizar el estado." };
  }
}
