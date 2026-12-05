import { and, desc, eq, lte, sql } from "drizzle-orm";
import { db, type Database } from "@/lib/db";
import {
  landingPages,
  posts,
  promoCodes,
  type DiscountType,
  type EditorialStatus,
} from "@/db/schema";
import { todayLimaISO } from "@/lib/dates";
import { roundMoney, toNumber } from "@/lib/money";
import type { AbVariant } from "@/lib/utm";
import {
  ALLOWED_UTM_MEDIUMS,
  ALLOWED_UTM_SOURCES,
  buildUtmUrl,
  sanitizeUtmToken,
} from "@/lib/utm-shared";

export {
  ALLOWED_UTM_MEDIUMS,
  ALLOWED_UTM_SOURCES,
  buildUtmUrl,
  sanitizeUtmToken,
};

export interface PublicLandingPage {
  id: string;
  slug: string;
  title: string;
  titleEn: string | null;
  h1: string;
  h1En: string | null;
  intro: string;
  introEn: string | null;
  content: string;
  contentEn: string | null;
  image: string;
  metaTitle: string | null;
  metaDescription: string | null;
  editorialStatus: EditorialStatus;
  scheduledAt: string | null;
  published: boolean;
  abHeadlineA: string | null;
  abHeadlineB: string | null;
  isOfferLanding: boolean;
  campaignSlug: string | null;
}

export const DEFAULT_SEO_LANDINGS: readonly Omit<
  PublicLandingPage,
  "id" | "scheduledAt"
>[] = [
  {
    slug: "hospedaje-en-chepen",
    title: "Hospedaje en Chepén | Hostal La Bombonera",
    titleEn: "Lodging in Chepén | Hostal La Bombonera",
    h1: "Hospedaje en el centro de Chepén",
    h1En: "Comfortable lodging in downtown Chepén",
    intro:
      "Descansa en Calle Arequipa 712, a pocas cuadras de la Plaza de Armas de Chepén, con habitaciones matrimoniales y dobles, Wi-Fi y recepción 24 horas.",
    introEn:
      "Stay at Calle Arequipa 712, blocks from Chepén's Main Square, with matrimonial and double rooms, Wi-Fi, and 24-hour reception.",
    content:
      "Hostal La Bombonera ofrece 12 habitaciones distribuidas en 3 pisos, equipadas con baño privado, agua caliente las 24 horas y TV con Netflix, Disney Plus y YouTube.\n\nNuestra ubicación céntrica facilita tus traslados hacia comercios, entidades financieras y terminales de transporte en Chepén. Además, cuentas con cochera gratuita dentro del hostal.\n\nConsulta nuestras [habitaciones](/habitaciones), revisa la [Guía de Chepén](/blog) o realiza tu [reserva en línea](/reservar) sin intermediarios.",
    contentEn:
      "Hostal La Bombonera offers 12 rooms across 3 floors, each with a private bathroom, 24h hot water, and TV with Netflix, Disney+, and YouTube.\n\nOur central location makes it easy to reach downtown Chepén businesses and transit terminals, with complimentary indoor garage parking.\n\nExplore our [rooms](/habitaciones), read our [Chepén Guide](/blog), or [book online](/reservar) directly.",
    image: "/fotos/recepcion.jpg",
    metaTitle: "Hospedaje en Chepén Centro | Hostal La Bombonera",
    metaDescription:
      "Hostal en Calle Arequipa 712, Chepén. Habitaciones matrimoniales y dobles con cochera gratis, Wi-Fi, agua caliente y recepción 24 horas.",
    editorialStatus: "publicado",
    published: true,
    abHeadlineA: "Tu descanso seguro en el centro de Chepén",
    abHeadlineB: "Reserva directo en Chepén con cochera gratis",
    isOfferLanding: false,
    campaignSlug: null,
  },
  {
    slug: "hostal-con-cochera-en-chepen",
    title: "Hostal con cochera en Chepén | Hostal La Bombonera",
    titleEn: "Hostal with free garage in Chepén | Hostal La Bombonera",
    h1: "Hostal con cochera gratis en Chepén",
    h1En: "Hostal with complimentary indoor garage in Chepén",
    intro:
      "Viaja en auto o camioneta con total tranquilidad: incluimos cochera privada dentro del hostal sin costo adicional para huéspedes.",
    introEn:
      "Travel by car with peace of mind: we include private indoor garage parking at no extra charge for registered guests.",
    content:
      "Encontrar estacionamiento seguro en el centro de Chepén es clave cuando viajas en vehículo propio. En Hostal La Bombonera dispones de cochera interna vigilada con cámaras las 24 horas.\n\nAl llegar puedes coordinar el ingreso directamente con nuestra recepción 24 h. Revisa las [habitaciones disponibles](/habitaciones), conoce más sobre la ciudad en la [Guía de Chepén](/blog) y asegura tu espacio en [Reservar](/reservar).",
    contentEn:
      "Finding safe parking in downtown Chepén matters when driving. At Hostal La Bombonera you get indoor garage parking monitored by 24h security cameras.\n\nCoordinate entry anytime with our 24h front desk. Check our [rooms](/habitaciones), read the [Chepén Guide](/blog), and [book now](/reservar).",
    image: "/fotos/cochera.jpg",
    metaTitle: "Hostal con cochera gratis en Chepén | La Bombonera",
    metaDescription:
      "Estacionamiento interno gratuito y vigilado 24 h para huéspedes en Chepén. Habitaciones confortables en Calle Arequipa 712.",
    editorialStatus: "publicado",
    published: true,
    abHeadlineA: "Hostal con cochera gratis y vigilancia 24 h en Chepén",
    abHeadlineB: "Viaja en auto a Chepén: cochera incluida sin costo",
    isOfferLanding: false,
    campaignSlug: null,
  },
  {
    slug: "hospedaje-por-trabajo-en-chepen",
    title: "Hospedaje por trabajo en Chepén | Hostal La Bombonera",
    titleEn: "Business lodging in Chepén | Hostal La Bombonera",
    h1: "Hospedaje por trabajo y viajes corporativos en Chepén",
    h1En: "Business & work travel lodging in Chepén",
    intro:
      "Wi-Fi estable en los 3 pisos, recepción 24 horas, mesa de trabajo en habitación, cochera gratuita y comprobantes de pago.",
    introEn:
      "Reliable Wi-Fi on all 3 floors, 24h reception, work desk in room, free garage, and electronic receipts.",
    content:
      "Si visitas Chepén por motivos laborales, supervisión de obra o gestiones comerciales, nuestro hostal ofrece descanso silencioso, agua caliente 24 h y conectividad en todos los pisos.\n\nPuedes solicitar boleta o factura electrónica (simulada en el entorno académico) desde el paso de reserva. Conoce las tarifas de [habitaciones](/habitaciones), lee la [Guía de Chepén](/blog) y confirma tu estadía en [Reservar](/reservar).",
    contentEn:
      "Whether you visit Chepén for work or business errands, our hostal offers quiet rest, 24h hot water, and reliable Wi-Fi across all floors.\n\nRequest receipts or invoices right during checkout. View [room rates](/habitaciones), explore our [Chepén Guide](/blog), and [book your stay](/reservar).",
    image: "/fotos/matrimonial-1.jpg",
    metaTitle: "Hospedaje por trabajo en Chepén | Wi-Fi y Cochera",
    metaDescription:
      "Alojamiento ideal para viajeros de trabajo en Chepén: Wi-Fi en 3 pisos, recepción 24 h, cochera gratis y emisión de factura.",
    editorialStatus: "publicado",
    published: true,
    abHeadlineA: "Alojamiento práctico para tu viaje de trabajo en Chepén",
    abHeadlineB: "Wi-Fi en 3 pisos, cochera y factura en el centro de Chepén",
    isOfferLanding: false,
    campaignSlug: null,
  },
  {
    slug: "hospedaje-cerca-de-san-jose-de-moro",
    title: "Hospedaje cerca de San José de Moro | Hostal La Bombonera",
    titleEn: "Lodging near San José de Moro | Hostal La Bombonera",
    h1: "Hospedaje para visitar San José de Moro desde Chepén",
    h1En: "Lodging to visit San José de Moro from Chepén",
    intro:
      "Base cómoda en el centro de Chepén para investigadores, turistas y delegaciones que visitan el complejo arqueológico San José de Moro.",
    introEn:
      "Comfortable base in downtown Chepén for researchers, travelers, and groups visiting the San José de Moro archaeological site.",
    content:
      "A pocos minutos por la Panamericana Norte desde Chepén se ubica San José de Moro, reconocido sitio arqueológico Mochica en el valle Jequetepeque.\n\nHospedarte en el centro de Chepén te brinda acceso rápido a transporte, restaurantes y descanso garantizado con recepción 24 horas. Revisa nuestras [habitaciones](/habitaciones), lee el artículo sobre cómo llegar en la [Guía de Chepén](/blog/como-llegar-a-san-jose-de-moro) y reserva en [Reservar](/reservar).",
    contentEn:
      "Just minutes along the Panamericana Norte from Chepén lies San José de Moro, the renowned Moche archaeological complex in the Jequetepeque Valley.\n\nStaying in downtown Chepén gives you easy access to transport and 24h hospitality. Explore our [rooms](/habitaciones), read our [Chepén Guide](/blog/como-llegar-a-san-jose-de-moro), and [book now](/reservar).",
    image: "/fotos/doble-1.jpg",
    metaTitle: "Hospedaje cerca de San José de Moro | Chepén",
    metaDescription:
      "Alójate en el centro de Chepén para visitar San José de Moro. Habitaciones matrimoniales y dobles con Wi-Fi y recepción 24 h.",
    editorialStatus: "publicado",
    published: true,
    abHeadlineA: "Tu base cómoda en Chepén para visitar San José de Moro",
    abHeadlineB: "Descansa en el centro de Chepén rumbo a San José de Moro",
    isOfferLanding: false,
    campaignSlug: null,
  },
];

export function pickAbHeadline(
  variant: AbVariant,
  defaultHeadline: string,
  headlineA?: string | null,
  headlineB?: string | null
): string {
  if (variant === "B" && headlineB && headlineB.trim()) {
    return headlineB.trim();
  }
  if (variant === "A" && headlineA && headlineA.trim()) {
    return headlineA.trim();
  }
  return defaultHeadline;
}

export function evaluateAbSample(visitsA: number, visitsB: number): {
  sufficient: boolean;
  notice: string | null;
} {
  const sufficient = visitsA >= 100 && visitsB >= 100;
  return {
    sufficient,
    notice: sufficient
      ? null
      : "muestra insuficiente (se requieren al menos 100 visitas por variante)",
  };
}

export function isDetractorScore(score: number): boolean {
  return Number.isInteger(score) && score >= 0 && score <= 6;
}

export function computePromoDiscount(params: {
  discountType: DiscountType;
  discountValue: number;
  baseAmount: number;
}): { discount: number; finalAmount: number } {
  const base = roundMoney(Math.max(0, params.baseAmount));
  const rawVal = Math.max(0, params.discountValue);
  const discount =
    params.discountType === "percent"
      ? roundMoney(Math.min(base, (base * Math.min(100, rawVal)) / 100))
      : roundMoney(Math.min(base, rawVal));
  return {
    discount,
    finalAmount: roundMoney(Math.max(0, base - discount)),
  };
}

export function validatePromoCodeRecord(
  promo: {
    id: string;
    code: string;
    discountType: DiscountType;
    discountValue: string | number;
    startsAt: string;
    endsAt: string;
    maxUses: number | null;
    usesCount: number;
    active: boolean;
  },
  baseAmount: number,
  todayISO: string = todayLimaISO()
):
  | { ok: true; discount: number; finalAmount: number; promoCodeId: string; code: string }
  | { ok: false; reason: string } {
  if (!promo.active) {
    return { ok: false, reason: "El código promocional está inactivo." };
  }
  if (promo.startsAt > todayISO || promo.endsAt < todayISO) {
    return { ok: false, reason: "El código promocional está vencido o aún no inicia." };
  }
  if (promo.maxUses !== null && promo.usesCount >= promo.maxUses) {
    return { ok: false, reason: "Este código promocional agotó sus usos disponibles." };
  }
  const { discount, finalAmount } = computePromoDiscount({
    discountType: promo.discountType,
    discountValue: toNumber(promo.discountValue),
    baseAmount,
  });
  return {
    ok: true,
    discount,
    finalAmount,
    promoCodeId: promo.id,
    code: promo.code,
  };
}

export async function validatePromoCodeFromDb(
  rawCode: string,
  baseAmount: number,
  database: Database = db
) {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { ok: false as const, reason: "Ingresa un código promocional." };
  }
  if (!process.env.DATABASE_URL) {
    return { ok: false as const, reason: "Código promocional no encontrado." };
  }
  const [row] = await database
    .select()
    .from(promoCodes)
    .where(eq(promoCodes.code, code))
    .limit(1);
  if (!row) {
    return { ok: false as const, reason: "Código promocional no encontrado." };
  }
  return validatePromoCodeRecord(row, baseAmount);
}

export async function getLandingBySlug(
  slug: string
): Promise<PublicLandingPage | null> {
  const clean = slug.trim().toLowerCase();
  if (process.env.DATABASE_URL) {
    try {
      const [row] = await db
        .select()
        .from(landingPages)
        .where(eq(landingPages.slug, clean))
        .limit(1);
      if (row) {
        return {
          id: row.id,
          slug: row.slug,
          title: row.title,
          titleEn: row.titleEn,
          h1: row.h1,
          h1En: row.h1En,
          intro: row.intro,
          introEn: row.introEn,
          content: row.content,
          contentEn: row.contentEn,
          image: row.image,
          metaTitle: row.metaTitle,
          metaDescription: row.metaDescription,
          editorialStatus: row.editorialStatus,
          scheduledAt: row.scheduledAt ? row.scheduledAt.toISOString() : null,
          published: row.published,
          abHeadlineA: row.abHeadlineA,
          abHeadlineB: row.abHeadlineB,
          isOfferLanding: row.isOfferLanding,
          campaignSlug: row.campaignSlug,
        };
      }
    } catch {
      // Fallback if table not yet migrated in Supabase
    }
  }

  const fallback = DEFAULT_SEO_LANDINGS.find((l) => l.slug === clean);
  if (!fallback) return null;
  return {
    ...fallback,
    id: `default-${fallback.slug}`,
    scheduledAt: null,
  };
}

export async function publishDueScheduledContent(
  database: Database = db
): Promise<{ postsPublished: number; landingsPublished: number }> {
  if (!process.env.DATABASE_URL) {
    return { postsPublished: 0, landingsPublished: 0 };
  }
  const now = new Date();
  try {
    const duePosts = await database
      .update(posts)
      .set({
        published: true,
        editorialStatus: "publicado",
        publishedAt: sql`COALESCE(${posts.publishedAt}, ${now})`,
        updatedAt: now,
      })
      .where(
        and(
          eq(posts.published, false),
          lte(posts.scheduledAt, now)
        )
      )
      .returning({ id: posts.id });

    const dueLandings = await database
      .update(landingPages)
      .set({
        published: true,
        editorialStatus: "publicado",
        updatedAt: now,
      })
      .where(
        and(
          eq(landingPages.published, false),
          lte(landingPages.scheduledAt, now)
        )
      )
      .returning({ id: landingPages.id });

    return {
      postsPublished: duePosts.length,
      landingsPublished: dueLandings.length,
    };
  } catch {
    return { postsPublished: 0, landingsPublished: 0 };
  }
}

export async function getAllLandingsForPanel(): Promise<PublicLandingPage[]> {
  if (!process.env.DATABASE_URL) {
    return DEFAULT_SEO_LANDINGS.map((l) => ({
      ...l,
      id: `default-${l.slug}`,
      scheduledAt: null,
    }));
  }
  try {
    const rows = await db
      .select()
      .from(landingPages)
      .orderBy(desc(landingPages.updatedAt));
    if (rows.length === 0) {
      return DEFAULT_SEO_LANDINGS.map((l) => ({
        ...l,
        id: `default-${l.slug}`,
        scheduledAt: null,
      }));
    }
    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      titleEn: row.titleEn,
      h1: row.h1,
      h1En: row.h1En,
      intro: row.intro,
      introEn: row.introEn,
      content: row.content,
      contentEn: row.contentEn,
      image: row.image,
      metaTitle: row.metaTitle,
      metaDescription: row.metaDescription,
      editorialStatus: row.editorialStatus,
      scheduledAt: row.scheduledAt ? row.scheduledAt.toISOString() : null,
      published: row.published,
      abHeadlineA: row.abHeadlineA,
      abHeadlineB: row.abHeadlineB,
      isOfferLanding: row.isOfferLanding,
      campaignSlug: row.campaignSlug,
    }));
  } catch {
    return DEFAULT_SEO_LANDINGS.map((l) => ({
      ...l,
      id: `default-${l.slug}`,
      scheduledAt: null,
    }));
  }
}
