import { MessageCircle } from "lucide-react";
import { buildPublicWhatsAppUrl } from "@/lib/public-constants";

export function WhatsAppFloat() {
  const url = buildPublicWhatsAppUrl();

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir por WhatsApp al Hostal La Bombonera"
      className="fixed bottom-4 right-4 z-50 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#1A7F4B] px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-[#14653b] focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#1A7F4B]"
    >
      <MessageCircle className="h-5 w-5 shrink-0" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
