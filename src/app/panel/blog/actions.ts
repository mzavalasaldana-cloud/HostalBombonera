"use server";

import { revalidatePath, updateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog, posts } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { fromZonedTime } from "date-fns-tz";
import { LIMA_TIMEZONE } from "@/lib/dates";
import { PUBLIC_POSTS_CACHE_TAG, slugifyBlogTitle } from "@/lib/blog";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";

export interface BlogActionResult {
  ok: boolean;
  message: string | null;
}

const ALLOWED_IMAGES = [
  "/fotos/hero-hostal.jpg",
  "/fotos/matrimonial-1.jpg",
  "/fotos/matrimonial-2.jpg",
  "/fotos/doble-1.jpg",
  "/fotos/doble-2.jpg",
  "/fotos/recepcion.jpg",
  "/fotos/cochera.jpg",
] as const;

const postSchema = z.object({
  title: z.string().trim().min(5, "El título debe tener al menos 5 caracteres.").max(140),
  slug: z.string().trim().max(100).optional(),
  summary: z.string().trim().min(10, "El resumen debe tener al menos 10 caracteres.").max(280),
  content: z.string().trim().min(20, "El contenido debe tener al menos 20 caracteres."),
  image: z.string().trim().min(1).default("/fotos/hero-hostal.jpg"),
  metaTitle: z.string().trim().max(80).optional(),
  metaDescription: z.string().trim().max(200).optional(),
  editorialStatus: z
    .enum(["borrador", "en_revision", "publicado"])
    .default("borrador"),
  scheduledAt: z.string().trim().optional(),
  published: z.boolean().default(false),
});

function sanitizeImagePath(raw: string): string {
  if ((ALLOWED_IMAGES as readonly string[]).includes(raw)) return raw;
  if (raw.startsWith("/fotos/")) return raw;
  return "/fotos/hero-hostal.jpg";
}

function invalidateBlogCache(slug?: string) {
  updateTag(PUBLIC_POSTS_CACHE_TAG);
  revalidatePath("/blog");
  if (slug) {
    revalidatePath(`/blog/${slug}`);
  }
  revalidatePath("/panel/blog");
}

export async function saveBlogPostAction(
  _prev: BlogActionResult,
  formData: FormData
): Promise<BlogActionResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "marketing",
    ]);

    const idRaw = String(formData.get("id") ?? "").trim();
    const parsed = postSchema.safeParse({
      title: formData.get("title"),
      slug: formData.get("slug") ?? undefined,
      summary: formData.get("summary"),
      content: formData.get("content"),
      image: formData.get("image") ?? "/fotos/hero-hostal.jpg",
      metaTitle: formData.get("metaTitle") || undefined,
      metaDescription: formData.get("metaDescription") || undefined,
      editorialStatus: formData.get("editorialStatus") || "borrador",
      scheduledAt: formData.get("scheduledAt") || undefined,
      published: formData.get("published") === "on",
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Revisa los campos del artículo.",
      };
    }

    const finalSlug = slugifyBlogTitle(parsed.data.slug || parsed.data.title);
    if (!finalSlug) {
      return {
        ok: false,
        message: "No se pudo generar un slug válido a partir del título.",
      };
    }

    const image = sanitizeImagePath(parsed.data.image);
    const now = new Date();
    const scheduledDate = parsed.data.scheduledAt
      ? fromZonedTime(
          parsed.data.scheduledAt.replace("T", " ") + ":00",
          LIMA_TIMEZONE
        )
      : null;
    const isPublished =
      parsed.data.editorialStatus === "publicado" || parsed.data.published;
    const finalStatus = isPublished ? "publicado" : parsed.data.editorialStatus;

    if (idRaw) {
      const [existing] = await db
        .select()
        .from(posts)
        .where(eq(posts.id, idRaw))
        .limit(1);

      if (!existing) {
        return { ok: false, message: "El artículo no existe." };
      }

      await db
        .update(posts)
        .set({
          title: parsed.data.title,
          slug: finalSlug,
          summary: parsed.data.summary,
          content: parsed.data.content,
          image,
          metaTitle: parsed.data.metaTitle ?? null,
          metaDescription: parsed.data.metaDescription ?? null,
          editorialStatus: finalStatus,
          scheduledAt: scheduledDate,
          published: isPublished,
          publishedAt: isPublished ? (existing.publishedAt ?? now) : null,
          updatedAt: now,
        })
        .where(eq(posts.id, idRaw));

      await db.insert(auditLog).values({
        userId: session.userId,
        action: "actualizar_post_blog",
        entity: "posts",
        entityId: idRaw,
        detail: { slug: finalSlug, published: isPublished, editorialStatus: finalStatus },
      });

      invalidateBlogCache(finalSlug);
      return { ok: true, message: "Artículo actualizado correctamente." };
    }

    const [created] = await db
      .insert(posts)
      .values({
        title: parsed.data.title,
        slug: finalSlug,
        summary: parsed.data.summary,
        content: parsed.data.content,
        image,
        metaTitle: parsed.data.metaTitle ?? null,
        metaDescription: parsed.data.metaDescription ?? null,
        editorialStatus: finalStatus,
        scheduledAt: scheduledDate,
        published: isPublished,
        publishedAt: isPublished ? now : null,
        updatedAt: now,
      })
      .returning();

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "crear_post_blog",
      entity: "posts",
      entityId: created.id,
      detail: { slug: finalSlug, published: parsed.data.published },
    });

    invalidateBlogCache(finalSlug);
    return { ok: true, message: "Artículo creado correctamente." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("unique") || msg.includes("posts_slug")) {
      return {
        ok: false,
        message: "Ya existe un artículo con ese slug. Elige otro título o slug.",
      };
    }
    return { ok: false, message: "No se pudo guardar el artículo." };
  }
}

export async function toggleBlogPostPublishAction(
  id: string,
  nextPublished: boolean
): Promise<BlogActionResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "marketing",
    ]);

    const [existing] = await db
      .select()
      .from(posts)
      .where(eq(posts.id, id))
      .limit(1);

    if (!existing) {
      return { ok: false, message: "Artículo no encontrado." };
    }

    const now = new Date();
    await db
      .update(posts)
      .set({
        published: nextPublished,
        publishedAt: nextPublished ? (existing.publishedAt ?? now) : null,
        updatedAt: now,
      })
      .where(eq(posts.id, id));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: nextPublished ? "publicar_post_blog" : "despublicar_post_blog",
      entity: "posts",
      entityId: id,
      detail: { slug: existing.slug },
    });

    invalidateBlogCache(existing.slug);
    return {
      ok: true,
      message: nextPublished ? "Artículo publicado." : "Artículo despublicado.",
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo cambiar el estado del artículo." };
  }
}

export async function deleteBlogPostAction(
  id: string
): Promise<BlogActionResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "marketing",
    ]);

    const [existing] = await db
      .select()
      .from(posts)
      .where(eq(posts.id, id))
      .limit(1);

    if (!existing) {
      return { ok: false, message: "Artículo no encontrado." };
    }

    await db.delete(posts).where(eq(posts.id, id));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "eliminar_post_blog",
      entity: "posts",
      entityId: id,
      detail: { slug: existing.slug, title: existing.title },
    });

    invalidateBlogCache(existing.slug);
    return { ok: true, message: "Artículo eliminado." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo eliminar el artículo." };
  }
}
