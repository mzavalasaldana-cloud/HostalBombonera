"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import Script from "next/script";
import { Cookie } from "lucide-react";

const STORAGE_KEY = "bombonera_cookie_consent";
const CONSENT_EVENT = "bombonera-cookie-consent";
type ConsentValue = "accepted" | "rejected" | "unset" | "loading";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID?.trim() ?? "";
const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? "";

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

export function CookieConsentAnalytics() {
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

  const loadGa = consent === "accepted" && Boolean(GA_ID);
  const loadPixel = consent === "accepted" && Boolean(META_PIXEL_ID);

  return (
    <>
      {loadGa ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-consent-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID.replace(/[^a-zA-Z0-9_-]/g, "")}');`}
          </Script>
        </>
      ) : null}

      {loadPixel ? (
        <Script id="meta-pixel-consent-init" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${META_PIXEL_ID.replace(/[^0-9]/g, "")}');
fbq('track', 'PageView');`}
        </Script>
      ) : null}

      {consent === "unset" ? (
        <aside
          aria-label="Preferencias de cookies"
          className="fixed bottom-16 left-3 right-3 z-40 mx-auto max-w-xl rounded-xl border border-border-subtle bg-white/95 p-3 shadow-lg backdrop-blur-xs lg:bottom-4 lg:left-4 lg:right-auto"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <Cookie className="mt-0.5 h-5 w-5 shrink-0 text-brand-action" />
              <p className="text-xs leading-relaxed text-text-primary">
                Usamos cookies esenciales para tu reserva y cookies opcionales de
                analítica (Google Analytics y Meta Pixel) solo si aceptas. Lee
                nuestra{" "}
                <Link
                  href="/legal/cookies"
                  className="font-semibold text-brand-action underline hover:text-brand-action-hover"
                >
                  política de cookies
                </Link>
                .
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => choose("rejected")}
                className="min-h-[44px] rounded-lg border border-border-subtle bg-white px-4 py-2 text-xs font-semibold text-brand-deep hover:bg-surface"
              >
                Rechazar
              </button>
              <button
                type="button"
                onClick={() => choose("accepted")}
                className="min-h-[44px] rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white hover:bg-brand-action-hover"
              >
                Aceptar
              </button>
            </div>
          </div>
        </aside>
      ) : null}
    </>
  );
}
