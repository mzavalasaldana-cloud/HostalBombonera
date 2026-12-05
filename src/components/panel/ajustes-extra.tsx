"use client";

import { useActionState } from "react";
import type { CampaignVariant } from "@/lib/public-data";
import type { BarSchedule } from "@/lib/store";
import {
  updateBarScheduleAction,
  updateCampaignVariantsAction,
  updateHolidaysAction,
  updatePaymentSettingsAction,
  type ExtraSettingsResult,
} from "@/app/panel/ajustes/extra-actions";

const initialState: ExtraSettingsResult = { ok: false, message: null };

export function ExtraSettingsForms({
  barSchedule,
  holidays,
  campaignVariants,
  paymentSettings,
}: {
  barSchedule: BarSchedule;
  holidays: string[];
  campaignVariants: Record<string, CampaignVariant>;
  paymentSettings: {
    cancellationPolicy: string;
    unpaidCutoffTime: string;
    ownerWhatsapp: string;
    depositNights: number;
  };
}) {
  const [paySetState, paySetAction, paySetPending] = useActionState(
    updatePaymentSettingsAction,
    initialState
  );
  const [barState, barAction, barPending] = useActionState(
    updateBarScheduleAction,
    initialState
  );
  const [holState, holAction, holPending] = useActionState(
    updateHolidaysAction,
    initialState
  );
  const [campState, campAction, campPending] = useActionState(
    updateCampaignVariantsAction,
    initialState
  );

  return (
    <div className="space-y-6">
      {/* Ajustes de pagos y verificación */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-brand-deep">
          Pagos, verificación y políticas de reserva
        </h2>
        {paySetState.message ? (
          <p
            role="status"
            className={`mt-2 text-xs font-semibold ${paySetState.ok ? "text-emerald-800" : "text-red-700"}`}
          >
            {paySetState.message}
          </p>
        ) : null}
        <form action={paySetAction} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-text-secondary">
              Texto de política de cancelación (visible en /reservar)
            </label>
            <input
              name="cancellationPolicy"
              required
              defaultValue={paymentSettings.cancellationPolicy}
              className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-text-secondary">
              Hora límite para reservas sin pago (HH:MM)
            </label>
            <input
              name="unpaidCutoffTime"
              type="time"
              required
              defaultValue={paymentSettings.unpaidCutoffTime}
              className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-text-secondary">
              Noches de adelanto por defecto
            </label>
            <input
              name="depositNights"
              type="number"
              min={1}
              max={10}
              defaultValue={paymentSettings.depositNights}
              className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-text-secondary">
              WhatsApp del propietario (OWNER_WHATSAPP — solo uso interno del panel)
            </label>
            <input
              name="ownerWhatsapp"
              type="text"
              placeholder="Ej. 51999888777"
              defaultValue={paymentSettings.ownerWhatsapp}
              className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={paySetPending}
              className="min-h-[42px] rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
            >
              {paySetPending ? "Guardando..." : "Guardar ajustes de pagos"}
            </button>
          </div>
        </form>
      </section>

      {/* Horario Bar y tienda */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-brand-deep">
          Horario de Bar y tienda
        </h2>
        {barState.message ? (
          <p
            role="status"
            className={`mt-2 text-xs font-semibold ${barState.ok ? "text-emerald-800" : "text-red-700"}`}
          >
            {barState.message}
          </p>
        ) : null}
        <form action={barAction} className="mt-4 flex flex-wrap items-end gap-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-text-secondary">
              Apertura
            </label>
            <input
              name="openTime"
              type="time"
              defaultValue={barSchedule.openTime}
              className="min-h-[42px] rounded-lg border border-border-subtle px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-text-secondary">
              Cierre
            </label>
            <input
              name="closeTime"
              type="time"
              defaultValue={barSchedule.closeTime}
              className="min-h-[42px] rounded-lg border border-border-subtle px-3 text-sm"
            />
          </div>
          <label className="inline-flex min-h-[42px] items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              name="enabled"
              defaultChecked={barSchedule.enabled}
              className="h-4 w-4 accent-brand-action"
            />
            Mostrar horario activo
          </label>
          <button
            type="submit"
            disabled={barPending}
            className="min-h-[42px] rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
          >
            {barPending ? "Guardando..." : "Guardar horario"}
          </button>
        </form>
      </section>

      {/* Feriados nacionales */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-brand-deep">
          Feriados nacionales (plazo Libro de Reclamaciones)
        </h2>
        <p className="mt-1 text-xs text-text-secondary">
          Fechas en formato YYYY-MM-DD separadas por coma o salto de línea.
        </p>
        {holState.message ? (
          <p
            role="status"
            className={`mt-2 text-xs font-semibold ${holState.ok ? "text-emerald-800" : "text-red-700"}`}
          >
            {holState.message}
          </p>
        ) : null}
        <form action={holAction} className="mt-3 space-y-3">
          <textarea
            name="holidays"
            rows={2}
            defaultValue={holidays.join(", ")}
            className="w-full rounded-lg border border-border-subtle p-3 font-mono text-xs"
          />
          <button
            type="submit"
            disabled={holPending}
            className="min-h-[42px] rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
          >
            {holPending ? "Guardando..." : "Guardar feriados"}
          </button>
        </form>
      </section>

      {/* Variantes de campaña utm_campaign */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-brand-deep">
          Mensajes de portada por campaña (utm_campaign)
        </h2>
        {campState.message ? (
          <p
            role="status"
            className={`mt-2 text-xs font-semibold ${campState.ok ? "text-emerald-800" : "text-red-700"}`}
          >
            {campState.message}
          </p>
        ) : null}
        <form action={campAction} className="mt-4 space-y-4">
          {(["cochera", "fiestas", "parejas"] as const).map((key) => {
            const v = campaignVariants[key];
            return (
              <div
                key={key}
                className="grid gap-3 rounded-xl border border-border-subtle bg-surface p-4 sm:grid-cols-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-brand-deep">
                    utm_campaign={key} · Titular
                  </label>
                  <input
                    name={`${key}_title`}
                    defaultValue={v?.title ?? ""}
                    className="min-h-[40px] w-full rounded-lg border border-border-subtle bg-white px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-text-secondary">
                    Subtítulo
                  </label>
                  <input
                    name={`${key}_subtitle`}
                    defaultValue={v?.subtitle ?? ""}
                    className="min-h-[40px] w-full rounded-lg border border-border-subtle bg-white px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-text-secondary">
                    Imagen (/fotos/...)
                  </label>
                  <input
                    name={`${key}_image`}
                    defaultValue={v?.image ?? "/fotos/hero-hostal.jpg"}
                    className="min-h-[40px] w-full rounded-lg border border-border-subtle bg-white px-3 text-xs"
                  />
                </div>
              </div>
            );
          })}
          <button
            type="submit"
            disabled={campPending}
            className="min-h-[42px] rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
          >
            {campPending ? "Guardando..." : "Guardar variantes de campaña"}
          </button>
        </form>
      </section>
    </div>
  );
}
