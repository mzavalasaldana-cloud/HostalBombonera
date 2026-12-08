import { cacheLife, cacheTag } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { roomTypes, settings, type RoomTypeCode } from "@/db/schema";
import { getAvailabilityByRoomType } from "@/lib/availability";
import { addDaysISO, todayLimaISO } from "@/lib/dates";
import {
  DEFAULT_FAQ_ITEMS,
  DEFAULT_HOSTEL_INFO,
  DEFAULT_ROOM_TYPES,
  type DepositRule,
  type PublicRoomTypeItem,
} from "@/lib/public-constants";

export const PUBLIC_HOSTEL_CACHE_TAG = "public-hostel-data";

export interface PublicHostelInfo {
  name: string;
  legalName: string;
  slogan: string;
  address: string;
  fiscalAddress: string;
  reference: string;
  phoneDisplay: string;
  whatsappNumber: string;
  email: string;
  ruc: string;
  lat: number | null;
  lng: number | null;
  checkInTime: string;
  checkOutTime: string;
  cancellationHours: number;
  holdMinutes: number;
  receptionPayHoldHours: number;
  depositRule: DepositRule;
  loyaltyEnabled: boolean;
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
      legalName: string;
      slogan: string;
      address: string;
      fiscalAddress: string;
      phone: string;
      whatsappNumber: string;
      email: string;
      ruc: string;
      lat: number | null;
      lng: number | null;
      referenceLandmark: string;
    }>;

    const rawPolicies = (settingsMap.get("policies") ?? {}) as Partial<{
      checkInTime: string;
      checkOutTime: string;
      freeCancellationHours: number;
      holdMinutes: number;
      receptionPayHoldHours: number;
      depositRule: { type?: string; value?: number };
      loyaltyEnabled: boolean;
    }>;

    const rawRoomSpecs = (settingsMap.get("room_type_specs") ?? {}) as Partial<
      Record<
        RoomTypeCode,
        { bed?: string; bathroom?: string; tv?: string }
      >
    >;

    const rawFaq = settingsMap.get("faq") as
      | Array<{ question?: unknown; answer?: unknown }>
      | undefined;

    const info: PublicHostelInfo = {
      name: rawInfo.name?.trim() || DEFAULT_HOSTEL_INFO.name,
      legalName: rawInfo.legalName?.trim() || "",
      slogan: rawInfo.slogan?.trim() || DEFAULT_HOSTEL_INFO.slogan,
      address: rawInfo.address?.trim() || DEFAULT_HOSTEL_INFO.address,
      fiscalAddress: rawInfo.fiscalAddress?.trim() || "",
      reference:
        rawInfo.referenceLandmark?.trim() || DEFAULT_HOSTEL_INFO.reference,
      phoneDisplay: rawInfo.phone?.trim() || DEFAULT_HOSTEL_INFO.phoneDisplay,
      whatsappNumber:
        process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() ||
        rawInfo.whatsappNumber?.trim() ||
        DEFAULT_HOSTEL_INFO.whatsappNumber,
      email: rawInfo.email?.trim() || "",
      ruc: rawInfo.ruc?.trim() || "",
      lat:
        typeof rawInfo.lat === "number" && Number.isFinite(rawInfo.lat)
          ? rawInfo.lat
          : DEFAULT_HOSTEL_INFO.lat,
      lng:
        typeof rawInfo.lng === "number" && Number.isFinite(rawInfo.lng)
          ? rawInfo.lng
          : DEFAULT_HOSTEL_INFO.lng,
      checkInTime: rawPolicies.checkInTime?.trim() || "",
      checkOutTime: rawPolicies.checkOutTime?.trim() || "",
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
      depositRule: {
        type:
          rawPolicies.depositRule?.type === "fixed" ||
          rawPolicies.depositRule?.type === "percent" ||
          rawPolicies.depositRule?.type === "first_night"
            ? rawPolicies.depositRule.type
            : "first_night",
        value: Number.isFinite(Number(rawPolicies.depositRule?.value))
          ? Math.max(0, Number(rawPolicies.depositRule?.value))
          : 0,
      },
      loyaltyEnabled: Boolean(rawPolicies.loyaltyEnabled),
    };

    const mappedTypes: PublicRoomTypeItem[] =
      typeRows.length > 0
        ? typeRows.map((row) => {
            const def =
              row.code === "DOB"
                ? DEFAULT_ROOM_TYPES[1]
                : DEFAULT_ROOM_TYPES[0];
            const spec = rawRoomSpecs[row.code];
            return {
              slug: row.code === "DOB" ? "doble" : "matrimonial",
              code: row.code,
              name: row.name,
              capacity: row.capacity,
              basePrice: Number(row.basePrice),
              description: row.description,
              bed: spec?.bed?.trim() || undefined,
              bathroom: spec?.bathroom?.trim() || undefined,
              tv: spec?.tv?.trim() || undefined,
              amenities: row.amenities,
              photos: Array.from(
                new Set(
                  row.code === "DOB"
                    ? [...def.photos, ...row.photos]
                    : [...row.photos, ...def.photos]
                )
              ).slice(0, 10),
            };
          })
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

    if (!faq.some((item) => /bar o tienda/i.test(item.question))) {
      faq.push({
        question: "¿El hostal tiene bar o tienda?",
        answer:
          "Sí, contamos con Bar y tienda dentro del hostal con bebidas, snacks y productos de aseo y limpieza. Puedes ver los productos en /bar-y-tienda y cargar tu consumo directamente a tu habitación.",
      });
    }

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

export interface LiveHomeAvailability {
  totalAvailableToday: number;
  byCode: Record<RoomTypeCode, number>;
}

/**
 * C.1: Disponibilidad en vivo para la portada (caché de 5 minutos).
 */
export async function getLiveHomeAvailability(): Promise<LiveHomeAvailability> {
  "use cache";
  cacheTag("public-live-availability");
  cacheLife({ revalidate: 300 });

  if (!process.env.DATABASE_URL) {
    return {
      totalAvailableToday: 12,
      byCode: { MAT: 10, DOB: 2 },
    };
  }

  try {
    const today = todayLimaISO();
    const tomorrow = addDaysISO(today, 1);
    const list = await getAvailabilityByRoomType({
      checkIn: today,
      checkOut: tomorrow,
      guestsCount: 1,
    });
    const byCode: Record<RoomTypeCode, number> = { MAT: 0, DOB: 0 };
    let totalAvailableToday = 0;
    for (const item of list) {
      byCode[item.code] = item.availableCount;
      totalAvailableToday += item.availableCount;
    }
    return { totalAvailableToday, byCode };
  } catch {
    return {
      totalAvailableToday: 0,
      byCode: { MAT: 0, DOB: 0 },
    };
  }
}

export interface CampaignVariant {
  title: string;
  subtitle: string;
  image: string;
}

export const DEFAULT_CAMPAIGN_VARIANTS: Record<string, CampaignVariant> = {
  cochera: {
    title: "Viaja tranquilo: cochera gratis en el centro de Chepén",
    subtitle:
      "Estaciona dentro del hostal sin costo adicional, a pasos de la Plaza de Armas.",
    image: "/fotos/cochera.jpg",
  },
  fiestas: {
    title: "Vive las fiestas de Chepén descansando en el centro",
    subtitle:
      "Reserva directo sin comisiones y asegura tu habitación con recepción 24 h.",
    image: "/fotos/recepcion.jpg",
  },
  parejas: {
    title: "Escapada en pareja en el centro de Chepén",
    subtitle:
      "Habitaciones matrimoniales desde S/ 50,00 con TV con Netflix y agua caliente.",
    image: "/fotos/matrimonial-1.jpg",
  },
};

export async function getCampaignVariants(): Promise<
  Record<string, CampaignVariant>
> {
  "use cache";
  cacheTag(PUBLIC_HOSTEL_CACHE_TAG);
  cacheLife("hours");

  if (!process.env.DATABASE_URL) {
    return DEFAULT_CAMPAIGN_VARIANTS;
  }

  try {
    const [row] = await db
      .select()
      .from(settings)
      .where(eq(settings.key, "campaign_variants"))
      .limit(1);

    if (row && row.value && typeof row.value === "object") {
      return {
        ...DEFAULT_CAMPAIGN_VARIANTS,
        ...(row.value as Record<string, CampaignVariant>),
      };
    }
  } catch {
    // fallback
  }
  return DEFAULT_CAMPAIGN_VARIANTS;
}
