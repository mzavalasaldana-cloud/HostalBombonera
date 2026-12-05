import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/public/public-shell";
import { CookiePreferencesControl } from "@/components/public/cookie-preferences-control";
import { LegalTranslationNotice } from "@/components/public/legal-translation-notice";
import { getPublicHostelData } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Política de cookies | Hostal La Bombonera",
  description:
    "Detalle de cookies esenciales, acceso a reserva y analítica opcional con consentimiento en el Hostal La Bombonera.",
};

export default async function CookiesPage() {
  const { info } = await getPublicHostelData();

  return (
    <PublicShell>
      <article className="mx-auto max-w-4xl space-y-5 px-4 py-10 text-sm leading-relaxed text-text-primary">
        <LegalTranslationNotice />
        <h1 className="text-3xl font-bold text-brand-deep">
          Política de Cookies
        </h1>
        <p>
          En <strong>{info.name}</strong> utilizamos cookies y almacenamiento
          local del navegador únicamente para que el sitio funcione de forma
          segura y, si tú lo autorizas, para medir visitas de forma agregada.
        </p>

        <h2 className="pt-2 text-lg font-bold text-brand-deep">
          1. Cookies técnicas y de sesión
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Sesión del personal:</strong> cookie <code>httpOnly</code>{" "}
            utilizada exclusivamente en el panel administrativo (<code>/panel</code>
            ).
          </li>
          <li>
            <strong>Parámetros de visita (UTM):</strong> cookie temporal para
            recordar el canal de llegada durante el proceso de reserva.
          </li>
          <li>
            <strong>Preferencia de cookies:</strong> guarda si aceptaste o
            rechazaste las cookies opcionales de analítica.
          </li>
        </ul>

        <h2 className="pt-2 text-lg font-bold text-brand-deep">
          2. Cookie de acceso a reserva
        </h2>
        <p>
          Cuando completas una reserva o verificas los últimos 4 dígitos de tu
          teléfono en <code>/reservar/confirmacion</code>, guardamos una cookie
          firmada temporal para mostrar el resumen de tu reserva sin pedirte la
          verificación en cada recarga.
        </p>

        <h2 className="pt-2 text-lg font-bold text-brand-deep">
          3. Cookies opcionales de analítica (GA4 y Meta Pixel)
        </h2>
        <p>
          Las herramientas de analítica (<strong>Google Analytics 4</strong> y{" "}
          <strong>Meta Pixel</strong>) permanecen desactivadas por defecto y
          solo se cargan si haces clic en <strong>«Aceptar»</strong> en el aviso
          de cookies (y siempre que las variables correspondientes estén
          configuradas). Nunca enviamos datos personales de huéspedes a
          analítica.
        </p>

        <h2 className="pt-2 text-lg font-bold text-brand-deep">
          4. Cómo cambiar tu decisión
        </h2>
        <p>
          Puedes cambiar tu preferencia en cualquier momento desde los botones
          de abajo o revisando nuestra{" "}
          <Link
            href="/legal/privacidad"
            className="font-semibold text-brand-action underline"
          >
            Política de Privacidad
          </Link>
          .
        </p>

        <CookiePreferencesControl />
      </article>
    </PublicShell>
  );
}
