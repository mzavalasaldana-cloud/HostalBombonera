import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { BookText, MapPin, Phone } from "lucide-react";
import { getPublicHostelData } from "@/lib/public-data";
import { getCurrentLocale } from "@/lib/i18n-helpers";
import { LanguageSwitcher } from "./language-switcher";

export async function PublicFooter() {
  const [{ info }, tNav, locale] = await Promise.all([
    getPublicHostelData(),
    getTranslations("nav"),
    getCurrentLocale(),
  ]);
  const isEn = locale === "en";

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
            <span>
              {info.phoneDisplay} · {isEn ? "24h Reception" : "Recepción 24 h"}
            </span>
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-light">
            {isEn ? "Explore" : "Explorar"}
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/habitaciones" className="hover:underline">
                {tNav("rooms")}
              </Link>
            </li>
            <li>
              <Link href="/servicios" className="hover:underline">
                {tNav("services")}
              </Link>
            </li>
            <li>
              <Link href="/bar-y-tienda" className="hover:underline">
                {tNav("store")}
              </Link>
            </li>
            <li>
              <Link href="/ubicacion" className="hover:underline">
                {tNav("location")}
              </Link>
            </li>
            <li>
              <Link href="/blog" className="hover:underline">
                {tNav("guide")}
              </Link>
            </li>
            <li>
              <Link href="/resenas" className="hover:underline">
                {tNav("reviews")}
              </Link>
            </li>
            <li>
              <Link href="/preguntas-frecuentes" className="hover:underline">
                {tNav("faq")}
              </Link>
            </li>
            <li>
              <Link href="/mi-reserva" className="hover:underline">
                {tNav("myBooking")}
              </Link>
            </li>
            <li>
              <Link href="/regala-una-noche" className="hover:underline">
                {isEn ? "Gift a night" : "Regala una noche"}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-light">
            {isEn ? "Legal & Consumer" : "Legal y consumidor"}
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/legal/terminos" className="hover:underline">
                {isEn ? "Booking terms" : "Términos de reserva"}
              </Link>
            </li>
            <li>
              <Link href="/legal/privacidad" className="hover:underline">
                {isEn ? "Privacy" : "Privacidad"}
              </Link>
            </li>
            <li>
              <Link href="/legal/cookies" className="hover:underline">
                Cookies
              </Link>
            </li>
            <li>
              <Link href="/legal/cancelacion-y-reembolsos" className="hover:underline">
                {isEn ? "Cancellation & refunds" : "Cancelación y reembolsos"}
              </Link>
            </li>
            <li>
              <Link
                href="/libro-de-reclamaciones"
                className="inline-flex items-center gap-1.5 font-semibold text-brand-light hover:underline"
              >
                <BookText className="h-4 w-4" />
                {isEn ? "Complaints Book" : "Libro de Reclamaciones"}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-light">
            {isEn ? "Bookings & Staff" : "Reservas y gestión"}
          </h3>
          <p className="mt-3 text-xs text-surface/90">
            {isEn
              ? "Academic project (UNT). Simulated receipts only."
              : "Emitimos boleta y factura electrónica. Proyecto académico (UNT)."}
          </p>
          <div className="mt-3">
            <LanguageSwitcher />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/reservar"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-light px-4 py-2 text-xs font-bold text-brand-deep hover:bg-brand-light/90"
            >
              {isEn ? "Book online" : "Reservar en línea"}
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-white/30 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              {isEn ? "Staff login" : "Acceso personal"}
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-white/15 px-4 py-4 text-center text-xs text-surface/90">
        <p className="font-semibold text-white">
          {isEn ? "Seller:" : "Quién vende:"} {info.name} (Razón social de ejemplo)
        </p>
        <p className="mt-0.5">
          RUC {info.ruc} (de ejemplo) · {info.address} · Tel. {info.phoneDisplay}{" "}
          · {info.email} (de ejemplo) · Chepén, La Libertad, Perú.
        </p>
      </div>
    </footer>
  );
}
