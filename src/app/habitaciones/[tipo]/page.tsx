import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BedDouble, Check, Clock, ShieldCheck, Tv, Users } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { RoomPhotoGallery } from "@/components/public/room-photo-gallery";
import { TrackRoomView, WhatsAppTrackButton } from "@/components/public/analytics-events";
import { type DepositRule, type PublicRoomTypeItem } from "@/lib/public-constants";
import { getPublicHostelData } from "@/lib/public-data";
import { getCurrentLocale } from "@/lib/i18n-helpers";
import { formatMoney } from "@/lib/money";

async function resolveRoomType(
  tipo: string
): Promise<PublicRoomTypeItem | null> {
  const norm = tipo.trim().toLowerCase();
  const { roomTypes } = await getPublicHostelData();
  if (norm === "matrimonial" || norm === "mat") {
    return roomTypes.find((t) => t.code === "MAT") ?? null;
  }
  if (norm === "doble" || norm === "dob") {
    return roomTypes.find((t) => t.code === "DOB") ?? null;
  }
  return null;
}

function formatDepositRuleText(rule: DepositRule, isEn: boolean): string {
  if (rule.type === "fixed" && rule.value > 0) {
    return isEn
      ? `Advance deposit: ${formatMoney(rule.value)} (fixed)`
      : `Adelanto requerido: ${formatMoney(rule.value)} (monto fijo)`;
  }
  if (rule.type === "percent" && rule.value > 0) {
    return isEn
      ? `Advance deposit: ${rule.value}% of stay total`
      : `Adelanto requerido: ${rule.value}% del total`;
  }
  return isEn
    ? "Advance deposit: 1st night rate"
    : "Adelanto requerido: primera noche";
}

export function generateStaticParams() {
  return [
    { tipo: "matrimonial" },
    { tipo: "doble" },
    { tipo: "mat" },
    { tipo: "dob" },
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tipo: string }>;
}): Promise<Metadata> {
  const { tipo } = await params;
  const rt = await resolveRoomType(tipo);
  if (!rt) {
    return {
      title: "Habitación no encontrada | Hostal La Bombonera",
      description: "Consulta nuestras habitaciones disponibles en Chepén.",
    };
  }
  return {
    title: `${rt.name} | Hostal La Bombonera`,
    description: `${rt.name} desde ${formatMoney(rt.basePrice)} por noche. Capacidad ${rt.capacity} personas, Wi-Fi, TV Netflix y cochera gratis.`,
  };
}

function RoomDetailBody({
  rt,
  info,
  isEn,
  datesLabel,
}: {
  rt: PublicRoomTypeItem;
  info: Awaited<ReturnType<typeof getPublicHostelData>>["info"];
  isEn: boolean;
  datesLabel?: string;
}) {
  const name = isEn
    ? rt.code === "MAT"
      ? "Matrimonial Room"
      : "Double Twin Room"
    : rt.name;
  const description = isEn
    ? rt.code === "MAT"
      ? "Comfortable private room with double bed, private bathroom, hot water, Wi-Fi, and streaming TV."
      : "Spacious room with two beds, private bathroom, hot water, Wi-Fi, and streaming TV."
    : rt.description;

  const bedValue = isEn
    ? rt.code === "MAT"
      ? "1 double bed"
      : "2 double beds"
    : rt.bed;
  const bathValue = isEn
    ? rt.bathroom
      ? "Private bathroom with hot water"
      : undefined
    : rt.bathroom;
  const tvValue = isEn
    ? rt.tv
      ? "TV with Netflix, Disney+ & YouTube"
      : undefined
    : rt.tv;

  const amenities = isEn
    ? [
        "Wi-Fi on all 3 floors",
        "Free indoor garage (subject to availability)",
        "24-hour reception",
      ]
    : rt.amenities;

  const specs = [
    bedValue
      ? {
          label: isEn ? "Bed" : "Cama",
          value: bedValue,
          icon: BedDouble,
        }
      : null,
    bathValue
      ? {
          label: isEn ? "Bathroom" : "Baño",
          value: bathValue,
          icon: ShieldCheck,
        }
      : null,
    tvValue
      ? {
          label: "TV",
          value: tvValue,
          icon: Tv,
        }
      : null,
    {
      label: isEn ? "Capacity" : "Capacidad",
      value: isEn
        ? `Up to ${rt.capacity} guest(s)`
        : `Hasta ${rt.capacity} persona(s)`,
      icon: Users,
    },
  ].filter((x): x is NonNullable<typeof x> => x !== null);

  const waDigits = info.whatsappNumber.replace(/\D/g, "") || "15550000000";
  const waText = datesLabel
    ? `Hola, quiero información sobre la ${rt.name} para ${datesLabel}.`
    : `Hola, quiero información sobre la ${rt.name}.`;
  const waUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(waText)}`;

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
  const hotelRoomJsonLd = {
    "@context": "https://schema.org",
    "@type": "HotelRoom",
    name: rt.name,
    description: rt.description,
    occupancy: {
      "@type": "QuantitativeValue",
      maxValue: rt.capacity,
    },
    image: rt.photos.map((p) => `${siteUrl}${p}`),
    offers: {
      "@type": "Offer",
      priceCurrency: "PEN",
      price: rt.basePrice.toFixed(2),
      availability: "https://schema.org/InStock",
      url: `${siteUrl}/habitaciones/${rt.slug}`,
    },
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(hotelRoomJsonLd) }}
      />
      <TrackRoomView
        itemId={rt.code}
        itemName={rt.name}
        price={rt.basePrice}
      />

      <Link
        href="/habitaciones"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-brand-action hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />{" "}
        {isEn ? "Back to rooms" : "Volver a habitaciones"}
      </Link>

      <div className="mt-4">
        <RoomPhotoGallery photos={rt.photos} roomName={name} isEn={isEn} />
      </div>

      <div className="mt-8 rounded-2xl border border-border-subtle bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-brand-deep">{name}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-text-secondary">
              <Users className="h-4 w-4 text-brand-action" />
              {isEn
                ? `Max capacity: ${rt.capacity} guest(s)`
                : `Capacidad máxima: ${rt.capacity} persona(s)`}
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-surface px-4 py-3 text-right">
            <p className="text-xl font-bold text-brand-action">
              {isEn ? "From" : "Desde"} {formatMoney(rt.basePrice)}{" "}
              <span className="text-sm font-normal text-text-secondary">
                {isEn ? "/ night" : "/ noche"}
              </span>
            </p>
            {info.checkInTime && info.checkOutTime ? (
              <p className="mt-1 flex items-center justify-end gap-1 text-xs text-text-secondary">
                <Clock className="h-3.5 w-3.5 text-brand-action" />
                Check-in {info.checkInTime} · Check-out {info.checkOutTime}
              </p>
            ) : null}
            <p className="mt-1 text-xs font-medium text-text-primary">
              {formatDepositRuleText(info.depositRule, isEn)}
            </p>
            <Link
              href="/legal/cancelacion-y-reembolsos"
              className="mt-1 inline-block text-xs font-semibold text-brand-action underline"
            >
              {isEn ? "Cancellation policy" : "Política de cancelación"}
            </Link>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-text-primary">
          {description}
        </p>

        <h2 className="mt-6 text-base font-bold text-brand-deep">
          {isEn ? "What's included" : "Lo que incluye"}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {specs.map((spec) => {
            const Icon = spec.icon;
            return (
              <div
                key={spec.label}
                className="flex items-start gap-2.5 rounded-xl border border-border-subtle bg-surface p-3 text-sm"
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-action" />
                <div>
                  <span className="block text-xs font-semibold text-text-secondary">
                    {spec.label}
                  </span>
                  <span className="font-medium text-text-primary">
                    {spec.value}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {amenities.length > 0 ? (
          <ul className="mt-4 grid gap-2 text-sm text-text-primary sm:grid-cols-2">
            {amenities.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-brand-action" />
                {item}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={`/reservar?type=${rt.code}`}
            className="inline-flex min-h-[48px] items-center rounded-lg bg-brand-action px-6 py-3 text-sm font-semibold text-white hover:bg-brand-action-hover"
          >
            {isEn ? "Check dates & book" : "Consultar fechas y reservar"}
          </Link>
          <WhatsAppTrackButton
            href={waUrl}
            label={isEn ? "Ask on WhatsApp" : "Preguntar por WhatsApp"}
            itemName={rt.name}
          />
        </div>
      </div>
    </div>
  );
}

async function HabitacionTipoLocalized({
  rt,
  info,
  searchParams,
}: {
  rt: PublicRoomTypeItem;
  info: Awaited<ReturnType<typeof getPublicHostelData>>["info"];
  searchParams: Promise<{ checkIn?: string; checkOut?: string }>;
}) {
  const [locale, sp] = await Promise.all([getCurrentLocale(), searchParams]);
  const isEn = locale === "en";
  const datesLabel =
    sp.checkIn && sp.checkOut
      ? `${sp.checkIn} al ${sp.checkOut}`
      : sp.checkIn
        ? sp.checkIn
        : undefined;

  return (
    <RoomDetailBody rt={rt} info={info} isEn={isEn} datesLabel={datesLabel} />
  );
}

export default async function HabitacionTipoPage({
  params,
  searchParams,
}: {
  params: Promise<{ tipo: string }>;
  searchParams: Promise<{ checkIn?: string; checkOut?: string }>;
}) {
  const [{ tipo }, hostelData] = await Promise.all([
    params,
    getPublicHostelData(),
  ]);
  const norm = tipo.trim().toLowerCase();
  const rt =
    norm === "matrimonial" || norm === "mat"
      ? (hostelData.roomTypes.find((t) => t.code === "MAT") ?? null)
      : norm === "doble" || norm === "dob"
        ? (hostelData.roomTypes.find((t) => t.code === "DOB") ?? null)
        : null;
  if (!rt) notFound();

  return (
    <PublicShell>
      <Suspense
        fallback={
          <RoomDetailBody rt={rt} info={hostelData.info} isEn={false} />
        }
      >
        <HabitacionTipoLocalized
          rt={rt}
          info={hostelData.info}
          searchParams={searchParams}
        />
      </Suspense>
    </PublicShell>
  );
}
