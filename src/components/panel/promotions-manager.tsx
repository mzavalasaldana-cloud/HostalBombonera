"use client";

import { useActionState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import type { PublicPromotion } from "@/lib/promotions";
import {
  deletePromotionAction,
  savePromotionAction,
  type PromoActionResult,
} from "@/app/panel/promociones/actions";

const initialState: PromoActionResult = { ok: false, message: null };

export function PromotionsManager({
  initialPromos,
}: {
  initialPromos: PublicPromotion[];
}) {
  const [state, formAction, isPending] = useActionState(
    savePromotionAction,
    initialState
  );
  const [isDeleting, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-brand-deep">
          Nueva promoción programada
        </h2>

        {state.message ? (
          <div
            role="status"
            className={`mt-3 rounded-lg border px-3 py-2 text-xs font-medium ${
              state.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {state.message}
          </div>
        ) : null}

        <form action={formAction} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-text-primary">
                Título *
              </label>
              <input
                name="title"
                required
                placeholder="Ej. Promoción fin de semana"
                className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-text-primary">
                Enlace destino
              </label>
              <input
                name="link"
                defaultValue="/reservar"
                className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-text-primary">
              Texto del banner *
            </label>
            <input
              name="text"
              required
              placeholder="Ej. Reserva directo con cochera gratis incluida."
              className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-text-primary">
                Inicio *
              </label>
              <input
                name="startsAt"
                type="date"
                required
                className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-text-primary">
                Fin *
              </label>
              <input
                name="endsAt"
                type="date"
                required
                className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-text-primary">
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked
                  className="h-4 w-4 accent-brand-action"
                />
                Activa
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="min-h-[44px] rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
          >
            {isPending ? "Guardando..." : "Guardar promoción"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-brand-deep">
          Promociones registradas ({initialPromos.length})
        </h2>

        {initialPromos.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">
            No hay promociones registradas.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-border-subtle">
            {initialPromos.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="text-sm font-bold text-brand-deep">{p.title}</p>
                  <p className="text-xs text-text-primary">{p.text}</p>
                  <p className="mt-0.5 text-[11px] text-text-secondary">
                    Vigencia: {p.startsAt} al {p.endsAt} ·{" "}
                    {p.active ? "Activa" : "Inactiva"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() =>
                    startTransition(async () => {
                      await deletePromotionAction(p.id);
                    })
                  }
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-red-200 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Eliminar
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
