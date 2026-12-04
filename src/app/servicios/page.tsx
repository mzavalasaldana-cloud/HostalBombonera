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

export default function ServiciosPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-3xl font-bold text-brand-deep">
          Servicios incluidos
        </h1>
        <p className="mt-2 text-sm text-text-primary">
          Todo lo necesario para descansar o trabajar en Chepén sin cargos
          adicionales.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <ReferentialPhoto
            src="/fotos/cochera.jpg"
            alt="Cochera gratuita referencial del Hostal La Bombonera"
            className="h-52 w-full rounded-2xl border border-border-subtle"
          />
          <ReferentialPhoto
            src="/fotos/recepcion.jpg"
            alt="Fachada del Hostal La Bombonera"
            caption="Fachada del Hostal La Bombonera"
            className="h-52 w-full rounded-2xl border border-border-subtle"
          />
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((svc) => {
            const Icon = svc.icon;
            return (
              <article
                key={svc.title}
                className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-action text-brand-deep">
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

        <div className="mt-10 text-center">
          <Link
            href="/reservar"
            className="inline-flex min-h-[48px] items-center rounded-lg bg-brand-action px-6 py-3 text-sm font-semibold text-white hover:bg-brand-action-hover"
          >
            Ver disponibilidad y reservar
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
