"use client";

import { useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLocale } from "next-intl";

const DISMISS_KEY = "hb_en_prompt_dismissed";
const DISMISS_EVENT = "hb-en-prompt-dismissed";

function subscribeDismiss(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(DISMISS_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(DISMISS_EVENT, cb);
  };
}

function getSuggestSnapshot(): boolean {
  try {
    if (window.localStorage.getItem(DISMISS_KEY) === "1") return false;
    return navigator.language.toLowerCase().startsWith("en");
  } catch {
    return false;
  }
}

function getServerSuggestSnapshot(): boolean {
  return false;
}

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  function switchTo(target: "es" | "en") {
    try {
      document.cookie = `hb_locale=${target}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // ignore
    }
    const stripped = pathname.replace(/^\/(es|en)(?=\/|$)/, "") || "/";
    const nextPath =
      stripped === "/" ? `/${target}` : `/${target}${stripped}`;
    router.push(nextPath);
    router.refresh();
  }

  return (
    <div
      role="group"
      aria-label="Idioma / Language"
      className="inline-flex items-center rounded-lg border border-border-subtle bg-surface p-0.5 text-[11px] font-bold"
    >
      <button
        type="button"
        onClick={() => switchTo("es")}
        aria-pressed={locale === "es"}
        className={`min-h-[32px] rounded-md px-2 py-1 transition ${
          locale === "es"
            ? "bg-brand-action text-white"
            : "text-brand-deep hover:bg-white/60"
        }`}
      >
        ES
      </button>
      <button
        type="button"
        onClick={() => switchTo("en")}
        aria-pressed={locale === "en"}
        className={`min-h-[32px] rounded-md px-2 py-1 transition ${
          locale === "en"
            ? "bg-brand-action text-white"
            : "text-brand-deep hover:bg-white/60"
        }`}
      >
        EN
      </button>
    </div>
  );
}

export function EnglishSuggestionBanner() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const shouldSuggest = useSyncExternalStore(
    subscribeDismiss,
    getSuggestSnapshot,
    getServerSuggestSnapshot
  );

  if (locale !== "es" || !shouldSuggest) return null;

  function dismiss() {
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event(DISMISS_EVENT));
  }

  function goEnglish() {
    dismiss();
    try {
      document.cookie = `hb_locale=en; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // ignore
    }
    const stripped = pathname.replace(/^\/(es|en)(?=\/|$)/, "") || "/";
    router.push(stripped === "/" ? "/en" : `/en${stripped}`);
  }

  return (
    <div className="border-b border-border-subtle bg-surface px-4 py-1.5 text-center text-xs text-brand-deep">
      <span>English version available · </span>
      <button
        type="button"
        onClick={goEnglish}
        className="font-bold text-brand-action underline hover:text-brand-action-hover"
      >
        Switch to English
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss language suggestion"
        className="ml-3 text-[11px] text-text-secondary underline"
      >
        Dismiss
      </button>
    </div>
  );
}
