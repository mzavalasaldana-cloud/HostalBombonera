"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  ConciergeBell,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  Megaphone,
  ShieldCheck,
} from "lucide-react";
import { loginAction, type LoginState } from "./actions";

const initialState: LoginState = { error: null, requiresTotp: false };

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const [selectedAccess, setSelectedAccess] = useState<
    "recepcion" | "administracion" | "marketing" | null
  >(
    nextPath?.startsWith("/panel/kpi") || nextPath?.startsWith("/panel/ajustes")
      ? "administracion"
      : null
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCancelled, setTotpCancelled] = useState(false);

  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState
  );

  const showTotpStep = Boolean(state.requiresTotp) && !totpCancelled;
  const heading =
    selectedAccess === "recepcion"
      ? "Ingreso de recepción"
      : selectedAccess === "marketing"
        ? "Ingreso de marketing"
        : selectedAccess === "administracion"
          ? "Ingreso de administración"
          : "Elige tu área de acceso";

  return (
    <form
      action={formAction}
      onSubmit={() => setTotpCancelled(false)}
      className="space-y-5"
    >
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
      {selectedAccess ? (
        <input type="hidden" name="expectedAccess" value={selectedAccess} />
      ) : null}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setSelectedAccess("recepcion")}
          aria-pressed={selectedAccess === "recepcion"}
          className={`flex flex-col items-start rounded-xl border-2 p-3 text-left transition ${
            selectedAccess === "recepcion"
              ? "border-brand-action bg-surface shadow-xs"
              : "border-border-subtle bg-white hover:border-brand-light"
          }`}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-action text-white">
            <ConciergeBell className="h-5 w-5" />
          </span>
          <span className="mt-2 text-sm font-bold text-brand-deep">
            Recepción
          </span>
          <span className="mt-0.5 text-[11px] leading-snug text-text-secondary">
            Reservas, pagos, check-in/out y caja
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedAccess("marketing")}
          aria-pressed={selectedAccess === "marketing"}
          className={`flex flex-col items-start rounded-xl border-2 p-3 text-left transition ${
            selectedAccess === "marketing"
              ? "border-brand-action bg-surface shadow-xs"
              : "border-border-subtle bg-white hover:border-brand-light"
          }`}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-action text-white">
            <Megaphone className="h-5 w-5" />
          </span>
          <span className="mt-2 text-sm font-bold text-brand-deep">
            Marketing
          </span>
          <span className="mt-0.5 text-[11px] leading-snug text-text-secondary">
            Blog, landings, promos, UTM y reseñas
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedAccess("administracion")}
          aria-pressed={selectedAccess === "administracion"}
          className={`flex flex-col items-start rounded-xl border-2 p-3 text-left transition ${
            selectedAccess === "administracion"
              ? "border-brand-action bg-surface shadow-xs"
              : "border-border-subtle bg-white hover:border-brand-light"
          }`}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-deep text-white">
            <KeyRound className="h-5 w-5" />
          </span>
          <span className="mt-2 text-sm font-bold text-brand-deep">
            Administración
          </span>
          <span className="mt-0.5 text-[11px] leading-snug text-text-secondary">
            Dashboard, ajustes y Libro de Reclamaciones
          </span>
        </button>
      </div>

      <h2 className="text-center text-base font-bold text-brand-deep">
        {heading}
      </h2>

      {state.error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{state.error}</span>
        </div>
      ) : null}

      {showTotpStep ? (
        <>
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="password" value={password} />

          <div className="rounded-xl border border-brand-light bg-surface p-3.5 text-xs text-brand-deep">
            <p className="flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="h-4 w-4 text-brand-action" />
              Verificación en dos pasos (2FA)
            </p>
            <p className="mt-1 text-text-secondary">
              Ingresa el código de 6 dígitos generado por tu app autenticadora
              para <strong>{email}</strong>.
            </p>
          </div>

          <div>
            <label
              htmlFor="totpCode"
              className="mb-1.5 block text-sm font-medium text-text-primary"
            >
              Código 2FA (6 dígitos)
            </label>
            <input
              id="totpCode"
              name="totpCode"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoFocus
              placeholder="123456"
              className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-center text-lg font-mono tracking-widest text-text-primary outline-none transition focus:border-brand-action focus:ring-2 focus:ring-brand-action/20"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTotpCancelled(true)}
              className="min-h-[44px] rounded-lg border border-border-subtle bg-white px-4 py-2.5 text-sm font-semibold text-brand-deep hover:bg-surface"
            >
              Volver
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-brand-action px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-action-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {isPending ? "Verificando..." : "Verificar e ingresar"}
            </button>
          </div>
        </>
      ) : (
        <>
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-text-primary"
            >
              Correo electrónico
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-action/60" />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@bombonera.test"
                className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white pl-10 pr-3 text-sm text-text-primary outline-none transition focus:border-brand-action focus:ring-2 focus:ring-brand-action/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-text-primary"
            >
              Contraseña
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-action/60" />
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white pl-10 pr-3 text-sm text-text-primary outline-none transition focus:border-brand-action focus:ring-2 focus:ring-brand-action/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending || !selectedAccess}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-brand-action px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-action-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {isPending
              ? "Ingresando..."
              : selectedAccess
                ? "Ingresar al panel"
                : "Elige Recepción o Administración"}
          </button>
        </>
      )}
    </form>
  );
}
