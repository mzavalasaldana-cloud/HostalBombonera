import { cacheLife, cacheTag } from "next/cache";
import { asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { roomTypes, settings } from "@/db/schema";
import {
  DEFAULT_FAQ_ITEMS,
  DEFAULT_HOSTEL_INFO,
  DEFAULT_ROOM_TYPES,
  type PublicRoomTypeItem,
} from "@/lib/public-constants";

export const PUBLIC_HOSTEL_CACHE_TAG = "public-hostel-data";

export interface PublicHostelInfo {
  name: string;
  slogan: string;
  address: string;
  reference: string;
  phoneDisplay: string;
  whatsappNumber: string;
  email: string;
  ruc: string;
  checkInTime: string;
  checkOutTime: string;
  cancellationHours: number;
  holdMinutes: number;
  receptionPayHoldHours: number;
}

export interface PublicFaqItem {
  question: string;
  answer: string;
}

export interface PublicHostelData {
  info: PublicHostelInfo;
  roomTypes: PublicRoomTypeItem[];
  faq: PublicFaqItem[];
  minPrice: number;
  maxPrice: number;
}

function buildFallbackPublicData(): PublicHostelData {
  const list = [...DEFAULT_ROOM_TYPES];
  const prices = list.map((r) => r.basePrice);
  return {
    info: { ...DEFAULT_HOSTEL_INFO },
    roomTypes: list,
    faq: DEFAULT_FAQ_ITEMS.map((item) => ({ ...item })),
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
  };
}

/**
 * Lee tarifas, horarios, políticas y FAQ desde PostgreSQL (room_types y settings),
 * usando Next.js Cache Components (`use cache` + `cacheTag`), invalidado al guardar en Ajustes.
 */
export async function getPublicHostelData(): Promise<PublicHostelData> {
  "use cache";
  cacheTag(PUBLIC_HOSTEL_CACHE_TAG);
  cacheLife("hours");

  if (!process.env.DATABASE_URL) {
    return buildFallbackPublicData();
  }

  try {
    const [settingRows, typeRows] = await Promise.all([
      db.select().from(settings),
      db.select().from(roomTypes).orderBy(asc(roomTypes.basePrice)),
    ]);

    const settingsMap = new Map(settingRows.map((s) => [s.key, s.value]));

    const rawInfo = (settingsMap.get("hostel_info") ?? {}) as Partial<{
      name: string;
      slogan: string;
      address: string;
      phone: string;
      whatsappNumber: string;
      email: string;
      ruc: string;
      referenceLandmark: string;
    }>;

    const rawPolicies = (settingsMap.get("policies") ?? {}) as Partial<{
      checkInTime: string;
      checkOutTime: string;
      freeCancellationHours: number;
      holdMinutes: number;
      receptionPayHoldHours: number;
    }>;

    const rawFaq = settingsMap.get("faq") as
      | Array<{ question?: unknown; answer?: unknown }>
      | undefined;

    const info: PublicHostelInfo = {
      name: rawInfo.name?.trim() || DEFAULT_HOSTEL_INFO.name,
      slogan: rawInfo.slogan?.trim() || DEFAULT_HOSTEL_INFO.slogan,
      address: rawInfo.address?.trim() || DEFAULT_HOSTEL_INFO.address,
      reference:
        rawInfo.referenceLandmark?.trim() || DEFAULT_HOSTEL_INFO.reference,
      phoneDisplay: rawInfo.phone?.trim() || DEFAULT_HOSTEL_INFO.phoneDisplay,
      whatsappNumber:
        process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() ||
        rawInfo.whatsappNumber?.trim() ||
        DEFAULT_HOSTEL_INFO.whatsappNumber,
      email: rawInfo.email?.trim() || DEFAULT_HOSTEL_INFO.email,
      ruc: rawInfo.ruc?.trim() || DEFAULT_HOSTEL_INFO.ruc,
      checkInTime:
        rawPolicies.checkInTime?.trim() || DEFAULT_HOSTEL_INFO.checkInTime,
      checkOutTime:
        rawPolicies.checkOutTime?.trim() || DEFAULT_HOSTEL_INFO.checkOutTime,
      cancellationHours: Number.isFinite(
        Number(rawPolicies.freeCancellationHours)
      )
        ? Number(rawPolicies.freeCancellationHours)
        : DEFAULT_HOSTEL_INFO.cancellationHours,
      holdMinutes: Number.isFinite(Number(rawPolicies.holdMinutes))
        ? Number(rawPolicies.holdMinutes)
        : DEFAULT_HOSTEL_INFO.holdMinutes,
      receptionPayHoldHours: Number.isFinite(
        Number(rawPolicies.receptionPayHoldHours)
      )
        ? Number(rawPolicies.receptionPayHoldHours)
        : DEFAULT_HOSTEL_INFO.receptionPayHoldHours,
    };

    const mappedTypes: PublicRoomTypeItem[] =
      typeRows.length > 0
        ? typeRows.map((row) => ({
            slug: row.code === "DOB" ? "doble" : "matrimonial",
            code: row.code,
            name: row.name,
            capacity: row.capacity,
            basePrice: Number(row.basePrice),
            description: row.description,
            amenities:
              row.amenities.length > 0
                ? row.amenities
                : [...DEFAULT_ROOM_TYPES[0].amenities],
            photos:
              row.photos.length > 0
                ? row.photos
                : row.code === "DOB"
                  ? [...DEFAULT_ROOM_TYPES[1].photos]
                  : [...DEFAULT_ROOM_TYPES[0].photos],
          }))
        : [...DEFAULT_ROOM_TYPES];

    const faq: PublicFaqItem[] =
      Array.isArray(rawFaq) && rawFaq.length > 0
        ? rawFaq
            .filter(
              (f): f is { question: string; answer: string } =>
                typeof f?.question === "string" && typeof f?.answer === "string"
            )
            .map((f) => ({ question: f.question, answer: f.answer }))
        : DEFAULT_FAQ_ITEMS.map((item) => ({ ...item }));

    const prices = mappedTypes.map((r) => r.basePrice);

    return {
      info,
      roomTypes: mappedTypes,
      faq,
      minPrice: Math.min(...prices),
      maxPrice: Math.max(...prices),
    };
  } catch (err) {
    console.warn("Usando datos públicos de respaldo (BD no disponible):", err);
    return buildFallbackPublicData();
  }
}
