import Link from "next/link";
import { Megaphone, ArrowRight } from "lucide-react";
import type { PublicPromotion } from "@/lib/promotions";
import { pickLocalizedField, type AppLocale } from "@/lib/i18n-helpers";

export function PromoBanner({
  promotions,
  locale = "es",
}: {
  promotions: readonly PublicPromotion[];
  locale?: AppLocale;
}) {
  if (promotions.length === 0) return null;
  const promo = promotions[0];
  const isEn = locale === "en";
  const titlePick = pickLocalizedField(promo.title, promo.titleEn, locale);
  const textPick = pickLocalizedField(promo.text, promo.textEn, locale);
  const spanishOnly = titlePick.spanishOnly || textPick.spanishOnly;

  return (
    <section
      aria-label={isEn ? "Active promotion" : "Promoción vigente"}
      className="border-b border-brand-light/60 bg-surface"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 sm:items-center">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-deep">
            <Megaphone className="h-4 w-4" />
          </span>
          <div className="text-xs sm:text-sm">
            <strong className="text-brand-deep">{titlePick.text}:</strong>{" "}
            <span className="text-text-primary">{textPick.text}</span>
            {spanishOnly ? (
              <span className="ml-2 inline-block rounded-full bg-brand-light/40 px-2 py-0.5 text-[10px] font-semibold text-brand-deep">
                Available in Spanish only
              </span>
            ) : null}
          </div>
        </div>
        <Link
          href={promo.link || "/reservar"}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg bg-brand-action px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-action-hover"
        >
          {isEn ? "View offer" : "Ver promoción"}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
