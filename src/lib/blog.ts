import { cacheLife, cacheTag } from "next/cache";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { posts } from "@/db/schema";
import { SAMPLE_BLOG_POSTS } from "@/lib/blog-data";

export const PUBLIC_POSTS_CACHE_TAG = "public-posts";

export interface PublicBlogPost {
  id: string;
  title: string;
  titleEn?: string | null;
  slug: string;
  summary: string;
  summaryEn?: string | null;
  content: string;
  contentEn?: string | null;
  image: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  editorialStatus?: "borrador" | "en_revision" | "publicado";
  scheduledAt?: string | null;
  published: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export function slugifyBlogTitle(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function buildFallbackPosts(): PublicBlogPost[] {
  return SAMPLE_BLOG_POSTS.map((p, idx) => ({
    id: `sample-${idx + 1}`,
    title: p.title,
    slug: p.slug,
    summary: p.summary,
    content: p.content,
    image: p.image,
    published: true,
    publishedAt: p.publishedAt,
    createdAt: p.publishedAt,
    updatedAt: p.publishedAt,
  }));
}

function mapPostRow(row: typeof posts.$inferSelect): PublicBlogPost {
  return {
    id: row.id,
    title: row.title,
    titleEn: row.titleEn,
    slug: row.slug,
    summary: row.summary,
    summaryEn: row.summaryEn,
    content: row.content,
    contentEn: row.contentEn,
    image: row.image || "/fotos/hero-hostal.jpg",
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
    editorialStatus: row.editorialStatus,
    scheduledAt: row.scheduledAt ? row.scheduledAt.toISOString() : null,
    published: row.published,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getPublishedPosts(): Promise<PublicBlogPost[]> {
  "use cache";
  cacheTag(PUBLIC_POSTS_CACHE_TAG);
  cacheLife("hours");

  if (!process.env.DATABASE_URL) {
    return buildFallbackPosts();
  }

  try {
    const rows = await db
      .select()
      .from(posts)
      .where(eq(posts.published, true))
      .orderBy(desc(posts.publishedAt), desc(posts.createdAt));

    return rows.map(mapPostRow);
  } catch {
    return buildFallbackPosts();
  }
}

export async function getPublishedPostBySlug(
  slug: string
): Promise<PublicBlogPost | null> {
  "use cache";
  cacheTag(PUBLIC_POSTS_CACHE_TAG);
  cacheLife("hours");

  if (!process.env.DATABASE_URL) {
    return buildFallbackPosts().find((p) => p.slug === slug) ?? null;
  }

  try {
    const [row] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.slug, slug), eq(posts.published, true)))
      .limit(1);

    return row ? mapPostRow(row) : null;
  } catch {
    return buildFallbackPosts().find((p) => p.slug === slug) ?? null;
  }
}

export async function getAllPostsForPanel(): Promise<PublicBlogPost[]> {
  const rows = await db
    .select()
    .from(posts)
    .orderBy(desc(posts.updatedAt), desc(posts.createdAt));
  return rows.map(mapPostRow);
}
