import { cacheLife, cacheTag } from "next/cache";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { reviews } from "@/db/schema";

export const PUBLIC_REVIEWS_CACHE_TAG = "public-reviews";

export interface PublicReview {
  id: string;
  name: string;
  rating: number;
  comment: string;
  approved: boolean;
  ownerReply: string | null;
  ownerRepliedAt: string | null;
  createdAt: string;
}

function mapReviewRow(row: typeof reviews.$inferSelect): PublicReview {
  return {
    id: row.id,
    name: row.name,
    rating: row.rating,
    comment: row.comment,
    approved: row.approved,
    ownerReply: row.ownerReply ?? null,
    ownerRepliedAt: row.ownerRepliedAt
      ? row.ownerRepliedAt.toISOString()
      : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export function computeReviewSummary(list: readonly PublicReview[]): {
  count: number;
  average: number;
} | null {
  if (list.length === 0) return null;
  const total = list.reduce((acc, item) => acc + item.rating, 0);
  return {
    count: list.length,
    average: Number((total / list.length).toFixed(1)),
  };
}

export async function getApprovedReviews(): Promise<PublicReview[]> {
  "use cache";
  cacheTag(PUBLIC_REVIEWS_CACHE_TAG);
  cacheLife("hours");

  if (!process.env.DATABASE_URL) {
    return [];
  }

  try {
    const rows = await db
      .select()
      .from(reviews)
      .where(eq(reviews.approved, true))
      .orderBy(desc(reviews.createdAt));

    return rows.map(mapReviewRow);
  } catch {
    return [];
  }
}

export async function getAllReviewsForPanel(): Promise<PublicReview[]> {
  const rows = await db
    .select()
    .from(reviews)
    .orderBy(asc(reviews.approved), desc(reviews.createdAt));

  return rows.map(mapReviewRow);
}
