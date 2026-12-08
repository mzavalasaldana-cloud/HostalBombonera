import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { BookText, MapPin } from "lucide-react";
import { getPublicHostelData } from "@/lib/public-data";
import { getCurrentLocale } from "@/lib/i18n-helpers";
import { CallTrackLink } from "./analytics-events";
import { LanguageSwitcher } from "./language-switcher";

export async function PublicFooter() {
  const [{ info }, tNav, locale] = await Promise.all([
    getPublicHostelData(),
    getTranslations("nav"),
    getCurrentLocale(),
  ]);
  const isEn = locale === "en";

  return (
    <footer className="mt-auto border-t border-border-subtle bg-brand-deep text-[#E6EDF3]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <h2 className="text-base font-bold text-[#F0F4F8]">{info.name}</h2>
          <p className="mt-1 text-xs text-[#E6EDF3]">
            “{info.slogan}”
          </p>
          <p className="mt-3 flex items-start gap-2 text-xs text-[#E6EDF3]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#7CC0EE]" />
            <span>{info.address}</span>
          </p>
          <p className="mt-1.5 flex items-center gap-2 text-xs text-[#E6EDF3]">
            <CallTrackLink
              href={`tel:${info.phoneDisplay.replace(/\D/g, "")}`}
              label={`${info.phoneDisplay} · ${isEn ? "24h Reception" : "Recepción 24 h"}`}
              className="inline-flex items-center gap-2 text-[#7CC0EE] hover:text-[#A6D6F5] hover:underline"
            />
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#7CC0EE]">
            {isEn ? "Explore" : "Explorar"}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-[#7CC0EE]">
            <li>
              <Link href="/habitaciones" className="hover:text-[#A6D6F5] hover:underline">
                {tNav("rooms")}
              </Link>
            </li>
            <li>
              <Link href="/servicios" className="hover:text-[#A6D6F5] hover:underline">
                {tNav("services")}
              </Link>
            </li>
            <li>
              <Link href="/bar-y-tienda" className="hover:text-[#A6D6F5] hover:underline">
                {tNav("store")}
              </Link>
            </li>
            <li>
              <Link href="/ubicacion" className="hover:text-[#A6D6F5] hover:underline">
                {tNav("location")}
              </Link>
            </li>
            <li>
              <Link href="/blog" className="hover:text-[#A6D6F5] hover:underline">
                {tNav("guide")}
              </Link>
            </li>
            <li>
              <Link href="/resenas" className="hover:text-[#A6D6F5] hover:underline">
                {tNav("reviews")}
              </Link>
            </li>
            <li>
              <Link href="/preguntas-frecuentes" className="hover:text-[#A6D6F5] hover:underline">
                {tNav("faq")}
              </Link>
            </li>
            <li>
              <Link href="/mi-reserva" className="hover:text-[#A6D6F5] hover:underline">
                {tNav("myBooking")}
              </Link>
            </li>
            <li>
              <Link href="/regala-una-noche" className="hover:text-[#A6D6F5] hover:underline">
                {isEn ? "Gift a night" : "Regala una noche"}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#7CC0EE]">
            {isEn ? "Legal & Consumer" : "Legal y consumidor"}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-[#7CC0EE]">
            <li>
              <Link href="/legal/terminos" className="hover:text-[#A6D6F5] hover:underline">
                {isEn ? "Booking terms" : "Términos de reserva"}
              </Link>
            </li>
            <li>
              <Link href="/legal/privacidad" className="hover:text-[#A6D6F5] hover:underline">
                {isEn ? "Privacy" : "Privacidad"}
              </Link>
            </li>
            <li>
              <Link href="/legal/cookies" className="hover:text-[#A6D6F5] hover:underline">
                Cookies
              </Link>
            </li>
            <li>
              <Link href="/legal/cancelacion-y-reembolsos" className="hover:text-[#A6D6F5] hover:underline">
                {isEn ? "Cancellation & refunds" : "Cancelación y reembolsos"}
              </Link>
            </li>
            <li>
              <Link
                href="/libro-de-reclamaciones"
                className="inline-flex items-center gap-1.5 font-semibold text-[#7CC0EE] hover:text-[#A6D6F5] hover:underline"
              >
                <BookText className="h-4 w-4" />
                {isEn ? "Complaints Book" : "Libro de Reclamaciones"}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#7CC0EE]">
            {isEn ? "Bookings & Staff" : "Reservas y gestión"}
          </h3>
          <p className="mt-3 text-xs text-[#E6EDF3]">
            {isEn
              ? "We issue electronic receipts and invoices. Academic project (UNT)."
              : "Emitimos boleta y factura electrónica. Proyecto académico (UNT)."}
          </p>
          <div className="mt-3">
            <LanguageSwitcher />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/reservar"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[#1E6FA8] px-4 py-2 text-xs font-bold text-white hover:bg-[#175A8A]"
            >
              {isEn ? "Book online" : "Reservar en línea"}
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[#24405C] bg-[#132A40] px-4 py-2 text-xs font-semibold text-[#F0F4F8] hover:bg-[#1E3A55]"
            >
              {isEn ? "Staff login" : "Acceso personal"}
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-[#24405C] px-4 py-4 text-center text-xs text-[#A9B8C6]">
        <p className="font-semibold text-[#F0F4F8]">
          {isEn ? "Seller:" : "Quién vende:"}{" "}
          {info.legalName || info.name}
        </p>
        <p className="mt-0.5 text-[#A9B8C6]">
          {[
            info.ruc ? `RUC ${info.ruc}` : null,
            info.fiscalAddress || info.address || null,
            info.phoneDisplay ? `Tel. ${info.phoneDisplay}` : null,
            info.email || null,
            "Chepén, La Libertad, Perú.",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
    </footer>
  );
}
