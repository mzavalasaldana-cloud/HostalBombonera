"use client";

import { Cookie, Sparkles, Wine } from "lucide-react";
import { ReferentialPhoto } from "@/components/public/referential-photo";

function isRoomOrHostelPlaceholder(photo: string): boolean {
  const trimmed = photo.trim();
  if (!trimmed) return true;
  return trimmed.startsWith("/fotos/");
}

export function ProductVisual({
  photo,
  alt,
  categorySlug,
  className = "h-40 w-full",
}: {
  photo: string;
  alt: string;
  categorySlug: string;
  className?: string;
}) {
  if (!isRoomOrHostelPlaceholder(photo)) {
    return <ReferentialPhoto src={photo} alt={alt} className={className} />;
  }

  const theme =
    categorySlug === "bar"
      ? {
          bg: "bg-sky-100 dark:bg-[#13324F]",
          iconBg: "bg-brand-action text-white",
          Icon: Wine,
        }
      : categorySlug === "snacks-y-comida"
        ? {
            bg: "bg-amber-50 dark:bg-[#2A2614]",
            iconBg: "bg-amber-600 text-white dark:bg-amber-500 dark:text-[#0B1B2B]",
            Icon: Cookie,
          }
        : {
            bg: "bg-emerald-50 dark:bg-[#112E28]",
            iconBg: "bg-emerald-700 text-white dark:bg-emerald-400 dark:text-[#0B1B2B]",
            Icon: Sparkles,
          };

  const IconComponent = theme.Icon;

  return (
    <div
      className={`flex items-center justify-center ${theme.bg} ${className}`}
      aria-label={alt}
    >
      <span
        className={`flex h-16 w-16 items-center justify-center rounded-2xl shadow-xs ${theme.iconBg}`}
      >
        <IconComponent className="h-8 w-8" />
      </span>
    </div>
  );
}
