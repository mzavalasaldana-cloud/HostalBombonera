"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { MessageCircle } from "lucide-react";
import { trackGaEvent } from "@/lib/analytics";
import { buildPublicWhatsAppUrl } from "@/lib/public-constants";

export function WhatsAppFloat() {
  const t = useTranslations("whatsapp");
  const pathname = usePathname();
  const isBookingPage =
    pathname === "/reservar" ||
    pathname.startsWith("/es/reservar") ||
    pathname.startsWith("/en/reservar");
  const href = buildPublicWhatsAppUrl();

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("ariaLabel")}
      onClick={() => trackGaEvent("click_whatsapp", { source: "whatsapp_float" })}
      className={`fixed bottom-5 right-5 z-50 min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#1A7F4B] text-sm font-semibold text-white shadow-lg transition hover:bg-[#14653b] focus:outline-none focus:ring-2 focus:ring-brand-light ${
        isBookingPage
          ? "inline-flex h-11 w-11 p-0 lg:h-auto lg:w-auto lg:px-4 lg:py-2.5"
          : "hidden px-4 py-2.5 lg:inline-flex"
      }`}
    >
      <MessageCircle className="h-5 w-5" />
      <span className={isBookingPage ? "hidden lg:inline" : ""}>WhatsApp</span>
    </a>
  );
}
