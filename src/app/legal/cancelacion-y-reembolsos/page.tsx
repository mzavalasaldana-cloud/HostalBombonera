import { Suspense } from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/public/public-shell";
import { LegalTranslationNotice } from "@/components/public/legal-translation-notice";
import { getPaymentSettings } from "@/lib/billing";
import { getPublicHostelData } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Cancelación y reembolsos | Hostal La Bombonera",
  description:
    "Política vigente de cancelación, reprogramación y reembolsos del Hostal La Bombonera en Chepén.",
};

async function CancelacionBody() {
  const [{ info }, paySettings] = await Promise.all([
    getPublicHostelData(),
    getPaymentSettings(),
  ]);

  return (
    <article className="mx-auto max-w-4xl space-y-4 px-4 py-10 text-sm leading-relaxed text-text-primary">
      <LegalTranslationNotice />
      <h1 className="text-3xl font-bold text-brand-deep">
        Política de Cancelación y Reembolsos
      </h1>
      <p>
        En <strong>{info.name}</strong> ({info.address}) aplicamos condiciones
        transparentes para modificaciones, cancelaciones y devoluciones:
      </p>
      <div className="rounded-2xl border border-border-subtle bg-surface p-5 font-medium text-brand-deep">
        {paySettings.cancellationPolicy}
      </div>
      <p>
        Las reservas sin pago previo se mantienen hasta las{" "}
        <strong>{paySettings.unpaidCutoffTime}</strong> del día de llegada. Para
        reprogramaciones o consultas de reembolso, contáctanos por WhatsApp al{" "}
        <strong>{info.phoneDisplay}</strong> indicando tu código de reserva{" "}
        <code>LB-</code>.
      </p>
    </article>
  );
}

export default function CancelacionYReembolsosPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-10" />}>
        <CancelacionBody />
      </Suspense>
    </PublicShell>
  );
}
