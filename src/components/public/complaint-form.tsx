"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import {
  submitComplaintAction,
  type ComplaintActionState,
} from "@/app/libro-de-reclamaciones/actions";

const initialState: ComplaintActionState = { ok: false, error: null };

export function ComplaintForm() {
  const [state, formAction, isPending] = useActionState(
    submitComplaintAction,
    initialState
  );

  if (state.ok && state.receipt) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-emerald-950"
      >
        <div className="flex items-center gap-2 text-lg font-bold">
          <CheckCircle2 className="h-5 w-5 text-emerald-700" />
          Hoja de Reclamación registrada
        </div>
        <p className="mt-2 text-sm">
          Código de constancia: <strong>{state.receipt.code}</strong>
        </p>
        <p className="mt-1 text-sm">
          Fecha y hora de registro (Lima):{" "}
          <strong>{state.receipt.registeredAt}</strong>
        </p>
        <p className="mt-1 text-sm">
          Consumidor: <strong>{state.receipt.consumerName}</strong> · Tipo:{" "}
          <strong className="uppercase">{state.receipt.type}</strong>
        </p>
        <p className="mt-3 text-xs text-emerald-900">
          Conserva este código. El establecimiento responderá dentro del plazo
          legal establecido conforme al Código de Protección y Defensa del
          Consumidor.
        </p>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      className="space-y-5 rounded-2xl border border-border-subtle bg-white p-6 shadow-xs"
    >
      {state.error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{state.error}</span>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="type"
            className="mb-1 block text-xs font-semibold text-text-secondary"
          >
            Tipo *
          </label>
          <select
            id="type"
            name="type"
            defaultValue="reclamo"
            className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
          >
            <option value="reclamo">
              Reclamo (disconformidad relacionada al servicio)
            </option>
            <option value="queja">
              Queja (malestar respecto a la atención)
            </option>
          </select>
        </div>

        <div>
          <label
            htmlFor="incidentDate"
            className="mb-1 block text-xs font-semibold text-text-secondary"
          >
            Fecha del incidente *
          </label>
          <input
            id="incidentDate"
            name="incidentDate"
            type="date"
            required
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="consumerName"
            className="mb-1 block text-xs font-semibold text-text-secondary"
          >
            Nombre completo del consumidor *
          </label>
          <input
            id="consumerName"
            name="consumerName"
            type="text"
            required
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div>
          <label
            htmlFor="docType"
            className="mb-1 block text-xs font-semibold text-text-secondary"
          >
            Tipo de documento *
          </label>
          <select
            id="docType"
            name="docType"
            defaultValue="DNI"
            className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
          >
            <option value="DNI">DNI</option>
            <option value="CE">Carnet de Extranjería</option>
            <option value="PAS">Pasaporte</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="docNumber"
            className="mb-1 block text-xs font-semibold text-text-secondary"
          >
            Número de documento *
          </label>
          <input
            id="docNumber"
            name="docNumber"
            type="text"
            required
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div>
          <label
            htmlFor="phone"
            className="mb-1 block text-xs font-semibold text-text-secondary"
          >
            Teléfono / Celular *
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            required
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-1 block text-xs font-semibold text-text-secondary"
          >
            Correo electrónico (opcional)
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="address"
            className="mb-1 block text-xs font-semibold text-text-secondary"
          >
            Domicilio (opcional)
          </label>
          <input
            id="address"
            name="address"
            type="text"
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="serviceDetail"
            className="mb-1 block text-xs font-semibold text-text-secondary"
          >
            Servicio contratado / código de reserva *
          </label>
          <input
            id="serviceDetail"
            name="serviceDetail"
            type="text"
            required
            placeholder="Ej. Alojamiento Habitación Matrimonial - Reserva LB-..."
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="description"
            className="mb-1 block text-xs font-semibold text-text-secondary"
          >
            Detalle de la reclamación *
          </label>
          <textarea
            id="description"
            name="description"
            required
            rows={4}
            className="w-full rounded-lg border border-border-subtle px-3 py-2 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="request"
            className="mb-1 block text-xs font-semibold text-text-secondary"
          >
            Pedido del consumidor *
          </label>
          <textarea
            id="request"
            name="request"
            required
            rows={2}
            className="w-full rounded-lg border border-border-subtle px-3 py-2 text-sm outline-none focus:border-brand-action"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="min-h-[48px] rounded-lg bg-brand-action px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
      >
        {isPending ? "Registrando..." : "Enviar hoja de reclamación"}
      </button>
    </form>
  );
}
