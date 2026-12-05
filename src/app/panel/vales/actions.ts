"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { auditLog, giftVouchers } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";

export async function updateVoucherStatusAction(formData: FormData) {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);
    const id = String(formData.get("id") ?? "").trim();
    const status = String(formData.get("status") ?? "").trim();
    if (!id || !["activo", "anulado"].includes(status)) return;

    await db
      .update(giftVouchers)
      .set({
        status: status as "activo" | "anulado",
        paidAt: status === "activo" ? new Date() : null,
      })
      .where(eq(giftVouchers.id, id));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: status === "activo" ? "activar_vale" : "anular_vale",
      entity: "gift_vouchers",
      entityId: id,
      detail: { status },
    });

    revalidatePath("/panel/vales");
  } catch (err) {
    if (err instanceof PermissionError) return;
  }
}
