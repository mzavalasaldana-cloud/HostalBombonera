import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Phone, Clock } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import {
  buildPublicWhatsAppUrl,
  GOOGLE_MAPS_DIRECT_URL,
  GOOGLE_MAPS_EMBED_URL,
  HOSTEL_INFO,
} from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Ubicación en Chepén | Hostal La Bombonera",
  description:
    "Estamos en Calle Arequipa 712, Chepén, a unas cuadras de la Plaza de Armas. Mapa e indicaciones para llegar.",
};

export default function UbicacionPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-3xl font-bold text-[#6B1E2E]">
          Ubicación y cómo llegar
        </h1>
        <p className="mt-2 text-sm text-[#4B363A]">
          {HOSTEL_INFO.address} — {HOSTEL_INFO.reference}.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 rounded-2xl border border-[#E6D9C7] bg-white p-6">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#6B1E2E]" />
              <div>
                <h2 className="text-sm font-bold text-[#6B1E2E]">Dirección</h2>
                <p className="mt-1 text-sm text-[#4B363A]">
                  {HOSTEL_INFO.address}
                </p>
                <p className="text-xs text-[#5A4448]">
                  {HOSTEL_INFO.reference}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#1A7F4B]" />
              <div>
                <h2 className="text-sm font-bold text-[#6B1E2E]">
                  Teléfono y WhatsApp
                </h2>
                <p className="mt-1 text-sm text-[#4B363A]">
                  {HOSTEL_INFO.phoneDisplay}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#6B1E2E]" />
              <div>
                <h2 className="text-sm font-bold text-[#6B1E2E]">Horarios</h2>
                <p className="mt-1 text-sm text-[#4B363A]">
                  Ingreso: {HOSTEL_INFO.checkInTime} · Salida:{" "}
                  {HOSTEL_INFO.checkOutTime}
                </p>
                <p className="text-xs text-[#5A4448]">Recepción 24 horas</p>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <a
                href={GOOGLE_MAPS_DIRECT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#6B1E2E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#571724]"
              >
                Cómo llegar en Google Maps
              </a>
              <a
                href={buildPublicWhatsAppUrl(
                  "Hola, necesito indicaciones para llegar al Hostal La Bombonera."
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#1A7F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14653b]"
              >
                Pedir ubicación por WhatsApp
              </a>
              <Link
                href="/reservar"
                className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[#6B1E2E] px-4 py-2 text-sm font-semibold text-[#6B1E2E] hover:bg-[#FBF6EE]"
              >
                Reservar habitación
              </Link>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E6D9C7] bg-white lg:col-span-2">
            <iframe
              title="Ubicación Hostal La Bombonera Calle Arequipa 712 Chepén"
              src={GOOGLE_MAPS_EMBED_URL}
              className="h-96 w-full border-0 lg:h-full lg:min-h-[400px]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
