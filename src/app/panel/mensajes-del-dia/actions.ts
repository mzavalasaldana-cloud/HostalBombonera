"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { npsResponses, reservations } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";

export async function markDailyMessageSentAction(formData: FormData) {
  try {
    assertAuthorizedSession(await getSession(), ["propietario", "recepcion"]);
    const id = String(formData.get("id") ?? "").trim();
    const kind = String(formData.get("kind") ?? "").trim();
    if (!id) return;

    const now = new Date();
    if (kind === "pre_arrival") {
      await db
        .update(reservations)
        .set({ preArrivalSentAt: now })
        .where(eq(reservations.id, id));
    } else if (kind === "welcome") {
      await db
        .update(reservations)
        .set({ welcomeSentAt: now })
        .where(eq(reservations.id, id));
    } else if (kind === "post_stay") {
      const [existing] = await db
        .select({ id: npsResponses.id })
        .from(npsResponses)
        .where(eq(npsResponses.reservationId, id))
        .limit(1);
      if (!existing) {
        await db.insert(npsResponses).values({
          reservationId: id,
          token: randomBytes(12).toString("hex"),
        });
      }
      await db
        .update(reservations)
        .set({ postStaySentAt: now })
        .where(eq(reservations.id, id));
    }

    revalidatePath("/panel/mensajes-del-dia");
  } catch (err) {
    if (err instanceof PermissionError) return;
  }
}
