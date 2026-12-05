"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { npsResponses, replyTemplates, reviews } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";

export interface ReputacionActionResult {
  ok: boolean;
  message: string | null;
}

export async function updateDetractorCaseAction(
  _prev: ReputacionActionResult,
  formData: FormData
): Promise<ReputacionActionResult> {
  try {
    assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
      "marketing",
    ]);

    const id = String(formData.get("id") ?? "").trim();
    const caseStatus = String(formData.get("caseStatus") ?? "en_seguimiento");
    const caseNotes = String(formData.get("caseNotes") ?? "").trim();

    await db
      .update(npsResponses)
      .set({ caseStatus, caseNotes: caseNotes || null })
      .where(eq(npsResponses.id, id));

    revalidatePath("/panel/reputacion");
    return { ok: true, message: "Caso actualizado." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo actualizar el caso." };
  }
}

export async function updateReviewTagsAction(
  reviewId: string,
  tagsCsv: string
): Promise<ReputacionActionResult> {
  try {
    assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
      "marketing",
    ]);
    const tags = tagsCsv
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 8);

    await db.update(reviews).set({ tags }).where(eq(reviews.id, reviewId));
    revalidatePath("/panel/reputacion");
    return { ok: true, message: "Etiquetas guardadas." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudieron guardar las etiquetas." };
  }
}

const templateSchema = z.object({
  title: z.string().trim().min(2).max(80),
  category: z.enum(["resena", "reclamo", "nps"]),
  body: z.string().trim().min(10).max(800),
});

export async function saveReplyTemplateAction(
  _prev: ReputacionActionResult,
  formData: FormData
): Promise<ReputacionActionResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "marketing",
    ]);
    const parsed = templateSchema.safeParse({
      title: formData.get("title"),
      category: formData.get("category") || "resena",
      body: formData.get("body"),
    });
    if (!parsed.success) {
      return { ok: false, message: "Completa título y texto de la plantilla." };
    }

    await db.insert(replyTemplates).values({
      title: parsed.data.title,
      category: parsed.data.category,
      body: parsed.data.body,
      approvedByOwner: session.role === "propietario",
    });

    revalidatePath("/panel/reputacion");
    return { ok: true, message: "Plantilla guardada." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo guardar la plantilla." };
  }
}

export async function approveTemplateAction(
  id: string,
  approved: boolean
): Promise<ReputacionActionResult> {
  try {
    assertAuthorizedSession(await getSession(), ["propietario"]);
    await db
      .update(replyTemplates)
      .set({ approvedByOwner: approved, updatedAt: new Date() })
      .where(eq(replyTemplates.id, id));
    revalidatePath("/panel/reputacion");
    return { ok: true, message: approved ? "Plantilla aprobada." : "Aprobación quitada." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "Solo el propietario puede aprobar plantillas." };
  }
}
