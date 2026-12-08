import type { RoomTypeCode } from "@/db/schema";
import { getPhotoUrlsByGroup } from "@/lib/photos";

/** Número que recibe Yape y Plin (confirmado por el hostal el 07/12/2026). */
export const YAPE_PLIN_NUMBER_DISPLAY = "906 849 277";
export const YAPE_PLIN_NUMBER_RAW = "906849277";

export const DEFAULT_HOSTEL_INFO = {
  name: "Hostal La Bombonera",
  legalName: "",
  slogan: "Tu descanso, en el centro de Chepén",
  address: "Calle Arequipa 712, Chepén",
  fiscalAddress: "",
  reference: "A unas cuadras de la Plaza de Armas de Chepén",
  phoneDisplay: "906 849 277",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "15550000000",
  email: "msaldana.skf@hotmail.com",
  ruc: "",
  // Punto de "Arequipa 712, Chepén 13871" en Google Maps (verificado el 07/12/2026).
  // Ajustes → Ubicación puede reemplazarlo.
  lat: -7.2303713 as number | null,
  lng: -79.4286732 as number | null,
  checkInTime: "",
  checkOutTime: "",
  cancellationHours: 24,
  holdMinutes: 15,
  receptionPayHoldHours: 2,
  depositRule: { type: "first_night" as const, value: 0 },
  loyaltyEnabled: false,
} as const;

export type DepositRuleType = "first_night" | "fixed" | "percent";

export interface DepositRule {
  type: DepositRuleType;
  value: number;
}

export const GOOGLE_MAPS_QUERY = encodeURIComponent(
  "Calle Arequipa 712, Chepen, La Libertad, Peru"
);

export const GOOGLE_MAPS_EMBED_URL = `https://www.google.com/maps?q=${GOOGLE_MAPS_QUERY}&output=embed`;
export const GOOGLE_MAPS_DIRECT_URL = `https://www.google.com/maps/search/?api=1&query=${GOOGLE_MAPS_QUERY}`;

export interface PublicRoomTypeItem {
  slug: "matrimonial" | "doble";
  code: RoomTypeCode;
  name: string;
  capacity: number;
  basePrice: number;
  description: string;
  bed?: string;
  bathroom?: string;
  tv?: string;
  amenities: string[];
  photos: string[];
}

export const DEFAULT_ROOM_TYPES: readonly PublicRoomTypeItem[] = [
  {
    slug: "matrimonial",
    code: "MAT",
    name: "Habitación Matrimonial",
    capacity: 2,
    basePrice: 50,
    description:
      "Habitación cómoda con cama de dos plazas, ideal para parejas o viajeros por trabajo en el centro de Chepén.",
    amenities: [],
    photos: getPhotoUrlsByGroup("matrimonial"),
  },
  {
    slug: "doble",
    code: "DOB",
    name: "Habitación Doble",
    capacity: 4,
    basePrice: 70,
    description:
      "Habitación amplia con dos camas, perfecta para familias, grupos o estadías de trabajo compartidas.",
    amenities: [],
    photos: getPhotoUrlsByGroup("doble"),
  },
];

export const DEFAULT_FAQ_ITEMS = [
  {
    question: "¿Cuál es el horario de ingreso (check-in) y salida (check-out)?",
    answer:
      "El ingreso es desde las 13:00 y la salida hasta las 12:00. Contamos con recepción las 24 horas para recibirte cuando llegues.",
  },
  {
    question: "¿Tienen cochera disponible y cuánto cuesta?",
    answer:
      "Sí, ofrecemos cochera gratis para nuestros huéspedes durante su estancia (sujeta a orden de llegada).",
  },
  {
    question: "¿Qué servicios incluyen todas las habitaciones?",
    answer:
      "Todas incluyen Wi-Fi en todos los pisos, TV con Netflix, Disney Plus y YouTube, agua caliente y respaldo de cámaras de seguridad.",
  },
  {
    question: "¿Qué medios de pago aceptan y emiten comprobante?",
    answer:
      "Aceptamos Yape, Plin, efectivo, transferencia y tarjeta. Emitimos boleta y factura electrónica.",
  },
  {
    question: "¿Cuál es la política de cancelación y reserva?",
    answer:
      "Puedes cancelar sin costo hasta 24 horas antes del ingreso. Al reservar en línea aplicamos un bloqueo temporal de 15 minutos mientras registras tu abono (1 noche de adelanto) o eliges pagar al llegar.",
  },
  {
    question: "¿El hostal tiene bar o tienda?",
    answer:
      "Sí, contamos con Bar y tienda dentro del hostal con bebidas, snacks y productos de aseo y limpieza. Puedes ver los productos en /bar-y-tienda y cargar tu consumo directamente a tu habitación.",
  },
] as const;

export function buildPublicWhatsAppUrl(
  customText?: string,
  fallbackNumber?: string
): string {
  const num = (
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
    fallbackNumber ||
    DEFAULT_HOSTEL_INFO.whatsappNumber
  ).replace(/\D/g, "");
  const text =
    customText ??
    "Hola, vengo de la web del Hostal La Bombonera (Chepén). Quisiera consultar disponibilidad.";
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
}

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");

  const prodDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (prodDomain) {
    return (
      prodDomain.startsWith("http") ? prodDomain : `https://${prodDomain}`
    ).replace(/\/+$/, "");
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return (
      vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`
    ).replace(/\/+$/, "");
  }

  if (process.env.NODE_ENV === "production") {
    return "https://hostal-la-bombonera.vercel.app";
  }

  return "http://localhost:3000";
}

export const getPublicSiteUrl = getSiteUrl;

export function isIndexingAllowed(): boolean {
  const enabled =
    process.env.INDEXING_ENABLED === "true" ||
    process.env.ALLOW_INDEXING === "true";
  if (!enabled) return false;
  try {
    const hostname = new URL(getSiteUrl()).hostname.toLowerCase();
    if (hostname.endsWith(".vercel.app") || hostname === "vercel.app") {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function isBookingFlowPath(pathname: string): boolean {
  const stripped = pathname.replace(/^\/(es|en)(?=\/|$)/, "") || "/";
  return (
    stripped === "/reservar" ||
    stripped.startsWith("/reservar/") ||
    stripped === "/mi-reserva" ||
    stripped.startsWith("/mi-reserva/")
  );
}
