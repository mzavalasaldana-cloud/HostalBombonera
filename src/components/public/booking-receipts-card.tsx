"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, FileDown, ReceiptText } from "lucide-react";
import { formatDateTimeLima } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export interface PublicReceiptItem {
  id: string;
  type: "boleta" | "factura";
  fullNumber: string;
  total: number;
  issuedAtIso: string;
}

export function BookingReceiptsCard({
  code,
  initialStatus,
  initialPaymentReported,
  initialVerifyingAmount,
  initialBalance,
  initialInvoices,
  isEn = false,
}: {
  code: string;
  initialStatus: string;
  initialPaymentReported: boolean;
  initialVerifyingAmount: number;
  initialBalance: number;
  initialInvoices: PublicReceiptItem[];
  isEn?: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [paymentReported, setPaymentReported] = useState(initialPaymentReported);
  const [verifyingAmount, setVerifyingAmount] = useState(initialVerifyingAmount);
  const [balance, setBalance] = useState(initialBalance);
  const [receipts, setReceipts] = useState<PublicReceiptItem[]>(initialInvoices);
  const [justConfirmed, setJustConfirmed] = useState(false);

  const isVerifying = status === "pendiente_pago" && paymentReported;

  useEffect(() => {
    if (!isVerifying) return;

    const intervalId = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/reservas/${encodeURIComponent(code)}/status`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          status: string;
          paymentReported: boolean;
          verifyingAmount: number;
          balance: number;
          invoices: PublicReceiptItem[];
        };
        setStatus(data.status);
        setPaymentReported(data.paymentReported);
        setVerifyingAmount(data.verifyingAmount);
        setBalance(data.balance);
        if (Array.isArray(data.invoices)) {
          setReceipts(data.invoices);
        }

        const confirmedNow =
          data.status === "confirmada" ||
          data.status === "en_casa" ||
          data.status === "finalizada";
        if (confirmedNow) {
          setJustConfirmed(true);
          router.refresh();
        }
      } catch {
        // Ignora errores transitorios de red durante el polling
      }
    }, 30_000);

    return () => clearInterval(intervalId);
  }, [code, isVerifying, router]);

  const remainingBalance = isVerifying
    ? Math.max(0, balance - verifyingAmount)
    : balance;

  return (
    <section
      aria-label={isEn ? "Your receipts" : "Tus comprobantes"}
      className="mt-5 rounded-2xl border-2 border-brand-action/30 bg-surface p-4 sm:p-5"
    >
      <div className="flex items-center gap-2">
        <ReceiptText className="h-5 w-5 text-brand-action" aria-hidden="true" />
        <h2 className="text-base font-bold text-brand-deep">
          {isEn ? "Your receipts" : "Tus comprobantes"}
        </h2>
      </div>

      {justConfirmed ? (
        <div
          role="status"
          className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-950"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>
            {receipts[0]?.type === "factura"
              ? isEn
                ? "Payment confirmed! You can now download your invoice."
                : "¡Pago confirmado! Ya puedes descargar tu factura."
              : isEn
                ? "Payment confirmed! You can now download your receipt."
                : "¡Pago confirmado! Ya puedes descargar tu boleta."}
          </span>
        </div>
      ) : null}

      {receipts.length > 0 ? (
        <div className="mt-3 space-y-2.5">
          {receipts.map((inv) => {
            const label =
              inv.type === "factura"
                ? isEn
                  ? `Download invoice ${inv.fullNumber} (PDF)`
                  : `Descargar factura ${inv.fullNumber} (PDF)`
                : isEn
                  ? `Download receipt ${inv.fullNumber} (PDF)`
                  : `Descargar boleta ${inv.fullNumber} (PDF)`;
            return (
              <div
                key={inv.id}
                className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="text-xs text-text-secondary">
                  <p className="font-bold text-brand-deep">
                    {formatMoney(inv.total)}
                  </p>
                  <p>{formatDateTimeLima(inv.issuedAtIso)}</p>
                </div>
                <a
                  href={`/api/invoices/${inv.id}/pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-brand-action px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-action-hover"
                >
                  <FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </a>
              </div>
            );
          })}
        </div>
      ) : isVerifying ? (
        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p>
            {isEn
              ? `Your receipt will appear here once reception confirms your payment of ${formatMoney(verifyingAmount)}. This page updates automatically.`
              : `Tu comprobante aparecerá aquí cuando recepción confirme tu pago de ${formatMoney(verifyingAmount)}. Esta página se actualiza sola.`}
          </p>
        </div>
      ) : null}

      {remainingBalance > 0 ? (
        <p className="mt-3 text-xs text-text-primary">
          {isEn
            ? `The receipt for the remaining balance (${formatMoney(remainingBalance)}) is issued upon payment at reception and will also appear here.`
            : `El comprobante del saldo (${formatMoney(remainingBalance)}) se emite al pagar en recepción y también aparecerá aquí.`}
        </p>
      ) : null}

      <p className="mt-3 text-[11px] text-text-secondary">
        {isEn
          ? "SIMULATED receipt – no tax value (academic project)."
          : "Comprobante SIMULADO – sin valor tributario (proyecto académico)."}
      </p>
    </section>
  );
}
