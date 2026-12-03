import type { Metadata } from "next";
import { PublicShell } from "@/components/public/public-shell";
import { HOSTEL_INFO } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Términos y condiciones | Hostal La Bombonera",
  description:
    "Horarios de check-in y check-out, política de cancelación, bloqueo temporal y condiciones de reserva en Hostal La Bombonera.",
};

export default function TerminosPage() {
  return (
    <PublicShell>
      <article className="mx-auto max-w-4xl space-y-4 px-4 py-10 text-sm leading-relaxed text-[#4B363A]">
        <h1 className="text-3xl font-bold text-[#6B1E2E]">
          Términos y Condiciones de Reserva
        </h1>
        <p>
          Las presentes condiciones regulan las reservas realizadas en{" "}
          <strong>{HOSTEL_INFO.name}</strong> ({HOSTEL_INFO.address}).
        </p>

        <h2 className="pt-2 text-lg font-bold text-[#6B1E2E]">
          1. Horarios de ingreso y salida
        </h2>
        <p>
          El horario estándar de check-in es desde las{" "}
          <strong>{HOSTEL_INFO.checkInTime}</strong> y el check-out es hasta las{" "}
          <strong>{HOSTEL_INFO.checkOutTime}</strong>.
        </p>

        <h2 className="pt-2 text-lg font-bold text-[#6B1E2E]">
          2. Bloqueo temporal y confirmación de pago
        </h2>
        <p>
          Las reservas en línea generan un bloqueo temporal de{" "}
          <strong>15 minutos</strong> en estado pendiente de pago. Para confirmar
          la reserva mediante Yape o Plin, recepción verifica directamente el
          abono equivalente a 1 noche de adelanto. Si eliges pagar en
          recepción, debes indicar tu hora estimada de llegada; la habitación se
          libera si no se concreta el ingreso dentro de las 2 horas posteriores a
          la hora indicada.
        </p>

        <h2 className="pt-2 text-lg font-bold text-[#6B1E2E]">
          3. Política de cancelación
        </h2>
        <p>
          Ofrecemos cancelación gratuita hasta{" "}
          <strong>{HOSTEL_INFO.cancellationHours} horas</strong> antes de la
          fecha y hora de ingreso.
        </p>
      </article>
    </PublicShell>
  );
}
