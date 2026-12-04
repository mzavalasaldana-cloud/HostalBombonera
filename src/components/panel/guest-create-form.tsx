"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, UserPlus } from "lucide-react";
import {
  createGuestAction,
  type GuestActionFeedback,
} from "@/app/panel/huespedes/actions";

const initialState: GuestActionFeedback = { ok: false, message: null };

export function GuestCreateForm() {
  const [state, formAction, isPending] = useActionState(
    createGuestAction,
    initialState
  );

  return (
    <form
      action={formAction}
      className="space-y-5 rounded-xl border border-border-subtle bg-white p-6 shadow-xs"
    >
      {state.message && !state.ok ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{state.message}</span>
          </div>
          {state.existingGuestId ? (
            <div className="mt-2.5">
              <Link
                href={`/panel/huespedes/${state.existingGuestId}`}
                className="inline-flex items-center gap-1 rounded-lg bg-brand-action px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-action-hover"
              >
                Abrir ficha del huésped existente
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="firstName"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Nombre *
          </label>
          <input
            id="firstName"
            name="firstName"
            type="text"
            required
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div>
          <label
            htmlFor="lastName"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Apellido *
          </label>
          <input
            id="lastName"
            name="lastName"
            type="text"
            required
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div>
          <label
            htmlFor="phone"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Celular (evita duplicados automáticamente)
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            placeholder="906849277 o +51906849277"
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Correo electrónico
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div>
          <label
            htmlFor="docType"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Tipo de documento
          </label>
          <select
            id="docType"
            name="docType"
            defaultValue=""
            className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
          >
            <option value="">Opcional</option>
            <option value="DNI">DNI</option>
            <option value="CE">Carnet de Extranjería</option>
            <option value="PAS">Pasaporte</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="docNumber"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Número de documento
          </label>
          <input
            id="docNumber"
            name="docNumber"
            type="text"
            className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div>
          <label
            htmlFor="segment"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Segmento
          </label>
          <select
            id="segment"
            name="segment"
            defaultValue="trabajo"
            className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
          >
            <option value="trabajo">Trabajo</option>
            <option value="pareja">Pareja</option>
            <option value="familia">Familia</option>
            <option value="turismo">Turismo</option>
            <option value="otro">Otro</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="sourceChannel"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Canal de origen
          </label>
          <select
            id="sourceChannel"
            name="sourceChannel"
            defaultValue="recepcion"
            className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
          >
            <option value="recepcion">Recepción</option>
            <option value="telefono">Teléfono</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="web">Web</option>
            <option value="facebook">Facebook</option>
            <option value="instagram">Instagram</option>
            <option value="tiktok">TikTok</option>
            <option value="google">Google</option>
            <option value="booking">Booking</option>
            <option value="otro">Otro</option>
          </select>
        </div>
      </div>

      {/* Casilla de promociones sin premarcar (Ley N.° 29733 - SPEC §6.8) */}
      <label className="flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-lg border border-border-subtle bg-surface p-3 text-xs text-text-primary">
        <input
          type="checkbox"
          name="promoOptIn"
          defaultChecked={false}
          className="mt-0.5 h-4 w-4 accent-brand-action"
        />
        <span>
          El huésped autoriza recibir promociones del Hostal La Bombonera por
          WhatsApp (máx. 2 al mes, puede responder «BAJA» en cualquier momento).
        </span>
      </label>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
        >
          <UserPlus className="h-4 w-4" />
          {isPending ? "Guardando..." : "Registrar huésped"}
        </button>
      </div>
    </form>
  );
}
