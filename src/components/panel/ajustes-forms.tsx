"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Save, Target } from "lucide-react";
import {
  updateHostelConfigAction,
  updateKpiGoalsAction,
  type AjustesFeedback,
} from "@/app/panel/ajustes/actions";
import type { KpiGoals } from "@/lib/kpi";

const initialState: AjustesFeedback = { ok: false, message: null };

function Banner({ state }: { state: AjustesFeedback }) {
  if (!state.message) return null;
  return (
    <div
      role="alert"
      className={`mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
        state.ok
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : "border-red-200 bg-red-50 text-red-800"
      }`}
    >
      {state.ok ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
      ) : (
        <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
      )}
      <span>{state.message}</span>
    </div>
  );
}

export function KpiGoalsForm({ goals }: { goals: KpiGoals }) {
  const [state, formAction, isPending] = useActionState(
    updateKpiGoalsAction,
    initialState
  );

  return (
    <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
      <h2 className="flex items-center gap-2 text-base font-bold text-brand-deep">
        <Target className="h-4 w-4 text-brand-deep" />
        Metas de KPI (Semáforo)
      </h2>
      <p className="mt-1 text-xs text-text-secondary">
        Verde ≥ meta · Ámbar ≥ 80 % de la meta · Rojo &lt; 80 % (regla
        invertida en Cancelaciones / No Show).
      </p>

      <form action={formAction} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="occupancyPct"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Ocupación meta (%)
          </label>
          <input
            id="occupancyPct"
            name="occupancyPct"
            type="number"
            step="0.1"
            defaultValue={goals.occupancyPct}
            required
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="digitalReservationsPct"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Reservas digitales meta (%)
          </label>
          <input
            id="digitalReservationsPct"
            name="digitalReservationsPct"
            type="number"
            step="0.1"
            defaultValue={goals.digitalReservationsPct}
            required
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="waConversionPct"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Conversión WhatsApp meta (%)
          </label>
          <input
            id="waConversionPct"
            name="waConversionPct"
            type="number"
            step="0.1"
            defaultValue={goals.waConversionPct}
            required
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="botResolvedPct"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Resueltas por bot sin derivar (%)
          </label>
          <input
            id="botResolvedPct"
            name="botResolvedPct"
            type="number"
            step="0.1"
            defaultValue={goals.botResolvedPct}
            required
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="cancelNoShowMaxPct"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Máx. Cancelaciones / No show (%)
          </label>
          <input
            id="cancelNoShowMaxPct"
            name="cancelNoShowMaxPct"
            type="number"
            step="0.1"
            defaultValue={goals.cancelNoShowMaxPct}
            required
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="repeatRatePct"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Tasa de recompra meta (%)
          </label>
          <input
            id="repeatRatePct"
            name="repeatRatePct"
            type="number"
            step="0.1"
            defaultValue={goals.repeatRatePct}
            required
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="optInContacts"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Contactos con opt-in meta
          </label>
          <input
            id="optInContacts"
            name="optInContacts"
            type="number"
            defaultValue={goals.optInContacts}
            required
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {isPending ? "Guardando..." : "Guardar metas KPI"}
          </button>
        </div>
      </form>
      <Banner state={state} />
    </section>
  );
}

export function HostelConfigForm({
  info,
  policies,
  matPrice,
  dobPrice,
}: {
  info: {
    name: string;
    legalName: string;
    slogan: string;
    address: string;
    fiscalAddress: string;
    phone: string;
    email: string;
    ruc: string;
    lat: string;
    lng: string;
  };
  policies: {
    checkInTime: string;
    checkOutTime: string;
    freeCancellationHours: number;
    depositRuleType: "first_night" | "fixed" | "percent";
    depositRuleValue: number;
    loyaltyEnabled: boolean;
  };
  matPrice: number;
  dobPrice: number;
}) {
  const [state, formAction, isPending] = useActionState(
    updateHostelConfigAction,
    initialState
  );

  return (
    <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
      <h2 className="text-base font-bold text-brand-deep">
        Datos del hostal, horarios y tarifas
      </h2>
      <form action={formAction} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label
            htmlFor="name"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Nombre del hostal
          </label>
          <input
            id="name"
            name="name"
            type="text"
            defaultValue={info.name}
            required
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="slogan"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Lema
          </label>
          <input
            id="slogan"
            name="slogan"
            type="text"
            defaultValue={info.slogan}
            required
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="address"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Dirección
          </label>
          <input
            id="address"
            name="address"
            type="text"
            defaultValue={info.address}
            required
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="phone"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Teléfono / WhatsApp
          </label>
          <input
            id="phone"
            name="phone"
            type="text"
            defaultValue={info.phone}
            required
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="legalName"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Razón social (opcional)
          </label>
          <input
            id="legalName"
            name="legalName"
            type="text"
            defaultValue={info.legalName}
            placeholder="Dejar vacío para ocultar"
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="ruc"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            RUC (opcional)
          </label>
          <input
            id="ruc"
            name="ruc"
            type="text"
            defaultValue={info.ruc}
            placeholder="Dejar vacío para ocultar"
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="fiscalAddress"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Dirección fiscal (opcional)
          </label>
          <input
            id="fiscalAddress"
            name="fiscalAddress"
            type="text"
            defaultValue={info.fiscalAddress}
            placeholder="Dejar vacío para usar dirección principal"
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Correo electrónico (opcional)
          </label>
          <input
            id="email"
            name="email"
            type="email"
            defaultValue={info.email}
            placeholder="Dejar vacío para ocultar"
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="lat"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Latitud (opcional, Perú -19 a 0)
          </label>
          <input
            id="lat"
            name="lat"
            type="text"
            inputMode="decimal"
            defaultValue={info.lat}
            placeholder="Vacío = mapa estándar"
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="lng"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Longitud (opcional, Perú -82 a -68)
          </label>
          <input
            id="lng"
            name="lng"
            type="text"
            inputMode="decimal"
            defaultValue={info.lng}
            placeholder="Vacío = mapa estándar"
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="checkInTime"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Hora Check-in (opcional)
          </label>
          <input
            id="checkInTime"
            name="checkInTime"
            type="text"
            defaultValue={policies.checkInTime}
            placeholder="Ej. 13:00 (vacío para ocultar)"
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="checkOutTime"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Hora Check-out (opcional)
          </label>
          <input
            id="checkOutTime"
            name="checkOutTime"
            type="text"
            defaultValue={policies.checkOutTime}
            placeholder="Ej. 12:00 (vacío para ocultar)"
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="freeCancellationHours"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Cancelación gratuita (horas antes)
          </label>
          <input
            id="freeCancellationHours"
            name="freeCancellationHours"
            type="number"
            defaultValue={policies.freeCancellationHours}
            required
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="matPrice"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Tarifa Matrimonial (S/)
          </label>
          <input
            id="matPrice"
            name="matPrice"
            type="number"
            step="0.01"
            defaultValue={matPrice}
            required
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="dobPrice"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Tarifa Doble (S/)
          </label>
          <input
            id="dobPrice"
            name="dobPrice"
            type="number"
            step="0.01"
            defaultValue={dobPrice}
            required
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="depositRuleType"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Regla de adelanto
          </label>
          <select
            id="depositRuleType"
            name="depositRuleType"
            defaultValue={policies.depositRuleType}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
          >
            <option value="first_night">Primera noche (por defecto)</option>
            <option value="fixed">Monto fijo (S/)</option>
            <option value="percent">Porcentaje del total (%)</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="depositRuleValue"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Valor adelanto (S/ o %)
          </label>
          <input
            id="depositRuleValue"
            name="depositRuleValue"
            type="number"
            step="0.01"
            min="0"
            defaultValue={policies.depositRuleValue}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <label className="flex min-h-[42px] items-center gap-2 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs font-medium text-text-primary sm:col-span-2 lg:col-span-3">
          <input
            type="checkbox"
            name="loyaltyEnabled"
            defaultChecked={policies.loyaltyEnabled}
            className="h-4 w-4 accent-brand-action"
          />
          Programa de cliente frecuente (mostrar beneficio de noche de descuento en confirmación)
        </label>

        <div className="sm:col-span-2 lg:col-span-3">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {isPending ? "Guardando..." : "Guardar datos y tarifas"}
          </button>
        </div>
      </form>
      <Banner state={state} />
    </section>
  );
}
