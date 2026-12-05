import { cacheLife, cacheTag } from "next/cache";
import { and, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/lib/db";
import { promotions } from "@/db/schema";
import { todayLimaISO } from "@/lib/dates";

export const PUBLIC_PROMOTIONS_CACHE_TAG = "public-promotions";

export interface PublicPromotion {
  id: string;
  title: string;
  titleEn?: string | null;
  text: string;
  textEn?: string | null;
  image: string;
  link: string;
  startsAt: string;
  endsAt: string;
  active: boolean;
}

export function isPromotionCurrentlyActive(
  promo: Pick<PublicPromotion, "active" | "startsAt" | "endsAt">,
  todayISO: string = todayLimaISO()
): boolean {
  return (
    promo.active &&
    promo.startsAt <= todayISO &&
    promo.endsAt >= todayISO
  );
}

export async function getActivePromotions(): Promise<PublicPromotion[]> {
  "use cache";
  cacheTag(PUBLIC_PROMOTIONS_CACHE_TAG);
  cacheLife("minutes");

  if (!process.env.DATABASE_URL) {
    return [];
  }

  try {
    const today = todayLimaISO();
    const rows = await db
      .select()
      .from(promotions)
      .where(
        and(
          eq(promotions.active, true),
          lte(promotions.startsAt, today),
          gte(promotions.endsAt, today)
        )
      )
      .orderBy(desc(promotions.startsAt));

    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      titleEn: r.titleEn,
      text: r.text,
      textEn: r.textEn,
      image: r.image,
      link: r.link,
      startsAt: r.startsAt,
      endsAt: r.endsAt,
      active: r.active,
    }));
  } catch {
    return [];
  }
}

export async function getAllPromotionsForPanel(): Promise<PublicPromotion[]> {
  const rows = await db
    .select()
    .from(promotions)
    .orderBy(desc(promotions.startsAt));

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    titleEn: r.titleEn,
    text: r.text,
    textEn: r.textEn,
    image: r.image,
    link: r.link,
    startsAt: r.startsAt,
    endsAt: r.endsAt,
    active: r.active,
  }));
}
