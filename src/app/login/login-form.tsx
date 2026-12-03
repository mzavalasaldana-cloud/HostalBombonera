"use client";

import { useActionState } from "react";
import { Lock, Mail, LogIn, AlertCircle } from "lucide-react";
import { loginAction, type LoginState } from "./actions";

const initialState: LoginState = { error: null };

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-5">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

      {state.error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{state.error}</span>
        </div>
      ) : null}

      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-sm font-medium text-[#2A1B1E]"
        >
          Correo electrónico
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B1E2E]/60" />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="usuario@bombonera.test"
            className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] bg-white pl-10 pr-3 text-sm text-[#2A1B1E] outline-none transition focus:border-[#6B1E2E] focus:ring-2 focus:ring-[#6B1E2E]/20"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="password"
          className="mb-1.5 block text-sm font-medium text-[#2A1B1E]"
        >
          Contraseña
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B1E2E]/60" />
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] bg-white pl-10 pr-3 text-sm text-[#2A1B1E] outline-none transition focus:border-[#6B1E2E] focus:ring-2 focus:ring-[#6B1E2E]/20"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#6B1E2E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#571724] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <LogIn className="h-4 w-4" />
        {isPending ? "Ingresando..." : "Ingresar al panel"}
      </button>
    </form>
  );
}
