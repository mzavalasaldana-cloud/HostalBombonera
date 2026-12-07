"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { CalendarCheck, MessageCircle } from "lucide-react";
import { trackGaEvent } from "@/lib/analytics";
import { buildPublicWhatsAppUrl } from "@/lib/public-constants";

export function MobileStickyBar() {
  const t = useTranslations("mobileBar");
  const pathname = usePathname();
  const waUrl = buildPublicWhatsAppUrl();

  if (pathname === "/reservar" || pathname.startsWith("/es/reservar") || pathname.startsWith("/en/reservar")) {
    return null;
  }

  return (
    <div
      aria-label={t("ariaLabel")}
      className="fixed bottom-0 left-0 right-0 z-30 flex items-center gap-2 border-t border-border-subtle bg-white/95 px-3 py-2 shadow-lg backdrop-blur-xs dark:bg-[#0B1B2B]/95 lg:hidden"
    >
      <Link
        href="/reservar"
        className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
      >
        <CalendarCheck className="h-4 w-4" />
        {t("book")}
      </Link>
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackGaEvent("click_whatsapp", { source: "mobile_bar" })}
        className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#1A7F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14653b]"
      >
        <MessageCircle className="h-4 w-4" />
        {t("whatsapp")}
      </a>
    </div>
  );
}
