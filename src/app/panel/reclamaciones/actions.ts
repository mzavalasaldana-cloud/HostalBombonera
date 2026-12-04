"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog, complaints } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";

export interface ComplaintActionResult {
  ok: boolean;
  message: string | null;
}

const respondSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["nuevo", "en_atencion", "respondido"]),
  responseMedium: z.enum(["correo", "carta"]).optional(),
  responseText: z.string().trim().max(2000).optional(),
});

export async function updateComplaintAction(
  _prev: ComplaintActionResult,
  formData: FormData
): Promise<ComplaintActionResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const parsed = respondSchema.safeParse({
      id: formData.get("id"),
      status: formData.get("status"),
      responseMedium: formData.get("responseMedium") || undefined,
      responseText: formData.get("responseText") ?? "",
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: "Revisa los datos de atención del reclamo.",
      };
    }

    const { id, status, responseMedium, responseText } = parsed.data;

    if (status === "respondido" && (!responseText || responseText.length < 10)) {
      return {
        ok: false,
        message:
          "Para marcar como Respondido, ingresa el texto de respuesta (mínimo 10 caracteres).",
      };
    }

    const [existing] = await db
      .select()
      .from(complaints)
      .where(eq(complaints.id, id))
      .limit(1);

    if (!existing) {
      return { ok: false, message: "Hoja de reclamación no encontrada." };
    }

    const now = new Date();
    await db
      .update(complaints)
      .set({
        status,
        responseText: responseText || existing.responseText,
        responseMedium: responseMedium ?? existing.responseMedium ?? "correo",
        respondedAt: status === "respondido" ? (existing.respondedAt ?? now) : existing.respondedAt,
        respondedBy: status === "respondido" ? session.userId : existing.respondedBy,
      })
      .where(eq(complaints.id, id));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "actualizar_reclamo",
      entity: "complaints",
      entityId: id,
      detail: {
        code: existing.code,
        status,
        responseMedium: responseMedium ?? null,
      },
    });

    revalidatePath("/panel/reclamaciones");
    revalidatePath("/panel");
    return {
      ok: true,
      message: `Hoja ${existing.code} actualizada (${status}).`,
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo actualizar la hoja." };
  }
}
