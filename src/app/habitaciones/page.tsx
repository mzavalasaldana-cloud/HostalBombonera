import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Check, Users } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { ReferentialPhoto } from "@/components/public/referential-photo";
import { PromoBanner } from "@/components/public/promo-banner";
import { getActivePromotions } from "@/lib/promotions";
import {
  getLiveHomeAvailability,
  getPublicHostelData,
} from "@/lib/public-data";
import { getCurrentLocale } from "@/lib/i18n-helpers";
import { formatMoney } from "@/lib/money";

export async function generateMetadata(): Promise<Metadata> {
  const { roomTypes } = await getPublicHostelData();
  const mat = roomTypes.find((r) => r.code === "MAT");
  const dob = roomTypes.find((r) => r.code === "DOB");
  return {
    title: "Habitaciones y tarifas | Hostal La Bombonera",
    description: `Habitaciones matrimoniales desde ${formatMoney(mat?.basePrice ?? 50)} y dobles desde ${formatMoney(dob?.basePrice ?? 70)} en Chepén. Wi-Fi, TV con Netflix, agua caliente y cochera gratis.`,
    openGraph: {
      title: "Habitaciones y tarifas | Hostal La Bombonera",
      description:
        "Habitaciones matrimoniales y dobles en el centro de Chepén.",
      images: ["/fotos/matrimonial-1.jpg"],
    },
  };
}

async function HabitacionesContent() {
  const [{ roomTypes, info }, live, activePromos, locale] = await Promise.all([
    getPublicHostelData(),
    getLiveHomeAvailability(),
    getActivePromotions(),
    getCurrentLocale(),
  ]);
  const isEn = locale === "en";

  return (
    <>
      <PromoBanner promotions={activePromos} locale={locale} />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-3xl font-bold text-brand-deep">
          {isEn ? "Rooms in Chepén" : "Habitaciones en Chepén"}
        </h1>
        <p className="mt-2 text-sm text-text-primary">
          {isEn
            ? `We offer 10 double rooms and 2 twin rooms across 3 floors.${info.checkInTime && info.checkOutTime ? ` Check-in ${info.checkInTime} · Check-out ${info.checkOutTime} ·` : ""} Free cancellation up to ${info.cancellationHours}h prior.`
            : `Contamos con 10 habitaciones matrimoniales y 2 habitaciones dobles en 3 pisos.${info.checkInTime && info.checkOutTime ? ` Check-in ${info.checkInTime} · Check-out ${info.checkOutTime} ·` : ""} Cancelación gratuita hasta ${info.cancellationHours} h antes.`}
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {roomTypes.map((rt) => {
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
            const amenities = isEn
              ? [
                  "Private bathroom & 24h hot water",
                  "Wi-Fi on all 3 floors",
                  "TV with Netflix, Disney+ & YouTube",
                  "Free indoor garage (subject to availability)",
                ]
              : rt.amenities;
            return (
              <article
                key={rt.code}
                className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-xs"
              >
                <ReferentialPhoto
                  src={rt.photos[0]}
                  alt={`${name} — Hostal La Bombonera`}
                  className="h-60 w-full"
                />
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-2xl font-bold text-brand-deep">
                        {name}
                      </h2>
                      <span className="text-base font-bold text-brand-action">
                        {isEn ? "From" : "Desde"} {formatMoney(rt.basePrice)}{" "}
                        {isEn ? "/ night" : "/ noche"}
                      </span>
                    </div>

                    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-text-secondary">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-4 w-4 text-brand-action" />
                        {isEn
                          ? `Up to ${rt.capacity} guests`
                          : `Hasta ${rt.capacity} personas`}
                      </span>
                      {live.byCode[rt.code] > 0 && live.byCode[rt.code] <= 2 ? (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                          {isEn
                            ? `Only ${live.byCode[rt.code]} left today`
                            : `Quedan ${live.byCode[rt.code]} hoy`}
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-3 text-sm text-text-primary">
                      {description}
                    </p>

                    <ul className="mt-4 space-y-1.5 text-xs text-text-primary">
                      {amenities.map((a) => (
                        <li key={a} className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-brand-action" />
                          {a}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href={`/habitaciones/${rt.slug}`}
                      className="inline-flex min-h-[44px] items-center rounded-lg border border-brand-action px-4 py-2 text-sm font-semibold text-brand-action hover:bg-brand-action hover:text-white"
                    >
                      {isEn ? "View details" : "Ver detalle"}
                    </Link>
                    <Link
                      href="/reservar"
                      className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
                    >
                      {isEn ? "Book now" : "Reservar"}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </>
  );
}

export default function HabitacionesPublicPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-10" />}>
        <HabitacionesContent />
      </Suspense>
    </PublicShell>
  );
}
