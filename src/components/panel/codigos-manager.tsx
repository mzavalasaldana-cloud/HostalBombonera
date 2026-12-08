"use client";

import { useActionState, useTransition } from "react";
import { CheckCircle2, Tag } from "lucide-react";
import { formatMoney } from "@/lib/money";
import {
  savePromoCodeAction,
  togglePromoCodeAction,
  type PromoCodeActionResult,
} from "@/app/panel/codigos/actions";

export interface PromoCodeRow {
  id: string;
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  startsAt: string;
  endsAt: string;
  maxUses: number | null;
  usesCount: number;
  campaign: string | null;
  active: boolean;
  revenueGenerated: number;
}

const initialState: PromoCodeActionResult = { ok: false, message: null };

export function CodigosManager({
  codes,
  todayISO,
}: {
  codes: PromoCodeRow[];
  todayISO: string;
}) {
  const [state, action, isPending] = useActionState(
    savePromoCodeAction,
    initialState
  );
  const [toggling, startToggle] = useTransition();

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-lg font-bold text-brand-deep">
          <Tag className="h-5 w-5 text-brand-action" />
          Nuevo código promocional
        </h2>

        <form action={action} className="mt-4 space-y-4">
          {state.message ? (
            <div
              role="status"
              className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                state.ok
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {state.message}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="promo-code-input" className="mb-1 block text-xs font-semibold">Código *</label>
              <input
                id="promo-code-input"
                name="code"
                required
                placeholder="CHEPEN10"
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 font-mono text-sm uppercase"
              />
            </div>
            <div>
              <label htmlFor="promo-discount-type" className="mb-1 block text-xs font-semibold">Tipo *</label>
              <select
                id="promo-discount-type"
                name="discountType"
                defaultValue="percent"
                className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
              >
                <option value="percent">Porcentaje (%)</option>
                <option value="fixed">Monto fijo (S/)</option>
              </select>
            </div>
            <div>
              <label htmlFor="promo-discount-value" className="mb-1 block text-xs font-semibold">Valor *</label>
              <input
                id="promo-discount-value"
                name="discountValue"
                type="number"
                step="0.5"
                min="1"
                required
                defaultValue="10"
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="promo-max-uses" className="mb-1 block text-xs font-semibold">
                Usos máximos
              </label>
              <input
                id="promo-max-uses"
                name="maxUses"
                type="number"
                min="1"
                placeholder="Ilimitado"
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="promo-starts-at" className="mb-1 block text-xs font-semibold">Válido desde *</label>
              <input
                id="promo-starts-at"
                name="startsAt"
                type="date"
                required
                defaultValue={todayISO}
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="promo-ends-at" className="mb-1 block text-xs font-semibold">Válido hasta *</label>
              <input
                id="promo-ends-at"
                name="endsAt"
                type="date"
                required
                defaultValue={todayISO}
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="promo-campaign" className="mb-1 block text-xs font-semibold">Campaña</label>
              <input
                id="promo-campaign"
                name="campaign"
                placeholder="facebook_chepen"
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              name="active"
              defaultChecked
              className="h-4 w-4 accent-brand-action"
            />
            Activo inmediatamente
          </label>

          <div>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isPending ? "Guardando..." : "Crear código"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-brand-deep">
          Reporte de usos e ingresos por código ({codes.length})
        </h2>
        {codes.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">
            Aún no hay códigos promocionales creados.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-text-secondary">
                  <th className="py-2 pr-3">Código</th>
                  <th className="py-2 pr-3">Descuento</th>
                  <th className="py-2 pr-3">Vigencia</th>
                  <th className="py-2 pr-3">Usos</th>
                  <th className="py-2 pr-3">Ingresos</th>
                  <th className="py-2">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {codes.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-brand-deep">
                      {c.code}
                    </td>
                    <td className="py-2.5 pr-3">
                      {c.discountType === "percent"
                        ? `${c.discountValue}%`
                        : formatMoney(c.discountValue)}
                    </td>
                    <td className="py-2.5 pr-3">
                      {c.startsAt} → {c.endsAt}
                    </td>
                    <td className="py-2.5 pr-3">
                      {c.usesCount}
                      {c.maxUses ? ` / ${c.maxUses}` : ""}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-brand-action">
                      {formatMoney(c.revenueGenerated)}
                    </td>
                    <td className="py-2.5">
                      <button
                        type="button"
                        disabled={toggling}
                        onClick={() =>
                          startToggle(() => {
                            void togglePromoCodeAction(c.id, !c.active);
                          })
                        }
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          c.active
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {c.active ? "Activo" : "Inactivo"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
