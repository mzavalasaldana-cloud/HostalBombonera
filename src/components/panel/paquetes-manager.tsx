"use client";

import { useActionState, useTransition } from "react";
import { CheckCircle2, Package } from "lucide-react";
import { formatMoney } from "@/lib/money";
import {
  savePackageAction,
  togglePackageAction,
  type PackageActionResult,
} from "@/app/panel/paquetes/actions";

const initialState: PackageActionResult = { ok: false, message: null };

export function PaquetesManager({
  roomTypes,
  packagesList,
  todayISO,
}: {
  roomTypes: Array<{ id: string; name: string; basePrice: number }>;
  packagesList: Array<{
    id: string;
    name: string;
    roomTypeName: string;
    nights: number;
    normalPrice: number;
    packagePrice: number;
    startsAt: string;
    endsAt: string;
    active: boolean;
    includedLabel: string;
  }>;
  todayISO: string;
}) {
  const [state, action, isPending] = useActionState(
    savePackageAction,
    initialState
  );
  const [toggling, startToggle] = useTransition();

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-lg font-bold text-brand-deep">
          <Package className="h-5 w-5 text-brand-action" />
          Nuevo paquete promocional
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

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="pkg-field-1" className="mb-1 block text-xs font-semibold">Nombre *</label>
              <input id="pkg-field-1"
                name="name"
                required
                placeholder="Escapada Romántica 2 noches"
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pkg-field-2" className="mb-1 block text-xs font-semibold">
                Tipo de habitación *
              </label>
              <select id="pkg-field-2"
                name="roomTypeId"
                className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
              >
                {roomTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.name} ({formatMoney(rt.basePrice)}/noche)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pkg-field-3" className="mb-1 block text-xs font-semibold">Noches *</label>
              <input id="pkg-field-3"
                name="nights"
                type="number"
                min="1"
                max="30"
                defaultValue="2"
                required
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="pkg-field-4" className="mb-1 block text-xs font-semibold">
                Precio paquete (S/) *
              </label>
              <input id="pkg-field-4"
                name="packagePrice"
                type="number"
                step="0.5"
                min="1"
                defaultValue="90"
                required
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pkg-field-5" className="mb-1 block text-xs font-semibold">
                Productos incluidos
              </label>
              <input id="pkg-field-5"
                name="includedProductLabel"
                placeholder="Ej. Vino tinto + snacks"
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pkg-field-6" className="mb-1 block text-xs font-semibold">Desde *</label>
              <input id="pkg-field-6"
                name="startsAt"
                type="date"
                required
                defaultValue={todayISO}
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pkg-field-7" className="mb-1 block text-xs font-semibold">Hasta *</label>
              <input id="pkg-field-7"
                name="endsAt"
                type="date"
                required
                defaultValue={todayISO}
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pkg-field-8" className="mb-1 block text-xs font-semibold">Descripción</label>
            <textarea id="pkg-field-8"
              name="description"
              rows={2}
              placeholder="Incluye cochera gratis, check-out tardío o productos seleccionados..."
              className="w-full rounded-lg border border-border-subtle p-3 text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              name="active"
              defaultChecked
              className="h-4 w-4 accent-brand-action"
            />
            Activo en web
          </label>

          <div>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isPending ? "Guardando..." : "Crear paquete"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-brand-deep">
          Paquetes registrados ({packagesList.length})
        </h2>
        {packagesList.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">
            Aún no hay paquetes configurados.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-border-subtle text-xs">
            {packagesList.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="text-sm font-bold text-brand-deep">{p.name}</p>
                  <p className="text-text-secondary">
                    {p.roomTypeName} · {p.nights} noche(s)
                    {p.includedLabel ? ` · ${p.includedLabel}` : ""} · Normal{" "}
                    <span className="line-through">
                      {formatMoney(p.normalPrice)}
                    </span>{" "}
                    → <strong className="text-brand-action">{formatMoney(p.packagePrice)}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={toggling}
                  onClick={() =>
                    startToggle(() => {
                      void togglePackageAction(p.id, !p.active);
                    })
                  }
                  className={`rounded-full px-3 py-1 font-bold ${
                    p.active
                      ? "bg-emerald-100 text-emerald-900"
                      : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {p.active ? "Activo" : "Inactivo"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
