import type { Metadata } from "next";
import Link from "next/link";
import {
  Car,
  Clock,
  Tv,
  Wifi,
  Droplets,
  ShieldCheck,
  MapPin,
  ArrowRight,
  HelpCircle,
} from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { ReferentialPhoto } from "@/components/public/referential-photo";
import { BookingSearchBar } from "@/components/public/booking-search-bar";
import { LodgingJsonLd } from "@/components/public/lodging-json-ld";
import {
  GOOGLE_MAPS_DIRECT_URL,
  GOOGLE_MAPS_EMBED_URL,
} from "@/lib/public-constants";
import { getPublicHostelData } from "@/lib/public-data";
import { formatMoney } from "@/lib/money";

export async function generateMetadata(): Promise<Metadata> {
  const { minPrice } = await getPublicHostelData();
  return {
    title: "Hostal La Bombonera | Hospedaje en el centro de Chepén",
    description: `Tu descanso, en el centro de Chepén. Habitaciones desde ${formatMoney(minPrice)} con cochera gratis, recepción 24 h, Wi-Fi y TV con Netflix.`,
    openGraph: {
      title: "Hostal La Bombonera — Chepén",
      description:
        "Habitaciones matrimoniales y dobles en Calle Arequipa 712, Chepén. Cochera gratis y recepción 24 horas.",
      type: "website",
      locale: "es_PE",
    },
  };
}

export default async function HomePage() {
  const { info, roomTypes, faq, minPrice } = await getPublicHostelData();

  return (
    <PublicShell>
      <LodgingJsonLd />

      {/* Hero + Buscador de fechas */}
      <section className="relative border-b border-[#E6D9C7] bg-[#6B1E2E] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-2 lg:py-14">
          <div className="space-y-4">
            <span className="inline-block rounded-full bg-[#C9A227] px-3 py-1 text-xs font-bold text-[#2A1B1E]">
              {info.address} · Centro de Chepén
            </span>
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
              {info.name}
            </h1>
            <p className="text-lg text-[#FBF6EE]">
              “{info.slogan}”
            </p>
            <p className="text-sm leading-relaxed text-[#FBF6EE]/90">
              Habitaciones matrimoniales desde {formatMoney(minPrice)} la noche
              y habitaciones dobles familiares, con cochera gratis, recepción 24
              h, Wi-Fi y streaming en tu habitación. Check-in {info.checkInTime}{" "}
              · Check-out {info.checkOutTime}.
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border-2 border-[#C9A227]/60 shadow-xl">
            <ReferentialPhoto
              src="/fotos/hero-hostal.jpg"
              alt="Fachada y recepción referencial del Hostal La Bombonera en Chepén"
              className="h-56 w-full sm:h-72"
            />
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 pb-8">
          <BookingSearchBar />
        </div>
      </section>

      {/* 3 beneficios principales (SPEC §7) */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold text-[#6B1E2E]">
          Comodidad y seguridad en cada estancia
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          <article className="rounded-2xl border border-[#E6D9C7] bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6B1E2E] text-[#C9A227]">
              <Car className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#6B1E2E]">
              Cochera gratis
            </h3>
            <p className="mt-1.5 text-sm text-[#4B363A]">
              Estacionamiento gratuito para huéspedes dentro del hostal, sin
              costos ocultos.
            </p>
          </article>

          <article className="rounded-2xl border border-[#E6D9C7] bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6B1E2E] text-[#C9A227]">
              <Clock className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#6B1E2E]">
              Recepción 24 h
            </h3>
            <p className="mt-1.5 text-sm text-[#4B363A]">
              Atención continua día y noche, cámaras de seguridad y emisión de
              boleta o factura electrónica.
            </p>
          </article>

          <article className="rounded-2xl border border-[#E6D9C7] bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6B1E2E] text-[#C9A227]">
              <Tv className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#6B1E2E]">
              Wi-Fi y Netflix
            </h3>
            <p className="mt-1.5 text-sm text-[#4B363A]">
              Wi-Fi en todos los pisos, agua caliente y TV con Netflix, Disney
              Plus y YouTube.
            </p>
          </article>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-[#5A4448]">
          <span className="inline-flex items-center gap-1.5">
            <Wifi className="h-4 w-4 text-[#6B1E2E]" /> Wi-Fi en 3 pisos
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Droplets className="h-4 w-4 text-[#6B1E2E]" /> Agua caliente 24 h
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#6B1E2E]" /> Cámaras de
            seguridad
          </span>
        </div>
      </section>

      {/* Tarjetas de habitaciones */}
      <section className="border-y border-[#E6D9C7] bg-white py-12">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-[#6B1E2E]">
                Nuestras habitaciones
              </h2>
              <p className="mt-1 text-sm text-[#5A4448]">
                12 habitaciones distribuidas en 3 pisos con tarifa transparente.
              </p>
            </div>
            <Link
              href="/habitaciones"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#6B1E2E] hover:underline"
            >
              Ver todas <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {roomTypes.map((rt) => (
              <article
                key={rt.code}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#E6D9C7] bg-[#FBF6EE] shadow-xs"
              >
                <ReferentialPhoto
                  src={rt.photos[0]}
                  alt={`${rt.name} del Hostal La Bombonera`}
                  className="h-56 w-full"
                />
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-xl font-bold text-[#6B1E2E]">
                        {rt.name}
                      </h3>
                      <p className="text-sm font-bold text-[#6B1E2E]">
                        Desde {formatMoney(rt.basePrice)}{" "}
                        <span className="font-normal text-[#5A4448]">
                          / noche
                        </span>
                      </p>
                    </div>
                    <p className="mt-2 text-sm text-[#4B363A]">
                      {rt.description}
                    </p>
                    <p className="mt-2 text-xs font-medium text-[#5A4448]">
                      Capacidad máxima: {rt.capacity} persona(s)
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      href={`/habitaciones/${rt.slug}`}
                      className="inline-flex min-h-[44px] items-center rounded-lg border border-[#6B1E2E] px-4 py-2 text-sm font-semibold text-[#6B1E2E] hover:bg-[#6B1E2E] hover:text-white"
                    >
                      Ver detalles
                    </Link>
                    <Link
                      href="/reservar"
                      className="inline-flex min-h-[44px] items-center rounded-lg bg-[#6B1E2E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#571724]"
                    >
                      Reservar ahora
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Mapa y Preguntas frecuentes */}
      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-12 lg:grid-cols-2">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-[#6B1E2E]">
            <MapPin className="h-5 w-5" />
            Ubicación céntrica en Chepén
          </h2>
          <p className="mt-1 text-sm text-[#4B363A]">
            {info.address} — {info.reference}.
          </p>
          <div className="mt-4 overflow-hidden rounded-2xl border border-[#E6D9C7] bg-white shadow-xs">
            <iframe
              title="Mapa de ubicación del Hostal La Bombonera en Chepén"
              src={GOOGLE_MAPS_EMBED_URL}
              className="h-64 w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-3">
            <a
              href={GOOGLE_MAPS_DIRECT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[#6B1E2E] px-4 py-2 text-sm font-semibold text-[#6B1E2E] hover:bg-[#6B1E2E] hover:text-white"
            >
              Abrir en Google Maps
            </a>
            <Link
              href="/ubicacion"
              className="inline-flex min-h-[44px] items-center px-2 text-sm font-medium text-[#6B1E2E] hover:underline"
            >
              Indicaciones de llegada →
            </Link>
          </div>
        </div>

        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-[#6B1E2E]">
            <HelpCircle className="h-5 w-5" />
            Preguntas frecuentes
          </h2>
          <div className="mt-4 space-y-3">
            {faq.slice(0, 4).map((item) => (
              <details
                key={item.question}
                className="rounded-xl border border-[#E6D9C7] bg-white p-4"
              >
                <summary className="cursor-pointer text-sm font-semibold text-[#6B1E2E]">
                  {item.question}
                </summary>
                <p className="mt-2 text-sm text-[#4B363A]">{item.answer}</p>
              </details>
            ))}
          </div>
          <div className="mt-4">
            <Link
              href="/preguntas-frecuentes"
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#6B1E2E] hover:underline"
            >
              Ver todas las preguntas frecuentes →
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
