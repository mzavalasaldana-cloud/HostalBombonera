"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, MessageSquareQuote, Star } from "lucide-react";
import type { PublicReview } from "@/lib/reviews";

export function ReviewsCarousel({
  reviews,
  average,
}: {
  reviews: readonly PublicReview[];
  average: number | null;
}) {
  const t = useTranslations("reviews");
  const isEn = useLocale() === "en";
  const [index, setIndex] = useState(0);

  if (reviews.length === 0) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="rounded-2xl border border-border-subtle bg-surface p-6 text-center">
          <h2 className="text-xl font-bold text-brand-deep">
            {t("emptyTitle")}
          </h2>
          <p className="mt-2 text-sm text-text-secondary">
            {t("emptyBody")}{" "}
            <Link
              href="/resenas"
              className="font-semibold text-brand-action underline"
            >
              {t("emptyCta")}
            </Link>
            .
          </p>
        </div>
      </section>
    );
  }

  const current = reviews[index % reviews.length];

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-bold text-brand-deep">
              <MessageSquareQuote className="h-6 w-6 text-brand-action" />
              {t("carouselTitle")}
            </h2>
            {average !== null ? (
              <p className="mt-1 flex items-center gap-2 text-sm text-text-secondary">
                <span className="font-bold text-brand-deep">
                  {average.toFixed(1)} / 5
                </span>
                <span>{t("approvedCount", { count: reviews.length })}</span>
              </p>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            {reviews.length > 1 ? (
              <>
                <button
                  type="button"
                  aria-label={t("prevAria")}
                  onClick={() =>
                    setIndex((i) => (i - 1 + reviews.length) % reviews.length)
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-white text-brand-deep hover:bg-surface"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={t("nextAria")}
                  onClick={() => setIndex((i) => (i + 1) % reviews.length)}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-white text-brand-deep hover:bg-surface"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            ) : null}
            <Link
              href="/resenas"
              className="inline-flex min-h-[40px] items-center rounded-lg border border-brand-action bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-action hover:bg-brand-action hover:text-white"
            >
              {t("viewAll")}
            </Link>
          </div>
        </div>

        <article className="mt-5 rounded-xl border border-border-subtle bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-brand-deep">
              {current.name}
            </h3>
            <div className="flex items-center gap-0.5 text-brand-action">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 ${
                    i <= current.rating ? "fill-brand-action" : "opacity-30"
                  }`}
                />
              ))}
            </div>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-text-primary">
            {current.comment}
          </p>
          {current.ownerReply ? (
            <div className="mt-3 rounded-lg border border-brand-light/60 bg-surface p-3 text-xs text-brand-deep">
              <strong>{isEn ? "Hostal reply:" : "Respuesta del Hostal:"}</strong>{" "}
              {current.ownerReply}
            </div>
          ) : null}
        </article>
      </div>
    </section>
  );
}
