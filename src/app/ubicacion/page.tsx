import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Phone, Clock } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import {
  buildPublicWhatsAppUrl,
  GOOGLE_MAPS_DIRECT_URL,
  GOOGLE_MAPS_EMBED_URL,
} from "@/lib/public-constants";
import { getPublicHostelData } from "@/lib/public-data";
import { getCurrentLocale } from "@/lib/i18n-helpers";

export const metadata: Metadata = {
  title: "Ubicación en Chepén | Hostal La Bombonera",
  description:
    "Estamos en Calle Arequipa 712, Chepén, a unas cuadras de la Plaza de Armas. Mapa e indicaciones para llegar.",
};

async function UbicacionContent() {
  const [{ info }, locale] = await Promise.all([
    getPublicHostelData(),
    getCurrentLocale(),
  ]);
  const isEn = locale === "en";

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-bold text-brand-deep">
        {isEn ? "Location & Directions" : "Ubicación y cómo llegar"}
      </h1>
      <p className="mt-2 text-sm text-text-primary">
        {info.address} — {info.reference}.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 rounded-2xl border border-border-subtle bg-white p-6">
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-action" />
            <div>
              <h2 className="text-sm font-bold text-brand-deep">
                {isEn ? "Address" : "Dirección"}
              </h2>
              <p className="mt-1 text-sm text-text-primary">{info.address}</p>
              <p className="text-xs text-text-secondary">{info.reference}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Phone className="mt-0.5 h-5 w-5 shrink-0 text-brand-action" />
            <div>
              <h2 className="text-sm font-bold text-brand-deep">
                {isEn ? "Phone & WhatsApp" : "Teléfono y WhatsApp"}
              </h2>
              <p className="mt-1 text-sm text-text-primary">
                {info.phoneDisplay}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-action" />
            <div>
              <h2 className="text-sm font-bold text-brand-deep">
                {isEn ? "Hours" : "Horarios"}
              </h2>
              {info.checkInTime && info.checkOutTime ? (
                <p className="mt-1 text-sm text-text-primary">
                  {isEn
                    ? `Check-in: ${info.checkInTime} · Check-out: ${info.checkOutTime}`
                    : `Ingreso: ${info.checkInTime} · Salida: ${info.checkOutTime}`}
                </p>
              ) : null}
              <p className="text-xs text-text-secondary">
                {isEn ? "24-hour reception" : "Recepción 24 horas"}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <a
              href={GOOGLE_MAPS_DIRECT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
            >
              {isEn ? "Directions on Google Maps" : "Cómo llegar en Google Maps"}
            </a>
            <a
              href={buildPublicWhatsAppUrl(
                isEn
                  ? `Hello, I need directions to ${info.name}.`
                  : `Hola, necesito indicaciones para llegar a ${info.name}.`,
                info.whatsappNumber
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#1A7F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14653b]"
            >
              {isEn ? "Ask location via WhatsApp" : "Pedir ubicación por WhatsApp"}
            </a>
            <Link
              href="/reservar"
              className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-brand-action px-4 py-2 text-sm font-semibold text-brand-action hover:bg-surface"
            >
              {isEn ? "Book a room" : "Reservar habitación"}
            </Link>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border-subtle bg-white lg:col-span-2">
          <iframe
            title={
              isEn
                ? "Hostal La Bombonera location map in Chepén"
                : "Ubicación Hostal La Bombonera Calle Arequipa 712 Chepén"
            }
            src={GOOGLE_MAPS_EMBED_URL}
            className="h-96 w-full border-0 lg:h-full lg:min-h-[400px]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </div>
  );
}

export default function UbicacionPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="mx-auto max-w-5xl px-4 py-10" />}>
        <UbicacionContent />
      </Suspense>
    </PublicShell>
  );
}
