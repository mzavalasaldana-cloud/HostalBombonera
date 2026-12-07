import type { Metadata } from "next";
import { PublicShell } from "@/components/public/public-shell";
import { LegalTranslationNotice } from "@/components/public/legal-translation-notice";
import { getPublicHostelData } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Términos de reserva | Hostal La Bombonera",
  description:
    "Horarios de check-in y check-out, política de cancelación, bloqueo temporal y términos de reserva en Hostal La Bombonera.",
};

export default async function TerminosPage() {
  const { info } = await getPublicHostelData();

  return (
    <PublicShell>
      <article className="mx-auto max-w-4xl space-y-4 px-4 py-10 text-sm leading-relaxed text-text-primary">
        <LegalTranslationNotice />
        <h1 className="text-3xl font-bold text-brand-deep">
          Términos y Condiciones de Reserva
        </h1>
        <p>
          Las presentes condiciones regulan las reservas realizadas en{" "}
          <strong>{info.name}</strong> ({info.address}).
        </p>

        <h2 className="pt-2 text-lg font-bold text-brand-deep">
          1. Horarios de ingreso y salida
        </h2>
        <p>
          {info.checkInTime && info.checkOutTime ? (
            <>
              El horario estándar de check-in es desde las{" "}
              <strong>{info.checkInTime}</strong> y el check-out es hasta las{" "}
              <strong>{info.checkOutTime}</strong>.
            </>
          ) : (
            "Los horarios de ingreso y salida se confirman al momento de la reserva o en recepción 24 horas."
          )}
        </p>

        <h2 className="pt-2 text-lg font-bold text-brand-deep">
          2. Bloqueo temporal y confirmación de pago
        </h2>
        <p>
          Las reservas en línea generan un bloqueo temporal de{" "}
          <strong>{info.holdMinutes} minutos</strong> en estado pendiente de
          pago. Para confirmar la reserva mediante Yape o Plin, recepción
          verifica directamente el abono equivalente a 1 noche de adelanto. Si
          eliges pagar en recepción, debes indicar tu hora estimada de llegada;
          la habitación se libera si no se concreta el ingreso dentro de las{" "}
          {info.receptionPayHoldHours} horas posteriores a la hora indicada.
        </p>

        <h2 className="pt-2 text-lg font-bold text-brand-deep">
          3. Política de cancelación
        </h2>
        <p>
          Ofrecemos cancelación gratuita hasta{" "}
          <strong>{info.cancellationHours} horas</strong> antes de la fecha y
          hora de ingreso.
        </p>
      </article>
    </PublicShell>
  );
}
