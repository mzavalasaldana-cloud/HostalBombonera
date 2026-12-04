import Link from "next/link";
import { BookText, MapPin, Phone } from "lucide-react";
import { getPublicHostelData } from "@/lib/public-data";

export async function PublicFooter() {
  const { info } = await getPublicHostelData();

  return (
    <footer className="mt-auto border-t border-border-subtle bg-brand-deep text-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <h2 className="text-base font-bold text-white">{info.name}</h2>
          <p className="mt-1 text-xs text-surface/90">
            “{info.slogan}”
          </p>
          <p className="mt-3 flex items-start gap-2 text-xs text-surface/90">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-light" />
            <span>{info.address}</span>
          </p>
          <p className="mt-1.5 flex items-center gap-2 text-xs text-surface/90">
            <Phone className="h-4 w-4 shrink-0 text-brand-light" />
            <span>{info.phoneDisplay} · Recepción 24 h</span>
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-light">
            Explorar
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/habitaciones" className="hover:underline">
                Habitaciones y tarifas
              </Link>
            </li>
            <li>
              <Link href="/servicios" className="hover:underline">
                Servicios incluidos
              </Link>
            </li>
            <li>
              <Link href="/bar-y-tienda" className="hover:underline">
                Bar y tienda
              </Link>
            </li>
            <li>
              <Link href="/ubicacion" className="hover:underline">
                Cómo llegar
              </Link>
            </li>
            <li>
              <Link href="/blog" className="hover:underline">
                Guía de Chepén
              </Link>
            </li>
            <li>
              <Link href="/resenas" className="hover:underline">
                Reseñas de huéspedes
              </Link>
            </li>
            <li>
              <Link href="/preguntas-frecuentes" className="hover:underline">
                Preguntas frecuentes
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-light">
            Legal y consumidor
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/legal/terminos" className="hover:underline">
                Términos de reserva
              </Link>
            </li>
            <li>
              <Link href="/legal/privacidad" className="hover:underline">
                Privacidad
              </Link>
            </li>
            <li>
              <Link href="/legal/cookies" className="hover:underline">
                Cookies
              </Link>
            </li>
            <li>
              <Link
                href="/libro-de-reclamaciones"
                className="inline-flex items-center gap-1.5 font-semibold text-brand-light hover:underline"
              >
                <BookText className="h-4 w-4" />
                Libro de Reclamaciones
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-light">
            Reservas y gestión
          </h3>
          <p className="mt-3 text-xs text-surface/90">
            Emitimos boleta y factura electrónica. Proyecto académico (UNT).
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/reservar"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-light px-4 py-2 text-xs font-bold text-brand-deep hover:bg-brand-light/90"
            >
              Reservar en línea
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-white/30 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              Acceso personal
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-white/15 px-4 py-4 text-center text-xs text-surface/90">
        © 2026 {info.name} · RUC {info.ruc} (de ejemplo) · {info.email} (de
        ejemplo) · Chepén, La Libertad, Perú.
      </div>
    </footer>
  );
}
