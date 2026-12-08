import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  ArrowRight,
  Car,
  Clock,
  Droplets,
  FileText,
  ShieldCheck,
  Store,
  Tv,
  Wifi,
} from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { getCurrentLocale } from "@/lib/i18n-helpers";
import { getPublicStoreData } from "@/lib/store";

export const metadata: Metadata = {
  title: "Servicios del hostal | Hostal La Bombonera",
  description:
    "Cochera gratis, recepción 24 h, Wi-Fi en los 3 pisos, TV con Netflix, Disney Plus y YouTube, agua caliente, boleta o factura electrónica y bar y tienda.",
};

const SERVICES = [
  {
    icon: Clock,
    title: "Recepción 24 horas",
    desc: "Atención continua para llegadas diurnas o nocturnas en el centro de Chepén.",
    photo: "/fotos/recepcion.jpg",
    alt: "Recepción del Hostal La Bombonera con atención las 24 horas",
  },
  {
    icon: Car,
    title: "Cochera gratis",
    desc: "Estacionamiento gratuito dentro del hostal para huéspedes (sujeto a orden de llegada).",
    photo: "/fotos/cochera.jpg",
    alt: "Cochera interna gratuita para huéspedes dentro del hostal",
  },
  {
    icon: Wifi,
    title: "Wi-Fi en todos los pisos",
    desc: "Conexión inalámbrica estable en los 3 pisos para trabajo remoto o entretenimiento.",
    photo: "/fotos/wifi.jpg",
    alt: "Router Wi-Fi inalámbrico sobre mesa para conexión en todo el hostal",
  },
  {
    icon: Tv,
    title: "TV con streaming",
    desc: "Pantallas con Netflix, Disney Plus y YouTube listos en cada habitación.",
    photo: "/fotos/tv-streaming.jpg",
    alt: "Televisor con acceso a plataformas de streaming en habitación",
  },
  {
    icon: Droplets,
    title: "Agua caliente",
    desc: "Duchas con agua caliente disponible las 24 horas.",
    photo: "/fotos/bano-1.jpg",
    alt: "Baño privado con ducha y agua caliente",
  },
  {
    icon: ShieldCheck,
    title: "Cámaras de seguridad",
    desc: "Vigilancia permanente en áreas comunes, ingresos y cochera.",
    photo: "/fotos/camaras.jpg",
    alt: "Cámara de videovigilancia en área común",
  },
  {
    icon: FileText,
    title: "Boleta y factura electrónica",
    desc: "Emitimos comprobantes electrónicos SUNAT para viajeros personales o corporativos.",
    photo: "/fotos/boleta-pos.jpg",
    alt: "Terminal POS y emisión de comprobante de pago",
  },
];

const SERVICES_EN = [
  {
    icon: Clock,
    title: "24-hour reception",
    desc: "Continuous assistance for day or night arrivals in downtown Chepén.",
    photo: "/fotos/recepcion.jpg",
    alt: "24-hour reception at Hostal La Bombonera",
  },
  {
    icon: Car,
    title: "Free indoor garage",
    desc: "Complimentary parking inside the property for guests (subject to arrival order).",
    photo: "/fotos/cochera.jpg",
    alt: "Free indoor garage for guests at Hostal La Bombonera",
  },
  {
    icon: Wifi,
    title: "Wi-Fi on all floors",
    desc: "Stable wireless internet across all 3 floors for remote work or entertainment.",
    photo: "/fotos/wifi.jpg",
    alt: "Wireless Wi-Fi router on a table for hotel-wide coverage",
  },
  {
    icon: Tv,
    title: "Streaming TV",
    desc: "Screens with Netflix, Disney+, and YouTube ready in every room.",
    photo: "/fotos/tv-streaming.jpg",
    alt: "TV with streaming platforms in every room",
  },
  {
    icon: Droplets,
    title: "Hot water",
    desc: "Showers with hot water available 24 hours a day.",
    photo: "/fotos/bano-1.jpg",
    alt: "Private bathroom with hot water shower",
  },
  {
    icon: ShieldCheck,
    title: "Security cameras",
    desc: "Continuous surveillance in common areas, entrances, and garage.",
    photo: "/fotos/camaras.jpg",
    alt: "Security camera monitoring common areas",
  },
  {
    icon: FileText,
    title: "Electronic receipts & invoices",
    desc: "We issue SUNAT electronic receipts and invoices for personal or corporate travelers.",
    photo: "/fotos/boleta-pos.jpg",
    alt: "POS terminal and electronic receipt issuance",
  },
];

async function ServiciosContent() {
  const [locale, storeData, tBar] = await Promise.all([
    getCurrentLocale(),
    getPublicStoreData(),
    getTranslations("servicesBar"),
  ]);
  const isEn = locale === "en";
  const items = isEn ? SERVICES_EN : SERVICES;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold text-brand-deep">
        {isEn ? "Included Services" : "Servicios incluidos"}
      </h1>
      <p className="mt-2 text-sm text-text-primary">
        {isEn
          ? "Everything you need to rest or work in Chepén with no hidden fees."
          : "Todo lo necesario para descansar o trabajar en Chepén sin cargos adicionales."}
      </p>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((svc) => {
          const Icon = svc.icon;
          return (
            <article
              key={svc.title}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-xs transition-colors duration-300 hover:border-brand-action motion-reduce:transition-none"
            >
              <div className="relative h-[176px] w-full shrink-0 overflow-hidden rounded-t-2xl bg-brand-deep">
                <Image
                  src={svc.photo}
                  alt={svc.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                  loading="lazy"
                  className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-white to-transparent dark:from-[#132A40]"
                />
              </div>

              <div className="flex flex-1 flex-col p-5 pt-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-action text-white">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h2 className="text-base font-bold leading-snug text-brand-deep">
                    {svc.title}
                  </h2>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-text-primary">
                  {svc.desc}
                </p>
              </div>
            </article>
          );
        })}

        {/* Tarjeta 8: Bar y tienda */}
        <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-xs transition-colors duration-300 hover:border-brand-action motion-reduce:transition-none">
          <div className="relative h-[176px] w-full shrink-0 overflow-hidden rounded-t-2xl bg-brand-deep">
            <Image
              src="/fotos/bar-tienda.jpg"
              alt={
                isEn
                  ? "Chilled drinks and snacks available at the hostel store"
                  : "Bebidas frías y snacks disponibles en mostrador"
              }
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
              loading="lazy"
              className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-white to-transparent dark:from-[#132A40]"
            />
          </div>

          <div className="flex flex-1 flex-col p-5 pt-3">
            <div className="flex flex-col gap-2 min-[400px]:flex-row min-[400px]:items-center min-[400px]:justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-action text-white">
                  <Store className="h-4 w-4" />
                </span>
                <h2 className="text-base font-bold leading-snug text-brand-deep">
                  {tBar("title")}
                </h2>
              </div>
              <Link
                href="/bar-y-tienda"
                className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1 self-start rounded-lg bg-brand-action px-3 py-1.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-brand-action-hover min-[400px]:self-auto"
              >
                {tBar("cta")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-text-primary">
              {tBar("description")}
            </p>
            <p className="mt-1.5 text-xs text-text-secondary">
              {tBar("roomChargeNote")}
            </p>
            {storeData.scheduleConfigured && storeData.schedule.enabled ? (
              <p className="mt-1 text-xs font-semibold text-brand-action">
                {tBar("scheduleLabel", {
                  open: storeData.schedule.openTime,
                  close: storeData.schedule.closeTime,
                })}
              </p>
            ) : null}

            <p
              role="note"
              className="mt-auto pt-3 text-[11px] font-semibold leading-snug text-amber-950 dark:text-amber-200"
            >
              {tBar("legalNotice")}
            </p>
          </div>
        </article>
      </div>

      <div className="mt-10 text-center">
        <Link
          href="/reservar"
          className="inline-flex min-h-[48px] items-center rounded-lg bg-brand-action px-6 py-3 text-sm font-semibold text-white hover:bg-brand-action-hover"
        >
          {isEn ? "Check availability & book" : "Ver disponibilidad y reservar"}
        </Link>
      </div>
    </div>
  );
}

export default function ServiciosPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10" />}>
        <ServiciosContent />
      </Suspense>
    </PublicShell>
  );
}
