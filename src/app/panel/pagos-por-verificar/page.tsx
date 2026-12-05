import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getPaymentSettings } from "@/lib/billing";
import { getPendingPaymentProofs } from "@/lib/payment-proofs";
import { ProofsInbox } from "@/components/panel/proofs-inbox";

async function ProofsContent() {
  await requireRole(["propietario", "recepcion"]);
  const [proofs, paymentSettings] = await Promise.all([
    getPendingPaymentProofs(),
    getPaymentSettings(),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep">
          Pagos por verificar (Yape / Plin / Transferencia)
        </h1>
        <p className="text-sm text-text-secondary">
          Consulta con el propietario si recibió el abono antes de confirmar la
          reserva y emitir el comprobante.
        </p>
      </div>

      <ProofsInbox
        initialProofs={proofs}
        ownerWhatsapp={paymentSettings.ownerWhatsapp}
      />
    </div>
  );
}

export default function PanelPagosPorVerificarPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando pagos por verificar...
        </div>
      }
    >
      <ProofsContent />
    </Suspense>
  );
}
