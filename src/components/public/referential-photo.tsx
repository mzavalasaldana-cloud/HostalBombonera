"use client";

/* eslint-disable @next/next/no-img-element */
import { useTranslations } from "next-intl";

export function ReferentialPhoto({
  src,
  alt,
  caption,
  isStockPhoto = false,
  className = "h-56 w-full",
}: {
  src: string;
  alt: string;
  caption?: string;
  isStockPhoto?: boolean;
  className?: string;
}) {
  const t = useTranslations("common");

  return (
    <div className={`relative overflow-hidden bg-brand-deep ${className}`}>
      <img
        src={src}
        alt={alt}
        className="h-full w-full object-cover"
        loading="lazy"
      />
      {caption ? (
        <span className="absolute bottom-2 left-2 rounded bg-brand-deep/90 px-2 py-0.5 text-[11px] font-medium text-white">
          {caption}
        </span>
      ) : null}
      {isStockPhoto ? (
        <span className="absolute bottom-2 right-2 rounded bg-brand-deep/90 px-2 py-0.5 text-[11px] font-medium text-white">
          {t("referentialImage")}
        </span>
      ) : null}
    </div>
  );
}
