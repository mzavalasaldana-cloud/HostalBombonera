"use client";

import { useActionState } from "react";
import { useLocale } from "next-intl";
import { AlertCircle, ShieldCheck } from "lucide-react";
import {
  verifyWebBookingPhoneAction,
  type PublicBookingFeedback,
} from "@/app/reservar/actions";

const initialState: PublicBookingFeedback = { ok: false, error: null };

export function VerifyBookingPhoneCard({
  code,
  redirectTo = "confirmacion",
}: {
  code?: string;
  redirectTo?: "confirmacion" | "step3" | "step4" | "mi_reserva";
}) {
  const isEn = useLocale() === "en";
  const [state, formAction, isPending] = useActionState(
    verifyWebBookingPhoneAction,
    initialState
  );
  const trimmedCode = code?.trim() ?? "";

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-border-subtle bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-action/10 text-brand-action">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
            {isEn ? "Security verification" : "Verificación de seguridad"}
          </p>
          <h1 className="text-xl font-bold text-brand-deep">
            {trimmedCode
              ? `${isEn ? "Booking" : "Reserva"} ${trimmedCode}`
              : isEn
                ? "Check your booking"
                : "Consultar tu reserva"}
          </h1>
        </div>
      </div>

      <p className="mt-4 text-sm text-text-primary">
        {isEn ? (
          <>
            To protect your personal data and show your booking details, enter{" "}
            {trimmedCode ? "" : "your booking code and "}the{" "}
            <strong>last 4 digits of the phone number</strong> used when booking.
          </>
        ) : (
          <>
            Para proteger tus datos personales y mostrar el resumen de tu
            reserva, ingresa {trimmedCode ? "" : "tu código de reserva y "}los{" "}
            <strong>últimos 4 dígitos del celular</strong> registrado al
            reservar.
          </>
        )}
      </p>

      {state.error ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{state.error}</span>
        </div>
      ) : null}

      <form action={formAction} className="mt-5 space-y-4">
        <input type="hidden" name="redirectTo" value={redirectTo} />
        {trimmedCode ? (
          <input type="hidden" name="code" value={trimmedCode} />
        ) : (
          <div>
            <label
              htmlFor="bookingCodeInput"
              className="mb-1 block text-xs font-semibold text-text-secondary"
            >
              {isEn ? "Booking code *" : "Código de reserva *"}
            </label>
            <input
              id="bookingCodeInput"
              name="code"
              type="text"
              required
              placeholder={isEn ? "e.g. LB-7K3Q9M2P" : "Ej. LB-7K3Q9M2P"}
              className="min-h-[46px] w-full rounded-lg border border-border-subtle px-3 font-mono text-sm uppercase outline-none focus:border-brand-action"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="phoneLast4"
            className="mb-1 block text-xs font-semibold text-text-secondary"
          >
            {isEn
              ? "Last 4 digits of your phone *"
              : "Últimos 4 dígitos de tu celular *"}
          </label>
          <input
            id="phoneLast4"
            name="phoneLast4"
            type="text"
            inputMode="numeric"
            pattern="\d{4}"
            maxLength={4}
            required
            placeholder="Ej. 9277"
            className="min-h-[46px] w-full rounded-lg border border-border-subtle px-3 text-center font-mono text-lg tracking-widest outline-none focus:border-brand-action"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-brand-action px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-action-hover disabled:opacity-60"
        >
          {isPending ? "Verificando..." : "Verificar y ver reserva"}
        </button>
      </form>
    </div>
  );
}
