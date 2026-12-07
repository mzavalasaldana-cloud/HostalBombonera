import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Car,
  Clock,
  Droplets,
  FileText,
  ShieldCheck,
  Tv,
  Wifi,
} from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { ReferentialPhoto } from "@/components/public/referential-photo";
import { BarStoreServiceCard } from "@/components/public/bar-store-service-card";
import { getCurrentLocale } from "@/lib/i18n-helpers";
import { getPublicStoreData } from "@/lib/store";

export const metadata: Metadata = {
  title: "Servicios del hostal | Hostal La Bombonera",
  description:
    "Cochera gratis, recepción 24 h, Wi-Fi en los 3 pisos, TV con Netflix, Disney Plus y YouTube, agua caliente y boleta o factura electrónica.",
};

const SERVICES = [
  {
    icon: Clock,
    title: "Recepción 24 horas",
    desc: "Atención continua para llegadas diurnas o nocturnas en el centro de Chepén.",
  },
  {
    icon: Car,
    title: "Cochera gratis",
    desc: "Estacionamiento gratuito dentro del hostal para huéspedes (sujeto a orden de llegada).",
  },
  {
    icon: Wifi,
    title: "Wi-Fi en todos los pisos",
    desc: "Conexión inalámbrica estable en los 3 pisos para trabajo remoto o entretenimiento.",
  },
  {
    icon: Tv,
    title: "TV con streaming",
    desc: "Pantallas con Netflix, Disney Plus y YouTube listos en cada habitación.",
  },
  {
    icon: Droplets,
    title: "Agua caliente",
    desc: "Duchas con agua caliente disponible las 24 horas.",
  },
  {
    icon: ShieldCheck,
    title: "Cámaras de seguridad",
    desc: "Vigilancia permanente en áreas comunes, ingresos y cochera.",
  },
  {
    icon: FileText,
    title: "Boleta y factura electrónica",
    desc: "Emitimos comprobantes electrónicos SUNAT para viajeros personales o corporativos.",
  },
];

const SERVICES_EN = [
  {
    icon: Clock,
    title: "24-hour reception",
    desc: "Continuous assistance for day or night arrivals in downtown Chepén.",
  },
  {
    icon: Car,
    title: "Free indoor garage",
    desc: "Complimentary parking inside the property for guests (subject to arrival order).",
  },
  {
    icon: Wifi,
    title: "Wi-Fi on all floors",
    desc: "Stable wireless internet across all 3 floors for remote work or entertainment.",
  },
  {
    icon: Tv,
    title: "Streaming TV",
    desc: "Screens with Netflix, Disney+, and YouTube ready in every room.",
  },
  {
    icon: Droplets,
    title: "Hot water",
    desc: "Showers with hot water available 24 hours a day.",
  },
  {
    icon: ShieldCheck,
    title: "Security cameras",
    desc: "Continuous surveillance in common areas, entrances, and garage.",
  },
  {
    icon: FileText,
    title: "Receipts & invoices (simulated)",
    desc: "We issue simulated academic receipts and invoices with SUNAT RUC validation.",
  },
];

async function ServiciosContent() {
  const [locale, storeData] = await Promise.all([
    getCurrentLocale(),
    getPublicStoreData(),
  ]);
  const isEn = locale === "en";
  const items = isEn ? SERVICES_EN : SERVICES;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold text-brand-deep">
        {isEn ? "Included Services" : "Servicios incluidos"}
      </h1>
      <p className="mt-2 text-sm text-text-primary">
        {isEn
          ? "Everything you need to rest or work in Chepén with no hidden fees."
          : "Todo lo necesario para descansar o trabajar en Chepén sin cargos adicionales."}
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <ReferentialPhoto
          src="/fotos/cochera.jpg"
          alt={
            isEn
              ? "Free indoor garage for guests at Hostal La Bombonera"
              : "Cochera interna gratuita para huéspedes dentro del hostal"
          }
          caption={isEn ? "Free garage" : "Cochera gratis"}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="h-52 w-full rounded-2xl border border-border-subtle"
        />
        <ReferentialPhoto
          src="/fotos/recepcion.jpg"
          alt={
            isEn
              ? "24-hour reception at Hostal La Bombonera"
              : "Recepción del Hostal La Bombonera con atención las 24 horas"
          }
          caption={isEn ? "24h Reception" : "Recepción 24 h"}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="h-52 w-full rounded-2xl border border-border-subtle"
        />
        <ReferentialPhoto
          src="/fotos/bano-1.jpg"
          alt={
            isEn
              ? "Private bathroom with hot water shower"
              : "Baño privado con ducha y agua caliente"
          }
          caption={isEn ? "Hot water" : "Agua caliente"}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="h-52 w-full rounded-2xl border border-border-subtle"
        />
        <ReferentialPhoto
          src="/fotos/tv-streaming.jpg"
          alt={
            isEn
              ? "TV with streaming platforms in every room"
              : "Televisor con acceso a plataformas de streaming en habitación"
          }
          caption={isEn ? "Streaming TV" : "TV con streaming"}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="h-52 w-full rounded-2xl border border-border-subtle"
        />
        <ReferentialPhoto
          src="/fotos/pasillo.jpg"
          alt={
            isEn
              ? "Lit interior hallway with security cameras"
              : "Pasillo interior iluminado con cámaras de seguridad"
          }
          caption={isEn ? "Security / cameras" : "Seguridad / cámaras"}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="h-52 w-full rounded-2xl border border-border-subtle"
        />
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((svc) => {
          const Icon = svc.icon;
          return (
            <article
              key={svc.title}
              className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-action text-white">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-brand-deep">
                {svc.title}
              </h2>
              <p className="mt-1.5 text-sm text-text-primary">{svc.desc}</p>
            </article>
          );
        })}
      </div>

      <div className="mt-6">
        <BarStoreServiceCard
          schedule={storeData.schedule}
          scheduleConfigured={storeData.scheduleConfigured}
        />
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
      <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-10" />}>
        <ServiciosContent />
      </Suspense>
    </PublicShell>
  );
}
