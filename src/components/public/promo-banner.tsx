import Link from "next/link";
import { Megaphone, ArrowRight } from "lucide-react";
import type { PublicPromotion } from "@/lib/promotions";

export function PromoBanner({
  promotions,
}: {
  promotions: readonly PublicPromotion[];
}) {
  if (promotions.length === 0) return null;
  const promo = promotions[0];

  return (
    <section
      aria-label="Promoción vigente"
      className="border-b border-brand-light/60 bg-surface"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 sm:items-center">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-deep">
            <Megaphone className="h-4 w-4" />
          </span>
          <div className="text-xs sm:text-sm">
            <strong className="text-brand-deep">{promo.title}:</strong>{" "}
            <span className="text-text-primary">{promo.text}</span>
          </div>
        </div>
        <Link
          href={promo.link || "/reservar"}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg bg-brand-action px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-action-hover"
        >
          Ver promoción
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
