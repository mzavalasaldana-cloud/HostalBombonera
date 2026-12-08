"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useTranslations } from "next-intl";
import { Cookie } from "lucide-react";
import { isBookingFlowPath } from "@/lib/public-constants";

const STORAGE_KEY = "bombonera_cookie_consent";
const CONSENT_EVENT = "bombonera-cookie-consent";
type ConsentValue = "accepted" | "rejected" | "unset" | "loading";

const GA_ID =
  process.env.NEXT_PUBLIC_GA4_ID?.trim() ||
  process.env.NEXT_PUBLIC_GA_ID?.trim() ||
  "";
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
  const t = useTranslations("cookies");
  const pathname = usePathname();
  const isBookingPage = isBookingFlowPath(pathname);
  const bannerRef = useRef<HTMLElement | null>(null);
  const consent = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    if (consent !== "unset" || isBookingPage) {
      document.body.style.paddingBottom = "";
      return;
    }
    const prev = document.body.style.paddingBottom;
    const applyPadding = () => {
      const h = bannerRef.current?.getBoundingClientRect().height ?? 56;
      const mobileBarOffset = window.innerWidth < 1024 ? 62 : 0;
      document.body.style.paddingBottom = `${Math.ceil(h + mobileBarOffset)}px`;
    };
    applyPadding();
    window.addEventListener("resize", applyPadding);
    return () => {
      window.removeEventListener("resize", applyPadding);
      document.body.style.paddingBottom = prev;
    };
  }, [consent, isBookingPage]);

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

      {consent === "unset" && !isBookingPage ? (
        <aside
          ref={bannerRef}
          aria-label={t("ariaLabel")}
          className="fixed bottom-[62px] left-0 right-0 z-40 border-t border-border-subtle bg-white/95 px-3 py-2 shadow-md backdrop-blur-xs dark:bg-[#0B1B2B]/95 lg:bottom-0"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 text-xs">
            <div className="flex min-w-0 items-center gap-1.5">
              <Cookie className="h-4 w-4 shrink-0 text-brand-action" />
              <span className="truncate font-medium text-text-primary">
                {t("shortLabel")}
              </span>
              <Link
                href="/legal/cookies"
                className="shrink-0 font-semibold text-brand-action underline hover:text-brand-action-hover"
              >
                {t("moreInfo")}
              </Link>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => choose("rejected")}
                className="min-h-[34px] rounded-md border border-border-subtle bg-white px-2.5 py-1 text-[11px] font-semibold text-brand-deep hover:bg-surface"
              >
                {t("reject")}
              </button>
              <button
                type="button"
                onClick={() => choose("accepted")}
                className="min-h-[34px] rounded-md bg-brand-action px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-brand-action-hover"
              >
                {t("accept")}
              </button>
            </div>
          </div>
        </aside>
      ) : null}
    </>
  );
}
