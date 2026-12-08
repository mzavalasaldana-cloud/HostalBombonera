import type { Metadata } from "next";
import { PublicShell } from "@/components/public/public-shell";
import { LegalTranslationNotice } from "@/components/public/legal-translation-notice";
import { getPublicHostelData } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Política de privacidad | Hostal La Bombonera",
  description:
    "Tratamiento de datos personales conforme a la Ley N.° 29733 en el Hostal La Bombonera.",
};

export default async function PrivacidadPage() {
  const { info } = await getPublicHostelData();

  return (
    <PublicShell>
      <article className="mx-auto max-w-4xl space-y-4 px-4 py-10 text-sm leading-relaxed text-text-primary">
        <LegalTranslationNotice />
        <h1 className="text-3xl font-bold text-brand-deep">
          Política de Privacidad
        </h1>
        <p>
          En <strong>{info.name}</strong> ({info.address})
          respetamos tu privacidad y protegemos tus datos personales conforme a
          la <strong>Ley N.° 29733 — Ley de Protección de Datos Personales</strong>{" "}
          del Perú.
        </p>

        <h2 className="pt-2 text-lg font-bold text-brand-deep">
          1. Finalidad del tratamiento
        </h2>
        <p>
          Los datos mínimos solicitados al reservar en línea (nombre, apellido,
          celular, hora de llegada y datos de comprobante) se utilizan
          exclusivamente para gestionar tu reserva, asignar tu habitación y
          coordinar tu ingreso. El número de documento de identidad se solicita
          únicamente durante el check-in presencial.
        </p>

        <h2 className="pt-2 text-lg font-bold text-brand-deep">
          2. Comunicaciones promocionales (opcional)
        </h2>
        <p>
          Solo enviaremos promociones o descuentos por WhatsApp si otorgaste tu
          consentimiento expreso y separado. Limitamos estos envíos a un máximo
          de 2 por mes y puedes revocar tu autorización en cualquier momento
          respondiendo <strong>«BAJA»</strong> por WhatsApp o solicitándolo en
          recepción.
        </p>

        <h2 className="pt-2 text-lg font-bold text-brand-deep">
          3. Derechos ARCO
        </h2>
        <p>
          Puedes ejercer tus derechos de acceso, rectificación, cancelación y
          oposición{" "}
          {info.email ? `escribiendo a ${info.email} o ` : ""}
          comunicándote al {info.phoneDisplay}.
        </p>

        <h2 id="cookies" className="pt-2 text-lg font-bold text-brand-deep">
          4. Política de cookies y analítica
        </h2>
        <p>
          Este sitio utiliza cookies técnicas esenciales para recordar las fechas
          de tu reserva en curso, los parámetros de campaña (UTM) de tu visita y
          tu preferencia de consentimiento. Las herramientas de medición de
          audiencia (Google Analytics 4 y Meta Pixel) se encuentran desactivadas
          por defecto y solo se cargan si seleccionas{" "}
          <strong>«Aceptar»</strong> en el aviso de cookies.
        </p>

        <h2 id="geolocalizacion" className="pt-2 text-lg font-bold text-brand-deep">
          5. Uso de geolocalización para calcular la ruta
        </h2>
        <p>
          En la sección de ubicación, si pulsas{" "}
          <strong>«Ver ruta desde mi ubicación»</strong>, el navegador solicitará
          tu permiso para obtener tus coordenadas actuales únicamente en ese
          momento para trazar el recorrido hasta el hostal. No almacenamos ni
          registramos tu ubicación en nuestros servidores; el cálculo de la ruta
          se realiza mediante el servicio externo OSRM.
        </p>
      </article>
    </PublicShell>
  );
}
