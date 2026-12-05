"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type ThemeChoice = "system" | "light" | "dark";
const STORAGE_KEY = "hb_theme";
const THEME_EVENT = "hb-theme-change";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(THEME_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(THEME_EVENT, cb);
  };
}

function getSnapshot(): ThemeChoice {
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    if (val === "light" || val === "dark" || val === "system") return val;
  } catch {
    // ignore
  }
  return "system";
}

function getServerSnapshot(): ThemeChoice {
  return "system";
}

function applyThemeToDom(choice: ThemeChoice) {
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = choice === "dark" || (choice === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", isDark);
}

function persistTheme(next: ThemeChoice) {
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
    document.cookie = `hb_theme=${next}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // ignore
  }
  applyThemeToDom(next);
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const choice = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function cycleOrSet(next: ThemeChoice) {
    persistTheme(next);
  }

  return (
    <div
      role="group"
      aria-label="Tema visual"
      className="inline-flex items-center rounded-lg border border-border-subtle bg-surface p-0.5 text-[11px] font-semibold"
    >
      {(
        [
          { id: "system", label: "Sistema", Icon: Monitor },
          { id: "light", label: "Claro", Icon: Sun },
          { id: "dark", label: "Oscuro", Icon: Moon },
        ] as const
      ).map(({ id, label, Icon }) => {
        const active = choice === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => cycleOrSet(id)}
            aria-label={`Tema ${label}`}
            aria-pressed={active}
            title={`Tema ${label}`}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-md px-2 py-1 transition ${
              active
                ? "bg-brand-action text-white"
                : "text-brand-deep hover:bg-white/60"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {!compact ? <span className="hidden xl:inline">{label}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
