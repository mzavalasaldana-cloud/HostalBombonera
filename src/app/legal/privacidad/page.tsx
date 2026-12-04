import type { Metadata } from "next";
import { PublicShell } from "@/components/public/public-shell";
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
          oposición escribiendo a {info.email} (correo de ejemplo) o
          comunicándote al {info.phoneDisplay}.
        </p>
      </article>
    </PublicShell>
  );
}
