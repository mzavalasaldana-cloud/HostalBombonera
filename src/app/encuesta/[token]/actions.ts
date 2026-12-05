"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { npsResponses } from "@/db/schema";
import { isDetractorScore } from "@/lib/marketing";

export interface NpsSubmitState {
  ok: boolean;
  submitted: boolean;
  message: string | null;
}

const schema = z.object({
  token: z.string().trim().min(6),
  score: z.coerce.number().int().min(0).max(10),
  improvement: z.string().trim().max(1000).optional(),
});

export async function submitNpsSurveyAction(
  _prev: NpsSubmitState,
  formData: FormData
): Promise<NpsSubmitState> {
  const parsed = schema.safeParse({
    token: formData.get("token"),
    score: formData.get("score"),
    improvement: formData.get("improvement") || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      submitted: false,
      message: "Selecciona un puntaje del 0 al 10.",
    };
  }

  const [row] = await db
    .select()
    .from(npsResponses)
    .where(eq(npsResponses.token, parsed.data.token))
    .limit(1);

  if (!row) {
    return {
      ok: false,
      submitted: false,
      message: "Encuesta no encontrada.",
    };
  }

  const isDetractor = isDetractorScore(parsed.data.score);

  await db
    .update(npsResponses)
    .set({
      score: parsed.data.score,
      improvement: parsed.data.improvement ?? null,
      isDetractorCase: isDetractor,
      caseStatus: isDetractor ? "abierto" : "cerrado",
      respondedAt: new Date(),
    })
    .where(eq(npsResponses.id, row.id));

  revalidatePath(`/encuesta/${parsed.data.token}`);
  revalidatePath("/panel/reputacion");

  return {
    ok: true,
    submitted: true,
    message: null,
  };
}
