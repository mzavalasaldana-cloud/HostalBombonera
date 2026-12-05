"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { fromZonedTime } from "date-fns-tz";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog, landingPages } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { LIMA_TIMEZONE } from "@/lib/dates";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";

export interface LandingActionResult {
  ok: boolean;
  message: string | null;
}

const landingSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "Slug inválido (solo minúsculas, números y guiones)."),
  title: z.string().trim().min(3).max(120),
  titleEn: z.string().trim().max(120).optional(),
  h1: z.string().trim().min(3).max(160),
  h1En: z.string().trim().max(160).optional(),
  intro: z.string().trim().min(5).max(400),
  introEn: z.string().trim().max(400).optional(),
  content: z.string().trim().default(""),
  contentEn: z.string().trim().optional(),
  image: z.string().trim().default("/fotos/hero-hostal.jpg"),
  metaTitle: z.string().trim().max(80).optional(),
  metaDescription: z.string().trim().max(200).optional(),
  editorialStatus: z
    .enum(["borrador", "en_revision", "publicado"])
    .default("publicado"),
  scheduledAt: z.string().trim().optional(),
  abHeadlineA: z.string().trim().max(160).optional(),
  abHeadlineB: z.string().trim().max(160).optional(),
  isOfferLanding: z.boolean().default(false),
  campaignSlug: z.string().trim().max(80).optional(),
});

export async function saveLandingAction(
  _prev: LandingActionResult,
  formData: FormData
): Promise<LandingActionResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "marketing",
    ]);

    const parsed = landingSchema.safeParse({
      slug: formData.get("slug"),
      title: formData.get("title"),
      titleEn: formData.get("titleEn") || undefined,
      h1: formData.get("h1"),
      h1En: formData.get("h1En") || undefined,
      intro: formData.get("intro"),
      introEn: formData.get("introEn") || undefined,
      content: formData.get("content") ?? "",
      contentEn: formData.get("contentEn") || undefined,
      image: formData.get("image") || "/fotos/hero-hostal.jpg",
      metaTitle: formData.get("metaTitle") || undefined,
      metaDescription: formData.get("metaDescription") || undefined,
      editorialStatus: formData.get("editorialStatus") || "publicado",
      scheduledAt: formData.get("scheduledAt") || undefined,
      abHeadlineA: formData.get("abHeadlineA") || undefined,
      abHeadlineB: formData.get("abHeadlineB") || undefined,
      isOfferLanding: formData.get("isOfferLanding") === "on",
      campaignSlug: formData.get("campaignSlug") || undefined,
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Revisa los datos de la landing.",
      };
    }

    const scheduledDate = parsed.data.scheduledAt
      ? fromZonedTime(
          parsed.data.scheduledAt.replace("T", " ") + ":00",
          LIMA_TIMEZONE
        )
      : null;

    const isPublished = parsed.data.editorialStatus === "publicado";
    const now = new Date();

    const [existing] = await db
      .select({ id: landingPages.id })
      .from(landingPages)
      .where(eq(landingPages.slug, parsed.data.slug))
      .limit(1);

    const payload = {
      slug: parsed.data.slug,
      title: parsed.data.title,
      titleEn: parsed.data.titleEn ?? null,
      h1: parsed.data.h1,
      h1En: parsed.data.h1En ?? null,
      intro: parsed.data.intro,
      introEn: parsed.data.introEn ?? null,
      content: parsed.data.content,
      contentEn: parsed.data.contentEn ?? null,
      image: parsed.data.image.startsWith("/fotos/")
        ? parsed.data.image
        : "/fotos/hero-hostal.jpg",
      metaTitle: parsed.data.metaTitle ?? null,
      metaDescription: parsed.data.metaDescription ?? null,
      editorialStatus: parsed.data.editorialStatus,
      scheduledAt: scheduledDate,
      published: isPublished,
      abHeadlineA: parsed.data.abHeadlineA ?? null,
      abHeadlineB: parsed.data.abHeadlineB ?? null,
      isOfferLanding: parsed.data.isOfferLanding,
      campaignSlug: parsed.data.campaignSlug ?? null,
      updatedAt: now,
    };

    if (existing) {
      await db
        .update(landingPages)
        .set(payload)
        .where(eq(landingPages.id, existing.id));
    } else {
      await db.insert(landingPages).values(payload);
    }

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "guardar_landing",
      entity: "landing_pages",
      entityId: parsed.data.slug,
      detail: {
        editorialStatus: parsed.data.editorialStatus,
        isOfferLanding: parsed.data.isOfferLanding,
      },
    });

    revalidatePath(`/${parsed.data.slug}`);
    revalidatePath(`/oferta/${parsed.data.slug}`);
    revalidatePath("/panel/landings");
    return { ok: true, message: `Landing /${parsed.data.slug} guardada.` };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo guardar la landing." };
  }
}
