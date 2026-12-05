"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  MessageCircle,
  X,
  ZoomIn,
} from "lucide-react";
import { formatMoney } from "@/lib/money";
import { PAYMENT_METHOD_LABELS } from "@/lib/ui-labels";
import type { PaymentMethod } from "@/db/schema";
import {
  confirmProofAction,
  observeProofAction,
} from "@/app/panel/pagos-por-verificar/actions";

export interface PendingProofRow {
  id: string;
  reservationId: string;
  reservationCode: string;
  roomNumber: string;
  guestFirst: string;
  guestLast: string;
  guestPhone: string | null;
  declaredAmount: string;
  method: PaymentMethod;
  payerName: string;
  operationNumber: string | null;
  paymentTime: string;
  fileMimeType: string;
  fileSizeBytes: number;
  createdAt: string;
}

function getWaitBadge(createdAtIso: string) {
  const mins = Math.max(
    0,
    Math.floor((Date.now() - new Date(createdAtIso).getTime()) / 60000)
  );
  if (mins > 120) {
    return {
      label: `Espera: ${Math.floor(mins / 60)} h ${mins % 60} min`,
      cls: "bg-red-100 text-red-900",
    };
  }
  if (mins > 30) {
    return {
      label: `Espera: ${mins} min`,
      cls: "bg-amber-100 text-amber-900",
    };
  }
  return {
    label: `Espera: ${mins} min`,
    cls: "bg-surface text-brand-deep",
  };
}

export function ProofsInbox({
  initialProofs,
  ownerWhatsapp,
}: {
  initialProofs: PendingProofRow[];
  ownerWhatsapp: string;
}) {
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
    waLink?: string;
  } | null>(null);
  const [modalProof, setModalProof] = useState<PendingProofRow | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  const cleanOwnerWa = ownerWhatsapp.replace(/\D/g, "");

  function handleConfirm(p: PendingProofRow) {
    setFeedback(null);
    startTransition(async () => {
      const res = await confirmProofAction(p.id);
      const guestDigits = (p.guestPhone ?? "").replace(/\D/g, "");
      const waLink =
        res.ok && guestDigits
          ? `https://wa.me/${guestDigits}?text=${encodeURIComponent(
              `¡Hola ${p.guestFirst}! Confirmamos tu pago de ${formatMoney(p.declaredAmount)} por ${PAYMENT_METHOD_LABELS[p.method]}. Tu reserva ${p.reservationCode} en Hostal La Bombonera está CONFIRMADA.`
            )}`
          : undefined;
      if (res.message) {
        setFeedback({ ok: res.ok, message: res.message, waLink });
      }
    });
  }

  function handleObserve(p: PendingProofRow) {
    setFeedback(null);
    const reason = (reasons[p.id] ?? "").trim();
    startTransition(async () => {
      const res = await observeProofAction(p.id, reason);
      const guestDigits = (p.guestPhone ?? "").replace(/\D/g, "");
      const waLink =
        res.ok && guestDigits
          ? `https://wa.me/${guestDigits}?text=${encodeURIComponent(
              `Hola ${p.guestFirst}, sobre tu reserva ${p.reservationCode}: no pudimos confirmar el pago (${reason}). Por favor contáctanos o envía nuevamente tu comprobante.`
            )}`
          : undefined;
      if (res.message) {
        setFeedback({ ok: res.ok, message: res.message, waLink });
      }
    });
  }

  return (
    <div className="space-y-4">
      {feedback ? (
        <div
          role="status"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <span>{feedback.message}</span>
          {feedback.waLink ? (
            <a
              href={feedback.waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#1A7F4B] px-3 py-1.5 font-semibold text-white hover:bg-[#14653b]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Avisar al huésped por WhatsApp
            </a>
          ) : null}
        </div>
      ) : null}

      {initialProofs.length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-white p-8 text-center text-sm text-text-secondary">
          No hay comprobantes pendientes por verificar.
        </div>
      ) : (
        <div className="space-y-4">
          {initialProofs.map((p) => {
            const wait = getWaitBadge(p.createdAt);
            const isPdf = p.fileMimeType === "application/pdf";
            const fileUrl = `/api/panel/proofs/${p.id}`;
            const ownerMsg = `Hola, ¿te llegó un ${PAYMENT_METHOD_LABELS[p.method]} de ${formatMoney(p.declaredAmount)} de ${p.payerName}, op. ${p.operationNumber ?? "sin n.°"}, enviado hoy a las ${p.paymentTime}? Reserva ${p.reservationCode}`;

            return (
              <article
                key={p.id}
                className="rounded-2xl border border-border-subtle bg-white p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/panel/reservas/${p.reservationId}`}
                        className="font-mono text-sm font-bold text-brand-action hover:underline"
                      >
                        {p.reservationCode}
                      </Link>
                      <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-brand-deep">
                        Hab. {p.roomNumber}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${wait.cls}`}
                      >
                        <Clock className="h-3 w-3" />
                        {wait.label}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-text-primary">
                      Huésped: {p.guestFirst} {p.guestLast} · Pagador:{" "}
                      <strong>{p.payerName}</strong>
                    </p>
                    <p className="text-xs text-text-secondary">
                      Método:{" "}
                      <strong>{PAYMENT_METHOD_LABELS[p.method]}</strong> · Op.:{" "}
                      {p.operationNumber ?? "No indicada"} · Hora pago:{" "}
                      {p.paymentTime}
                    </p>
                  </div>

                  <p className="text-xl font-bold text-brand-action">
                    {formatMoney(p.declaredAmount)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setModalProof(p)}
                    className="group relative flex h-24 w-28 items-center justify-center overflow-hidden rounded-xl border border-border-subtle bg-surface"
                  >
                    {isPdf ? (
                      <div className="flex flex-col items-center text-xs font-semibold text-brand-deep">
                        <FileText className="h-7 w-7 text-brand-action" />
                        <span>Ver PDF</span>
                      </div>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={fileUrl}
                        alt={`Comprobante ${p.reservationCode}`}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <span className="absolute bottom-1 right-1 rounded bg-brand-deep/85 p-1 text-white">
                      <ZoomIn className="h-3 w-3" />
                    </span>
                  </button>

                  <div className="flex flex-1 flex-wrap gap-2">
                    {cleanOwnerWa ? (
                      <a
                        href={`https://wa.me/${cleanOwnerWa}?text=${encodeURIComponent(ownerMsg)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1A7F4B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14653b]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Consultar al propietario
                      </a>
                    ) : (
                      <span className="inline-flex min-h-[42px] items-center rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                        Configura OWNER_WHATSAPP en Ajustes para consultar al
                        propietario
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleConfirm(p)}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white hover:bg-brand-action-hover disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Confirmar pago recibido
                    </button>
                  </div>
                </div>

                {/* Observar pago */}
                <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
                  <input
                    type="text"
                    value={reasons[p.id] ?? ""}
                    onChange={(e) =>
                      setReasons((prev) => ({
                        ...prev,
                        [p.id]: e.target.value,
                      }))
                    }
                    placeholder="Motivo si no llegó o monto distinto..."
                    className="min-h-[38px] flex-1 rounded-lg border border-border-subtle px-3 text-xs"
                  />
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleObserve(p)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Pago no recibido / monto distinto
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Visor en grande con zoom / PDF */}
      {modalProof ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="relative max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-4">
            <div className="mb-3 flex items-center justify-between border-b border-border-subtle pb-2">
              <p className="text-sm font-bold text-brand-deep">
                Comprobante {modalProof.reservationCode} —{" "}
                {formatMoney(modalProof.declaredAmount)}
              </p>
              <button
                type="button"
                onClick={() => setModalProof(null)}
                aria-label="Cerrar visor"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle text-brand-deep"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {modalProof.fileMimeType === "application/pdf" ? (
              <iframe
                src={`/api/panel/proofs/${modalProof.id}`}
                title="Visor de comprobante PDF"
                className="h-[72vh] w-full rounded-lg border border-border-subtle"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/panel/proofs/${modalProof.id}`}
                alt={`Comprobante ${modalProof.reservationCode}`}
                className="mx-auto max-h-[75vh] w-auto rounded-lg object-contain"
              />
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
