import { Suspense } from "react";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Car,
  Clock,
  Tv,
  Wifi,
  Droplets,
  ShieldCheck,
  MapPin,
  ArrowRight,
  HelpCircle,
} from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { ReferentialPhoto } from "@/components/public/referential-photo";
import { BookingSearchBar } from "@/components/public/booking-search-bar";
import { LodgingJsonLd } from "@/components/public/lodging-json-ld";
import { PromoBanner } from "@/components/public/promo-banner";
import { ReviewsCarousel } from "@/components/public/reviews-carousel";
import { BarStoreServiceCard } from "@/components/public/bar-store-service-card";
import { getPublicStoreData } from "@/lib/store";
import {
  GOOGLE_MAPS_DIRECT_URL,
  GOOGLE_MAPS_EMBED_URL,
} from "@/lib/public-constants";
import {
  getCampaignVariants,
  getLiveHomeAvailability,
  getPublicHostelData,
} from "@/lib/public-data";
import { getActivePromotions } from "@/lib/promotions";
import { computeReviewSummary, getApprovedReviews } from "@/lib/reviews";
import { getCurrentLocale } from "@/lib/i18n-helpers";
import { getLandingBySlug, pickAbHeadline } from "@/lib/marketing";
import { AB_VARIANT_COOKIE_NAME, normalizeAbVariant } from "@/lib/utm";
import { formatMoney } from "@/lib/money";

export async function generateMetadata(): Promise<Metadata> {
  const { minPrice } = await getPublicHostelData();
  return {
    title: "Hostal La Bombonera | Hospedaje en el centro de Chepén",
    description: `Tu descanso, en el centro de Chepén. Habitaciones desde ${formatMoney(minPrice)} con cochera gratis, recepción 24 h, Wi-Fi y TV con Netflix.`,
    openGraph: {
      title: "Hostal La Bombonera — Chepén",
      description:
        "Habitaciones matrimoniales y dobles en Calle Arequipa 712, Chepén. Cochera gratis y recepción 24 horas.",
      type: "website",
      locale: "es_PE",
      images: ["/fotos/hero-hostal.jpg"],
    },
  };
}

async function DynamicHero({
  searchParams,
  searchBarSlot,
}: {
  searchParams: Promise<{ utm_campaign?: string }>;
  searchBarSlot?: React.ReactNode;
}) {
  const [params, { info, minPrice }, live, variants, locale, cookieStore, homeLanding] =
    await Promise.all([
      searchParams,
      getPublicHostelData(),
      getLiveHomeAvailability(),
      getCampaignVariants(),
      getCurrentLocale(),
      cookies(),
      getLandingBySlug("hospedaje-en-chepen"),
    ]);
  const isEn = locale === "en";
  const abVariant =
    normalizeAbVariant(cookieStore.get(AB_VARIANT_COOKIE_NAME)?.value) ?? "A";

  const campaignKey = (params.utm_campaign ?? "").trim().toLowerCase();
  const variant = campaignKey ? variants[campaignKey] : undefined;
  const heroTitle =
    variant?.title ||
    (isEn
      ? info.name
      : pickAbHeadline(
          abVariant,
          info.name,
          homeLanding?.abHeadlineA ?? info.name,
          homeLanding?.abHeadlineB ?? "Hostal La Bombonera — Reserva directo en Chepén"
        ));
  const heroSubtitle =
    variant?.subtitle ||
    (isEn ? "“Your rest, in downtown Chepén”" : `“${info.slogan}”`);
  const heroImage = variant?.image || "/fotos/hero-hostal.jpg";

  return (
    <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-8 md:grid-cols-2 md:gap-8 md:py-14">
      <div className="order-1 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-block rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand-deep">
            {info.address} · {isEn ? "Downtown Chepén" : "Centro de Chepén"}
          </span>
          {live.totalAvailableToday > 0 ? (
            <span className="inline-block rounded-full bg-[#132A40] px-3 py-1 text-xs font-semibold text-[#F0F4F8] ring-1 ring-brand-light/70">
              {isEn
                ? `Today: ${live.totalAvailableToday} rooms available from ${formatMoney(minPrice)}`
                : `Hoy: ${live.totalAvailableToday} habitaciones disponibles desde ${formatMoney(minPrice)}`}
            </span>
          ) : null}
        </div>
        <h1 className="text-3xl font-bold leading-tight text-[#F0F4F8] sm:text-4xl">
          {heroTitle}
        </h1>
        <p className="text-lg text-[#E6EDF3]">{heroSubtitle}</p>
        <p className="text-sm leading-relaxed text-[#A9B8C6]">
          {isEn
            ? `Double and twin rooms from ${formatMoney(minPrice)} per night, with free private garage, 24h reception, Wi-Fi, and streaming TV.${info.checkInTime && info.checkOutTime ? ` Check-in ${info.checkInTime} · Check-out ${info.checkOutTime}.` : ""}`
            : `Habitaciones matrimoniales desde ${formatMoney(minPrice)} la noche y habitaciones dobles familiares, con cochera gratis, recepción 24 h, Wi-Fi y streaming en tu habitación.${info.checkInTime && info.checkOutTime ? ` Check-in ${info.checkInTime} · Check-out ${info.checkOutTime}.` : ""}`}
        </p>
      </div>

      <div className="order-2 md:order-3 md:col-span-2">{searchBarSlot}</div>

      <div className="order-3 overflow-hidden rounded-2xl border-2 border-brand-light/70 shadow-xl md:order-2">
        <ReferentialPhoto
          src={heroImage}
          alt="Fachada e interior del Hostal La Bombonera en el centro de Chepén"
          priority
          sizes="(max-width: 768px) 100vw, 50vw"
          className="h-56 w-full sm:h-72"
        />
      </div>
    </div>
  );
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ utm_campaign?: string }>;
}) {
  const [{ info, roomTypes, faq, minPrice }, live, activePromos, approvedReviews, locale, storeData] =
    await Promise.all([
      getPublicHostelData(),
      getLiveHomeAvailability(),
      getActivePromotions(),
      getApprovedReviews(),
      getCurrentLocale(),
      getPublicStoreData(),
    ]);
  const isEn = locale === "en";

  const reviewSummary = computeReviewSummary(approvedReviews);

  return (
    <PublicShell>
      <LodgingJsonLd />
      <PromoBanner promotions={activePromos} locale={locale} />

      {/* Hero + Buscador de fechas */}
      <section className="relative border-b border-border-subtle bg-brand-deep text-[#E6EDF3]">
        <Suspense
          fallback={
            <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-8 md:grid-cols-2 md:gap-8 md:py-14">
              <div className="order-1 space-y-4">
                <span className="inline-block rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand-deep">
                  {info.address} · Centro de Chepén
                </span>
                <h1 className="text-3xl font-bold leading-tight text-[#F0F4F8] sm:text-4xl">
                  {info.name}
                </h1>
                <p className="text-lg text-[#E6EDF3]">“{info.slogan}”</p>
                <p className="text-sm leading-relaxed text-[#A9B8C6]">
                  Habitaciones matrimoniales desde {formatMoney(minPrice)} la
                  noche y habitaciones dobles familiares.
                </p>
              </div>
              <div className="order-2 md:order-3 md:col-span-2">
                <BookingSearchBar />
              </div>
              <div className="order-3 overflow-hidden rounded-2xl border-2 border-brand-light/70 shadow-xl md:order-2">
                <ReferentialPhoto
                  src="/fotos/hero-hostal.jpg"
                  alt="Fachada e interior del Hostal La Bombonera en el centro de Chepén"
                  priority
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="h-56 w-full sm:h-72"
                />
              </div>
            </div>
          }
        >
          <DynamicHero
            searchParams={searchParams}
            searchBarSlot={<BookingSearchBar />}
          />
        </Suspense>
      </section>

      {/* 3 beneficios principales (SPEC §7) */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold text-brand-deep">
          {isEn
            ? "Comfort and safety in every stay"
            : "Comodidad y seguridad en cada estancia"}
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          <article className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-light text-brand-deep">
              <Car className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-brand-deep">
              {isEn ? "Free garage" : "Cochera gratis"}
            </h3>
            <p className="mt-1.5 text-sm text-text-primary">
              {isEn
                ? "Complimentary indoor parking for guests inside the property, no hidden fees."
                : "Estacionamiento gratuito para huéspedes dentro del hostal, sin costos ocultos."}
            </p>
          </article>

          <article className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-light text-brand-deep">
              <Clock className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-brand-deep">
              {isEn ? "24h reception" : "Recepción 24 h"}
            </h3>
            <p className="mt-1.5 text-sm text-text-primary">
              {isEn
                ? "Continuous day and night attention, security cameras, and receipt/invoice issuance."
                : "Atención continua día y noche, cámaras de seguridad y emisión de boleta o factura electrónica."}
            </p>
          </article>

          <article className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-light text-brand-deep">
              <Tv className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-brand-deep">
              {isEn ? "Wi-Fi & Netflix" : "Wi-Fi y Netflix"}
            </h3>
            <p className="mt-1.5 text-sm text-text-primary">
              {isEn
                ? "Wi-Fi on all floors, hot water 24/7, and TV with Netflix, Disney+, and YouTube."
                : "Wi-Fi en todos los pisos, agua caliente y TV con Netflix, Disney Plus y YouTube."}
            </p>
          </article>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <Wifi className="h-4 w-4 text-brand-action" />{" "}
            {isEn ? "Wi-Fi on 3 floors" : "Wi-Fi en 3 pisos"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Droplets className="h-4 w-4 text-brand-action" />{" "}
            {isEn ? "24h hot water" : "Agua caliente 24 h"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-brand-action" />{" "}
            {isEn ? "Security cameras" : "Cámaras de seguridad"}
          </span>
        </div>

        <div className="mt-6">
          <BarStoreServiceCard
            schedule={storeData.schedule}
            scheduleConfigured={storeData.scheduleConfigured}
          />
        </div>
      </section>

      {/* Tarjetas de habitaciones */}
      <section className="border-y border-border-subtle bg-surface py-12">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-brand-deep">
                {isEn ? "Our rooms" : "Nuestras habitaciones"}
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                {isEn
                  ? "12 rooms across 3 floors with transparent rates."
                  : "12 habitaciones distribuidas en 3 pisos con tarifa transparente."}
              </p>
            </div>
            <Link
              href="/habitaciones"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-action hover:underline"
            >
              {isEn ? "View all" : "Ver todas"} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {roomTypes.map((rt) => {
              const countToday = live.byCode[rt.code];
              return (
                <article
                  key={rt.code}
                  className="reveal-smooth flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-xs"
                >
                  <ReferentialPhoto
                    src={rt.photos[0]}
                    alt={`${rt.name} del Hostal La Bombonera`}
                    className="h-56 w-full"
                  />
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-xl font-bold text-brand-deep">
                          {rt.name}
                        </h3>
                        <p className="text-sm font-bold text-brand-action">
                          {isEn ? "From" : "Desde"} {formatMoney(rt.basePrice)}{" "}
                          <span className="font-normal text-text-secondary">
                            {isEn ? "/ night" : "/ noche"}
                          </span>
                        </p>
                      </div>
                      <p className="mt-2 text-sm text-text-primary">
                        {rt.description}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-medium text-text-secondary">
                        <span>
                          {isEn
                            ? `Max capacity: ${rt.capacity} guest(s)`
                            : `Capacidad máxima: ${rt.capacity} persona(s)`}
                        </span>
                        {countToday > 0 && countToday <= 2 ? (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                            {isEn ? `Only ${countToday} left` : `Quedan ${countToday}`}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-3">
                      <Link
                        href={`/habitaciones/${rt.slug}`}
                        className="inline-flex min-h-[44px] items-center rounded-lg border border-brand-action px-4 py-2 text-sm font-semibold text-brand-action hover:bg-brand-action hover:text-white"
                      >
                        {isEn ? "View details" : "Ver detalles"}
                      </Link>
                      <Link
                        href="/reservar"
                        className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
                      >
                        {isEn ? "Book now" : "Reservar ahora"}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Carrusel de reseñas aprobadas (C.6) */}
      <ReviewsCarousel
        reviews={approvedReviews}
        average={reviewSummary?.average ?? null}
      />

      {/* Mapa y Preguntas frecuentes */}
      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-12 lg:grid-cols-2">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-brand-deep">
            <MapPin className="h-5 w-5 text-brand-action" />
            {isEn ? "Central location in Chepén" : "Ubicación céntrica en Chepén"}
          </h2>
          <p className="mt-1 text-sm text-text-primary">
            {info.address} — {info.reference}.
          </p>
          <div className="mt-4 overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-xs">
            <iframe
              title={
                isEn
                  ? "Location map of Hostal La Bombonera in Chepén"
                  : "Mapa de ubicación del Hostal La Bombonera en Chepén"
              }
              src={GOOGLE_MAPS_EMBED_URL}
              className="h-64 w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-3">
            <a
              href={GOOGLE_MAPS_DIRECT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-brand-action px-4 py-2 text-sm font-semibold text-brand-action hover:bg-brand-action hover:text-white"
            >
              {isEn ? "Open in Google Maps" : "Abrir en Google Maps"}
            </a>
            <Link
              href="/ubicacion"
              className="inline-flex min-h-[44px] items-center px-2 text-sm font-medium text-brand-action hover:underline"
            >
              {isEn ? "Directions →" : "Indicaciones de llegada →"}
            </Link>
          </div>
        </div>

        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-brand-deep">
            <HelpCircle className="h-5 w-5 text-brand-action" />
            {isEn ? "Frequently Asked Questions" : "Preguntas frecuentes"}
          </h2>
          <div className="mt-4 space-y-3">
            {faq.slice(0, 4).map((item) => (
              <details
                key={item.question}
                className="rounded-xl border border-border-subtle bg-surface p-4"
              >
                <summary className="cursor-pointer text-sm font-semibold text-brand-deep">
                  {item.question}
                </summary>
                <p className="mt-2 text-sm text-text-primary">{item.answer}</p>
              </details>
            ))}
          </div>
          <div className="mt-4">
            <Link
              href="/preguntas-frecuentes"
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-action hover:underline"
            >
              {isEn ? "See all FAQs →" : "Ver todas las preguntas frecuentes →"}
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
