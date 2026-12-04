"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "bombonera_cookie_consent";
const CONSENT_EVENT = "bombonera-cookie-consent";
type ConsentValue = "accepted" | "rejected" | "unset" | "loading";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CONSENT_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CONSENT_EVENT, callback);
  };
}

function getSnapshot(): ConsentValue {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "accepted" || saved === "rejected") {
      return saved;
    }
  } catch {
    // Ignora restricciones de almacenamiento del navegador
  }
  return "unset";
}

function getServerSnapshot(): ConsentValue {
  return "loading";
}

export function CookiePreferencesControl() {
  const consent = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  function choose(value: "accepted" | "rejected") {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // Ignora restricciones de almacenamiento del navegador
    }
    window.dispatchEvent(new Event(CONSENT_EVENT));
  }

  const label =
    consent === "accepted"
      ? "Cookies de analítica aceptadas"
      : consent === "rejected"
        ? "Cookies de analítica rechazadas"
        : consent === "loading"
          ? "Cargando preferencia..."
          : "Sin preferencia guardada (analítica desactivada)";

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-5">
      <p className="text-sm font-bold text-brand-deep">
        Cambiar tu decisión sobre cookies
      </p>
      <p className="mt-1 text-xs text-text-secondary">
        Estado actual: <strong>{label}</strong>
      </p>
      <div className="mt-4 flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => choose("accepted")}
          className="min-h-[44px] rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white hover:bg-brand-action-hover"
        >
          Aceptar analítica
        </button>
        <button
          type="button"
          onClick={() => choose("rejected")}
          className="min-h-[44px] rounded-lg border border-border-subtle bg-white px-4 py-2 text-xs font-semibold text-brand-deep hover:bg-surface"
        >
          Rechazar analítica
        </button>
      </div>
    </div>
  );
}
