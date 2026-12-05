import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Users } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { ReferentialPhoto } from "@/components/public/referential-photo";
import { type PublicRoomTypeItem } from "@/lib/public-constants";
import { getPublicHostelData } from "@/lib/public-data";
import { getCurrentLocale } from "@/lib/i18n-helpers";
import { formatMoney } from "@/lib/money";

async function resolveRoomType(
  tipo: string
): Promise<PublicRoomTypeItem | null> {
  const norm = tipo.trim().toLowerCase();
  const { roomTypes } = await getPublicHostelData();
  if (norm === "matrimonial" || norm === "mat") {
    return roomTypes.find((t) => t.code === "MAT") ?? null;
  }
  if (norm === "doble" || norm === "dob") {
    return roomTypes.find((t) => t.code === "DOB") ?? null;
  }
  return null;
}

export function generateStaticParams() {
  return [
    { tipo: "matrimonial" },
    { tipo: "doble" },
    { tipo: "mat" },
    { tipo: "dob" },
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tipo: string }>;
}): Promise<Metadata> {
  const { tipo } = await params;
  const rt = await resolveRoomType(tipo);
  if (!rt) {
    return {
      title: "Habitación no encontrada | Hostal La Bombonera",
      description: "Consulta nuestras habitaciones disponibles en Chepén.",
    };
  }
  return {
    title: `${rt.name} | Hostal La Bombonera`,
    description: `${rt.name} desde ${formatMoney(rt.basePrice)} por noche. Capacidad ${rt.capacity} personas, Wi-Fi, TV Netflix y cochera gratis.`,
  };
}

async function HabitacionTipoContent({
  params,
}: {
  params: Promise<{ tipo: string }>;
}) {
  const [{ tipo }, locale] = await Promise.all([params, getCurrentLocale()]);
  const isEn = locale === "en";
  const rt = await resolveRoomType(tipo);
  if (!rt) notFound();

  const name = isEn
    ? rt.code === "MAT"
      ? "Matrimonial Room"
      : "Double Twin Room"
    : rt.name;
  const description = isEn
    ? rt.code === "MAT"
      ? "Comfortable private room with double bed, private bathroom, hot water, Wi-Fi, and streaming TV."
      : "Spacious room with two beds, private bathroom, hot water, Wi-Fi, and streaming TV."
    : rt.description;
  const amenities = isEn
    ? [
        "Private bathroom & 24h hot water",
        "Wi-Fi on all 3 floors",
        "TV with Netflix, Disney+ & YouTube",
        "Free indoor garage (subject to availability)",
      ]
    : rt.amenities;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Link
        href="/habitaciones"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-brand-action hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />{" "}
        {isEn ? "Back to rooms" : "Volver a habitaciones"}
      </Link>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {rt.photos.map((photo, idx) => (
          <ReferentialPhoto
            key={photo}
            src={photo}
            alt={`${name} ${idx + 1} — Hostal La Bombonera`}
            className="h-60 w-full rounded-2xl border border-border-subtle"
          />
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-border-subtle bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-3xl font-bold text-brand-deep">{name}</h1>
          <p className="text-xl font-bold text-brand-action">
            {isEn ? "From" : "Desde"} {formatMoney(rt.basePrice)}{" "}
            <span className="text-sm font-normal text-text-secondary">
              {isEn ? "/ night" : "/ noche"}
            </span>
          </p>
        </div>

        <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-text-secondary">
          <Users className="h-4 w-4 text-brand-action" />
          {isEn
            ? `Max capacity: ${rt.capacity} guest(s)`
            : `Capacidad máxima: ${rt.capacity} persona(s)`}
        </p>

        <p className="mt-4 text-sm leading-relaxed text-text-primary">
          {description}
        </p>

        <h2 className="mt-6 text-base font-bold text-brand-deep">
          {isEn ? "Included amenities" : "Servicios incluidos"}
        </h2>
        <ul className="mt-3 grid gap-2 text-sm text-text-primary sm:grid-cols-2">
          {amenities.map((item) => (
            <li key={item} className="flex items-center gap-2">
              <Check className="h-4 w-4 text-brand-action" />
              {item}
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={`/reservar?type=${rt.code}`}
            className="inline-flex min-h-[48px] items-center rounded-lg bg-brand-action px-6 py-3 text-sm font-semibold text-white hover:bg-brand-action-hover"
          >
            {isEn ? "Check dates & book" : "Consultar fechas y reservar"}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function HabitacionTipoPage({
  params,
}: {
  params: Promise<{ tipo: string }>;
}) {
  return (
    <PublicShell>
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl px-4 py-10 text-sm text-text-secondary">
            Cargando habitación...
          </div>
        }
      >
        <HabitacionTipoContent params={params} />
      </Suspense>
    </PublicShell>
  );
}
