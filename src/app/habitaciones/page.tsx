import type { Metadata } from "next";
import Link from "next/link";
import { Check, Users } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { ReferentialPhoto } from "@/components/public/referential-photo";
import { STATIC_ROOM_TYPES } from "@/lib/public-data";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = {
  title: "Habitaciones y tarifas | Hostal La Bombonera",
  description:
    "Habitaciones matrimoniales desde S/ 50 y dobles desde S/ 70 en Chepén. Wi-Fi, TV con Netflix, agua caliente y cochera gratis.",
};

export default function HabitacionesPublicPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-3xl font-bold text-[#6B1E2E]">
          Habitaciones en Chepén
        </h1>
        <p className="mt-2 text-sm text-[#4B363A]">
          Contamos con 10 habitaciones matrimoniales y 2 habitaciones dobles en
          3 pisos, todas con servicios incluidos.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {STATIC_ROOM_TYPES.map((rt) => (
            <article
              key={rt.code}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#E6D9C7] bg-white shadow-xs"
            >
              <ReferentialPhoto
                src={rt.photos[0]}
                alt={`${rt.name} en Hostal La Bombonera`}
                className="h-60 w-full"
              />
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-2xl font-bold text-[#6B1E2E]">
                      {rt.name}
                    </h2>
                    <span className="text-base font-bold text-[#6B1E2E]">
                      Desde {formatMoney(rt.basePrice)} / noche
                    </span>
                  </div>

                  <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#5A4448]">
                    <Users className="h-4 w-4 text-[#6B1E2E]" />
                    Hasta {rt.capacity} personas
                  </p>
                  <p className="mt-3 text-sm text-[#4B363A]">
                    {rt.description}
                  </p>

                  <ul className="mt-4 space-y-1.5 text-xs text-[#4B363A]">
                    {rt.amenities.map((a) => (
                      <li key={a} className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-[#1A7F4B]" />
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href={`/habitaciones/${rt.slug}`}
                    className="inline-flex min-h-[44px] items-center rounded-lg border border-[#6B1E2E] px-4 py-2 text-sm font-semibold text-[#6B1E2E] hover:bg-[#6B1E2E] hover:text-white"
                  >
                    Ver detalle
                  </Link>
                  <Link
                    href="/reservar"
                    className="inline-flex min-h-[44px] items-center rounded-lg bg-[#6B1E2E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#571724]"
                  >
                    Reservar
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}
