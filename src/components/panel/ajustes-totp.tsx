"use client";

import { useState, useTransition } from "react";
import { ShieldCheck, ShieldOff, QrCode } from "lucide-react";
import {
  disableTotpAction,
  enableTotpAction,
  startTotpSetupAction,
} from "@/app/panel/ajustes/totp-actions";

export function TwoFactorSettingsCard({
  initialEnabled,
}: {
  initialEnabled: boolean;
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [setupSecret, setSetupSecret] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleStartSetup() {
    setFeedback(null);
    startTransition(async () => {
      const res = await startTotpSetupAction();
      if (res.ok && res.secret && res.qrDataUrl) {
        setSetupSecret(res.secret);
        setQrDataUrl(res.qrDataUrl);
        setCode("");
      }
      if (res.message) {
        setFeedback({ ok: res.ok, message: res.message });
      }
    });
  }

  function handleEnable(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await enableTotpAction(code);
      setFeedback(res);
      if (res.ok) {
        setEnabled(true);
        setSetupSecret(null);
        setQrDataUrl(null);
        setCode("");
      }
    });
  }

  function handleDisable(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await disableTotpAction(code);
      setFeedback(res);
      if (res.ok) {
        setEnabled(false);
        setCode("");
      }
    });
  }

  return (
    <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-brand-deep">
            <ShieldCheck className="h-5 w-5 text-brand-action" />
            Seguridad: Autenticación en dos pasos (2FA por TOTP)
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            Protección opcional para tu cuenta de propietario con Google
            Authenticator, Authy o Microsoft Authenticator.
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            enabled
              ? "bg-emerald-100 text-emerald-900"
              : "bg-surface text-text-secondary"
          }`}
        >
          {enabled ? "2FA Activado" : "2FA Desactivado"}
        </span>
      </div>

      {feedback ? (
        <div
          role="status"
          className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {!enabled && !qrDataUrl ? (
        <button
          type="button"
          disabled={isPending}
          onClick={handleStartSetup}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
        >
          <QrCode className="h-4 w-4" />
          {isPending ? "Generando QR..." : "Configurar 2FA (App autenticadora)"}
        </button>
      ) : null}

      {!enabled && qrDataUrl && setupSecret ? (
        <form
          onSubmit={handleEnable}
          className="grid gap-5 rounded-xl border border-border-subtle bg-surface p-4 sm:grid-cols-[220px_1fr] sm:items-center"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrDataUrl}
            alt="Código QR para configurar 2FA TOTP"
            className="mx-auto h-52 w-52 rounded-lg border border-border-subtle bg-white p-2"
          />
          <div className="space-y-3">
            <p className="text-xs text-text-primary">
              1. Escanea este QR en tu app autenticadora o ingresa la clave
              manual:
            </p>
            <code className="block break-all rounded-lg border border-border-subtle bg-white px-3 py-2 text-xs font-mono text-brand-deep">
              {setupSecret}
            </code>
            <p className="text-xs text-text-primary">
              2. Ingresa el código de 6 dígitos que muestra tu app para activar:
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="min-h-[44px] w-36 rounded-lg border border-border-subtle bg-white px-3 text-center text-sm font-mono tracking-widest text-text-primary outline-none focus:border-brand-action"
              />
              <button
                type="submit"
                disabled={isPending}
                className="min-h-[44px] rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
              >
                {isPending ? "Verificando..." : "Verificar y activar 2FA"}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {enabled ? (
        <form
          onSubmit={handleDisable}
          className="flex flex-wrap items-end gap-3 rounded-xl border border-border-subtle bg-surface p-4"
        >
          <div>
            <label
              htmlFor="disable-totp-code"
              className="mb-1 block text-xs font-semibold text-text-primary"
            >
              Código actual (6 dígitos) para desactivar 2FA
            </label>
            <input
              id="disable-totp-code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              className="min-h-[44px] w-40 rounded-lg border border-border-subtle bg-white px-3 text-center text-sm font-mono tracking-widest text-text-primary outline-none focus:border-brand-action"
            />
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
          >
            <ShieldOff className="h-4 w-4" />
            {isPending ? "Desactivando..." : "Desactivar 2FA"}
          </button>
        </form>
      ) : null}
    </section>
  );
}
