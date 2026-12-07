"use client";

import { useActionState, useState } from "react";
import { useLocale } from "next-intl";
import { CheckCircle2, FileDown, Gift, Upload } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { prepareProofFileForUpload } from "@/lib/client-image-resize";
import {
  createGiftVoucherAction,
  type VoucherSubmitState,
} from "@/app/regala-una-noche/actions";

const initialState: VoucherSubmitState = { ok: false, message: null };

export function GiftVoucherForm({
  roomTypes,
  conditionsText,
}: {
  roomTypes: Array<{ id: string; name: string; basePrice: number }>;
  conditionsText: string;
}) {
  const isEn = useLocale() === "en";
  const [selectedRtId, setSelectedRtId] = useState(roomTypes[0]?.id ?? "");
  const [nights, setNights] = useState(1);
  const [fileLabel, setFileLabel] = useState<string | null>(null);
  const [fileErr, setFileErr] = useState<string | null>(null);
  const [state, action, isPending] = useActionState(
    createGiftVoucherAction,
    initialState
  );

  const selectedRt =
    roomTypes.find((r) => r.id === selectedRtId) ?? roomTypes[0];
  const totalAmount = (selectedRt?.basePrice ?? 50) * nights;

  if (state.ok && state.code) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
        <h2 className="mt-3 text-xl font-bold text-brand-deep">
          {isEn ? "Gift Voucher Registered!" : "¡Vale de Regalo Registrado!"}
        </h2>
        <p className="mt-2 font-mono text-lg font-bold text-brand-action">
          {state.code}
        </p>
        <p className="mt-2 text-sm text-text-primary">{state.message}</p>
        {state.voucherId ? (
          <a
            href={`/api/vouchers/${state.voucherId}/pdf`}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-action-hover"
          >
            <FileDown className="h-4 w-4" />
            {isEn ? "Download Voucher PDF" : "Descargar Vale en PDF"}
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <form
      action={action}
      className="space-y-5 rounded-2xl border border-border-subtle bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex items-center gap-3 border-b border-border-subtle pb-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-action text-white">
          <Gift className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-brand-deep">
            {isEn ? "Customize your gift voucher" : "Personaliza tu vale"}
          </h2>
          <p className="text-xs text-text-secondary">
            {isEn
              ? "Valid for 180 days · Redeemable online at checkout"
              : "Válido por 180 días · Canjeable al reservar en línea"}
          </p>
        </div>
      </div>

      {state.message ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
        >
          {state.message}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold">
            {isEn ? "Room type *" : "Tipo de habitación *"}
          </label>
          <select
            name="roomTypeId"
            value={selectedRtId}
            onChange={(e) => setSelectedRtId(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
          >
            {roomTypes.map((rt) => (
              <option key={rt.id} value={rt.id}>
                {rt.name} ({formatMoney(rt.basePrice)}/noche)
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">
            {isEn ? "Nights *" : "Noches *"}
          </label>
          <input
            name="nights"
            type="number"
            min="1"
            max="14"
            value={nights}
            onChange={(e) => setNights(Math.max(1, Number(e.target.value) || 1))}
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold">
            {isEn ? "Your name *" : "Tu nombre (comprador) *"}
          </label>
          <input
            name="purchaserName"
            required
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">
            {isEn ? "Your phone *" : "Tu celular *"}
          </label>
          <input
            name="purchaserPhone"
            required
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold">
            {isEn ? "Recipient name *" : "Nombre del agasajado *"}
          </label>
          <input
            name="recipientName"
            required
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">
            {isEn ? "Recipient email (optional)" : "Correo del agasajado (opcional)"}
          </label>
          <input
            name="recipientEmail"
            type="email"
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>
      </div>

      <div className="rounded-xl border border-border-subtle bg-surface p-4 text-sm">
        <div className="flex items-center justify-between font-bold text-brand-deep">
          <span>{isEn ? "Total to pay" : "Total del vale"}</span>
          <span className="text-lg text-brand-action">
            {formatMoney(totalAmount)}
          </span>
        </div>
        <p className="mt-1 text-xs text-text-secondary">
          {isEn
            ? "Yape / Plin or bank transfer."
            : "Yape / Plin o transferencia bancaria."}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold">
            {isEn ? "Payment method *" : "Método de pago *"}
          </label>
          <select
            name="paymentMethod"
            defaultValue="yape"
            className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
          >
            <option value="yape">Yape</option>
            <option value="plin">Plin</option>
            <option value="transferencia">Transferencia bancaria</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">
            {isEn ? "Payer name on proof *" : "Nombre en el Yape/Plin *"}
          </label>
          <input
            name="payerName"
            required
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold">
          {isEn ? "Payment proof (JPG/PNG/WEBP/PDF) *" : "Captura de pago (JPG/PNG/WEBP/PDF) *"}
        </label>
        <label className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-brand-action bg-surface px-4 text-xs font-semibold text-brand-action">
          <Upload className="h-4 w-4" />
          <span>{fileLabel ?? (isEn ? "Select proof file" : "Subir captura")}</span>
          <input
            name="proofFile"
            type="file"
            required
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="sr-only"
            onChange={async (e) => {
              setFileErr(null);
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                await prepareProofFileForUpload(f, 1600);
                setFileLabel(f.name);
              } catch (err) {
                setFileErr(err instanceof Error ? err.message : "Archivo inválido");
                e.target.value = "";
              }
            }}
          />
        </label>
        {fileErr ? (
          <p className="mt-1 text-xs font-semibold text-red-700">{fileErr}</p>
        ) : null}
      </div>

      <div className="rounded-xl border border-border-subtle bg-surface p-3 text-[11px] text-text-secondary">
        <strong className="text-brand-deep">
          {isEn ? "Terms & conditions:" : "Condiciones del vale:"}
        </strong>{" "}
        {conditionsText}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="min-h-[48px] w-full rounded-xl bg-brand-action px-5 py-3 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
      >
        {isPending
          ? isEn
            ? "Submitting..."
            : "Enviando..."
          : isEn
            ? "Buy gift voucher"
            : "Solicitar vale de regalo"}
      </button>
    </form>
  );
}
