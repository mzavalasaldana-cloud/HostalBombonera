"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Save, ShieldCheck, ShieldOff } from "lucide-react";
import {
  grantPromoConsentAction,
  revokePromoConsentAction,
  updateGuestAction,
  type GuestActionFeedback,
} from "@/app/panel/huespedes/actions";
import type { Channel, DocType, GuestSegment } from "@/db/schema";

const initialState: GuestActionFeedback = { ok: false, message: null };

function Feedback({ state }: { state: GuestActionFeedback }) {
  if (!state.message) return null;
  return (
    <div
      role="alert"
      className={`mt-3 rounded-lg border px-3 py-2.5 text-xs ${
        state.ok
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : "border-red-200 bg-red-50 text-red-800"
      }`}
    >
      <div className="flex items-start gap-2">
        {state.ok ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
        ) : (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
        )}
        <span>{state.message}</span>
      </div>
      {state.existingGuestId ? (
        <Link
          href={`/panel/huespedes/${state.existingGuestId}`}
          className="mt-1.5 inline-block font-semibold text-brand-action underline"
        >
          Ver ficha del otro huésped →
        </Link>
      ) : null}
    </div>
  );
}

export function GuestEditForm({
  guest,
}: {
  guest: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    email: string | null;
    docType: DocType | null;
    docNumber: string | null;
    segment: GuestSegment;
    sourceChannel: Channel;
  };
}) {
  const [state, formAction, isPending] = useActionState(
    updateGuestAction,
    initialState
  );

  return (
    <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
      <h2 className="text-base font-semibold text-brand-deep">
        Datos del huésped (editables)
      </h2>
      <form action={formAction} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <input type="hidden" name="guestId" value={guest.id} />

        <div>
          <label
            htmlFor="edit-firstName"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Nombre *
          </label>
          <input
            id="edit-firstName"
            name="firstName"
            type="text"
            required
            defaultValue={guest.firstName}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div>
          <label
            htmlFor="edit-lastName"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Apellido *
          </label>
          <input
            id="edit-lastName"
            name="lastName"
            type="text"
            required
            defaultValue={guest.lastName}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div>
          <label
            htmlFor="edit-phone"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Celular
          </label>
          <input
            id="edit-phone"
            name="phone"
            type="tel"
            defaultValue={guest.phone ?? ""}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div>
          <label
            htmlFor="edit-email"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Correo
          </label>
          <input
            id="edit-email"
            name="email"
            type="email"
            defaultValue={guest.email ?? ""}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div>
          <label
            htmlFor="edit-docType"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Tipo documento
          </label>
          <select
            id="edit-docType"
            name="docType"
            defaultValue={guest.docType ?? ""}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
          >
            <option value="">Sin especificar</option>
            <option value="DNI">DNI</option>
            <option value="CE">Carnet de Extranjería</option>
            <option value="PAS">Pasaporte</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="edit-docNumber"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            N.° documento
          </label>
          <input
            id="edit-docNumber"
            name="docNumber"
            type="text"
            defaultValue={guest.docNumber ?? ""}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div>
          <label
            htmlFor="edit-segment"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Segmento
          </label>
          <select
            id="edit-segment"
            name="segment"
            defaultValue={guest.segment}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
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
            htmlFor="edit-sourceChannel"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Canal de origen
          </label>
          <select
            id="edit-sourceChannel"
            name="sourceChannel"
            defaultValue={guest.sourceChannel}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
          >
            <option value="web">Web</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="recepcion">Recepción</option>
            <option value="telefono">Teléfono</option>
            <option value="facebook">Facebook</option>
            <option value="instagram">Instagram</option>
            <option value="tiktok">TikTok</option>
            <option value="google">Google</option>
            <option value="booking">Booking</option>
            <option value="otro">Otro</option>
          </select>
        </div>

        <div className="sm:col-span-2 lg:col-span-4">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {isPending ? "Guardando..." : "Guardar cambios"}
          </button>
        </div>
      </form>
      <Feedback state={state} />
    </section>
  );
}

export function PromoConsentToggle({
  guestId,
  hasActivePromo,
}: {
  guestId: string;
  hasActivePromo: boolean;
}) {
  const [grantState, grantAction, grantPending] = useActionState(
    grantPromoConsentAction,
    initialState
  );
  const [revokeState, revokeAction, revokePending] = useActionState(
    revokePromoConsentAction,
    initialState
  );

  return (
    <div className="mt-4">
      {hasActivePromo ? (
        <form action={revokeAction}>
          <input type="hidden" name="guestId" value={guestId} />
          <button
            type="submit"
            disabled={revokePending}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-60"
          >
            <ShieldOff className="h-4 w-4" />
            {revokePending
              ? "Revocando..."
              : "Revocar consentimiento de promociones"}
          </button>
        </form>
      ) : (
        <form action={grantAction}>
          <input type="hidden" name="guestId" value={guestId} />
          <button
            type="submit"
            disabled={grantPending}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1A7F4B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14653b] disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            {grantPending
              ? "Registrando..."
              : "Registrar autorización para promociones"}
          </button>
        </form>
      )}
      <Feedback state={grantState} />
      <Feedback state={revokeState} />
    </div>
  );
}
