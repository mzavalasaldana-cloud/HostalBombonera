"use client";

import { useActionState } from "react";
import { AlertCircle, GitMerge } from "lucide-react";
import {
  mergeGuestsAction,
  type GuestActionFeedback,
} from "@/app/panel/huespedes/actions";

export interface MergeGuestOption {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  staysCount: number;
}

const initialState: GuestActionFeedback = { ok: false, message: null };

export function MergeGuestsForm({
  guests,
  defaultPrimaryId,
  defaultDuplicateId,
}: {
  guests: MergeGuestOption[];
  defaultPrimaryId?: string;
  defaultDuplicateId?: string;
}) {
  const [state, formAction, isPending] = useActionState(
    mergeGuestsAction,
    initialState
  );

  return (
    <form
      action={formAction}
      className="space-y-4 rounded-xl border border-border-subtle bg-white p-6 shadow-xs"
    >
      {state.message && !state.ok ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{state.message}</span>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="primaryGuestId"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Huésped principal (se conserva) *
          </label>
          <select
            id="primaryGuestId"
            name="primaryGuestId"
            required
            defaultValue={defaultPrimaryId ?? ""}
            className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
          >
            <option value="" disabled>
              Selecciona huésped principal...
            </option>
            {guests.map((g) => (
              <option key={g.id} value={g.id}>
                {g.lastName}, {g.firstName} ({g.phone ?? "sin cel."} ·{" "}
                {g.staysCount} est.)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="duplicateGuestId"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Duplicado (se transfiere su historial y se elimina) *
          </label>
          <select
            id="duplicateGuestId"
            name="duplicateGuestId"
            required
            defaultValue={defaultDuplicateId ?? ""}
            className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
          >
            <option value="" disabled>
              Selecciona registro duplicado...
            </option>
            {guests.map((g) => (
              <option key={g.id} value={g.id}>
                {g.lastName}, {g.firstName} ({g.phone ?? "sin cel."} ·{" "}
                {g.staysCount} est.)
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
      >
        <GitMerge className="h-4 w-4" />
        {isPending ? "Fusionando..." : "Fusionar huéspedes"}
      </button>
    </form>
  );
}
