"use client";

import { useTranslations } from "next-intl";
import { MessageCircle } from "lucide-react";
import { trackGaEvent } from "@/lib/analytics";
import { buildPublicWhatsAppUrl } from "@/lib/public-constants";

export function WhatsAppFloat() {
  const t = useTranslations("whatsapp");
  const href = buildPublicWhatsAppUrl();

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("ariaLabel")}
      onClick={() => trackGaEvent("generate_lead", { source: "whatsapp_float" })}
      className="fixed bottom-5 right-5 z-50 hidden min-h-[48px] items-center gap-2 rounded-full bg-[#1A7F4B] px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-[#14653b] focus:outline-none focus:ring-2 focus:ring-brand-light lg:inline-flex"
    >
      <MessageCircle className="h-5 w-5" />
      <span>WhatsApp</span>
    </a>
  );
}
