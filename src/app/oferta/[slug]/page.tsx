import { Suspense } from "react";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Hotel, ShieldCheck } from "lucide-react";
import { BookingSearchBar } from "@/components/public/booking-search-bar";
import { ReferentialPhoto } from "@/components/public/referential-photo";
import { ReviewsCarousel } from "@/components/public/reviews-carousel";
import { getCurrentLocale, pickLocalizedField } from "@/lib/i18n-helpers";
import { getLandingBySlug, pickAbHeadline } from "@/lib/marketing";
import { getCampaignVariants, getPublicHostelData } from "@/lib/public-data";
import { computeReviewSummary, getApprovedReviews } from "@/lib/reviews";
import { formatMoney } from "@/lib/money";
import { AB_VARIANT_COOKIE_NAME, normalizeAbVariant } from "@/lib/utm";

export const metadata: Metadata = {
  title: "Oferta directa | Hostal La Bombonera",
  description: "Reserva directo sin comisiones en el centro de Chepén.",
  robots: { index: false, follow: false },
};

async function OfertaBody({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ utm_campaign?: string }>;
}) {
  const [{ slug }, sp, locale, cookieStore, hostelData, approvedReviews, variants] =
    await Promise.all([
      params,
      searchParams,
      getCurrentLocale(),
      cookies(),
      getPublicHostelData(),
      getApprovedReviews(),
      getCampaignVariants(),
    ]);

  const isEn = locale === "en";
  const landing = await getLandingBySlug(slug);
  const abVariant =
    normalizeAbVariant(cookieStore.get(AB_VARIANT_COOKIE_NAME)?.value) ?? "A";

  const campaignKey = (sp.utm_campaign ?? landing?.campaignSlug ?? slug)
    .trim()
    .toLowerCase();
  const variant = variants[campaignKey];

  const baseHeadline = landing
    ? pickLocalizedField(landing.h1, landing.h1En, locale).text
    : variant?.title ||
      (isEn
        ? "Book directly at Hostal La Bombonera — Chepén"
        : "Reserva directo en Hostal La Bombonera — Chepén");

  const headline = landing
    ? pickAbHeadline(
        abVariant,
        baseHeadline,
        landing.abHeadlineA,
        landing.abHeadlineB
      )
    : baseHeadline;

  const message = landing
    ? pickLocalizedField(landing.intro, landing.introEn, locale).text
    : variant?.subtitle ||
      (isEn
        ? `Rooms from ${formatMoney(hostelData.minPrice)}/night with free garage, 24h reception, and Wi-Fi.`
        : `Habitaciones desde ${formatMoney(hostelData.minPrice)}/noche con cochera gratis, recepción 24 h y Wi-Fi.`);

  const image = landing?.image || variant?.image || "/fotos/hero-hostal.jpg";
  const reviewSummary = computeReviewSummary(approvedReviews);

  return (
    <div className="min-h-screen bg-background text-text-primary">
      {/* Cabecera minimalista SIN menú (SEM landing enfocada en conversión) */}
      <header className="border-b border-border-subtle bg-white px-4 py-3 dark:bg-[#0B1B2B]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-brand-deep">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-action text-white">
              <Hotel className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-sm font-bold leading-tight">
                Hostal La Bombonera
              </span>
              <span className="block text-[11px] text-text-secondary">
                {hostelData.info.address} · Chepén
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-[11px] font-semibold text-brand-deep">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-action" />
            {isEn ? "Direct rate" : "Tarifa directa"}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:py-12">
        <div className="grid gap-8 rounded-2xl border border-border-subtle bg-white p-6 shadow-sm lg:grid-cols-12 lg:items-center lg:p-8">
          <div className="space-y-4 lg:col-span-7">
            <h1 className="text-3xl font-bold leading-tight text-brand-deep sm:text-4xl">
              {headline}
            </h1>
            <p className="text-base leading-relaxed text-text-primary">
              {message}
            </p>
            <ul className="space-y-1.5 text-sm text-text-primary">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-action" />
                {isEn ? "Free private indoor garage" : "Cochera privada gratuita"}
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-action" />
                {isEn
                  ? "24h reception · Hot water · Wi-Fi & Netflix"
                  : "Recepción 24 h · Agua caliente · Wi-Fi y Netflix"}
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-action" />
                {isEn
                  ? "No intermediary commissions"
                  : "Sin comisiones ni intermediarios"}
              </li>
            </ul>

            {/* Un solo botón de acción principal */}
            <div className="pt-2">
              <Link
                href={`/reservar${campaignKey ? `?utm_campaign=${encodeURIComponent(campaignKey)}` : ""}`}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-brand-action px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-brand-action-hover"
              >
                {isEn ? "Book my room now" : "Reservar mi habitación ahora"}
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border-subtle lg:col-span-5">
            <ReferentialPhoto
              src={image}
              alt={headline}
              className="h-60 w-full sm:h-72"
            />
          </div>
        </div>

        <BookingSearchBar />

        <ReviewsCarousel
          reviews={approvedReviews}
          average={reviewSummary?.average ?? null}
        />
      </main>
    </div>
  );
}

export default function OfertaSlugPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ utm_campaign?: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <OfertaBody params={params} searchParams={searchParams} />
    </Suspense>
  );
}
