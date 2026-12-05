import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { ArrowRight, ChevronRight, Home } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { ReferentialPhoto } from "@/components/public/referential-photo";
import { BookingSearchBar } from "@/components/public/booking-search-bar";
import { getCurrentLocale, pickLocalizedField } from "@/lib/i18n-helpers";
import { getLandingBySlug, pickAbHeadline } from "@/lib/marketing";
import { getPublicSiteUrl } from "@/lib/public-constants";
import { AB_VARIANT_COOKIE_NAME, normalizeAbVariant } from "@/lib/utm";

function renderLinks(text: string) {
  const parts = text.split(/(\[[^\]]+\]\(\/[a-z0-9\-/]+\))/gi);
  return parts.map((part, idx) => {
    const match = /^\[([^\]]+)\]\((\/[a-z0-9\-/]+)\)$/i.exec(part);
    if (match) {
      return (
        <Link
          key={idx}
          href={match[2]}
          className="font-semibold text-brand-action underline underline-offset-4 hover:text-brand-action-hover"
        >
          {match[1]}
        </Link>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

async function SeoLandingBody({ slug }: { slug: string }) {
  const [landing, locale, cookieStore] = await Promise.all([
    getLandingBySlug(slug),
    getCurrentLocale(),
    cookies(),
  ]);

  if (!landing || !landing.published) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="text-sm text-text-secondary">Página no disponible.</p>
      </div>
    );
  }

  const isEn = locale === "en";
  const abVariant =
    normalizeAbVariant(cookieStore.get(AB_VARIANT_COOKIE_NAME)?.value) ?? "A";

  const h1Pick = pickLocalizedField(landing.h1, landing.h1En, locale);
  const introPick = pickLocalizedField(landing.intro, landing.introEn, locale);
  const contentPick = pickLocalizedField(
    landing.content,
    landing.contentEn,
    locale
  );

  const displayedHeadline = isEn
    ? h1Pick.text
    : pickAbHeadline(
        abVariant,
        h1Pick.text,
        landing.abHeadlineA,
        landing.abHeadlineB
      );

  const base = getPublicSiteUrl();
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: isEn ? "Home" : "Inicio",
        item: base,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: displayedHeadline,
        item: `${base}/${landing.slug}`,
      },
    ],
  };

  const paragraphs = contentPick.text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <section className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex items-center gap-1.5 text-xs text-text-secondary"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1 hover:text-brand-action"
          >
            <Home className="h-3.5 w-3.5" />
            {isEn ? "Home" : "Inicio"}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-semibold text-brand-deep">
            {displayedHeadline}
          </span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-7">
            <h1 className="text-3xl font-bold leading-tight text-brand-deep sm:text-4xl">
              {displayedHeadline}
            </h1>
            <p className="text-base leading-relaxed text-text-primary">
              {introPick.text}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/reservar"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-action-hover"
              >
                {isEn ? "Check availability" : "Consultar disponibilidad"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/habitaciones"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-brand-action px-4 py-2.5 text-sm font-semibold text-brand-action hover:bg-surface"
              >
                {isEn ? "View rooms" : "Ver habitaciones"}
              </Link>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border-subtle shadow-sm lg:col-span-5">
            <ReferentialPhoto
              src={landing.image || "/fotos/hero-hostal.jpg"}
              alt={displayedHeadline}
              className="h-60 w-full sm:h-72"
            />
          </div>
        </div>

        <div className="mt-8">
          <BookingSearchBar />
        </div>

        <div className="mt-8 space-y-4 rounded-2xl border border-border-subtle bg-white p-6 text-sm leading-relaxed text-text-primary sm:p-8 sm:text-base">
          {paragraphs.map((p, idx) => (
            <p key={idx}>{renderLinks(p)}</p>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border-subtle bg-surface p-6">
          <div>
            <h2 className="text-base font-bold text-brand-deep">
              {isEn
                ? "Explore Chepén & our rates"
                : "Explora Chepén y nuestras tarifas"}
            </h2>
            <p className="mt-1 text-xs text-text-secondary">
              {isEn
                ? "Direct booking at Hostal La Bombonera with free garage and 24h reception."
                : "Reserva directa en Hostal La Bombonera con cochera gratis y recepción 24 h."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/habitaciones"
              className="inline-flex min-h-[42px] items-center rounded-lg border border-border-subtle bg-white px-4 py-2 text-xs font-semibold text-brand-deep hover:bg-surface"
            >
              {isEn ? "Rooms" : "Habitaciones"}
            </Link>
            <Link
              href="/blog"
              className="inline-flex min-h-[42px] items-center rounded-lg border border-border-subtle bg-white px-4 py-2 text-xs font-semibold text-brand-deep hover:bg-surface"
            >
              {isEn ? "Chepén Guide" : "Guía de Chepén"}
            </Link>
            <Link
              href="/reservar"
              className="inline-flex min-h-[42px] items-center rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white hover:bg-brand-action-hover"
            >
              {isEn ? "Book Now" : "Reservar"}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

export function SeoLandingView({ slug }: { slug: string }) {
  return (
    <PublicShell>
      <Suspense fallback={<div className="mx-auto max-w-5xl px-4 py-12" />}>
        <SeoLandingBody slug={slug} />
      </Suspense>
    </PublicShell>
  );
}
