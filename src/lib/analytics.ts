"use client";

import { parseUtmCookie, UTM_COOKIE_NAME } from "@/lib/utm";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export type Ga4EventName =
  | "view_item"
  | "view_item_list"
  | "add_to_cart"
  | "search"
  | "select_item"
  | "begin_checkout"
  | "add_payment_info"
  | "purchase"
  | "generate_lead"
  | "click_whatsapp"
  | "click_call";

export function readClientUtmSource(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const sp = new URLSearchParams(window.location.search);
    const fromUrl = sp.get("utm_source")?.trim();
    if (fromUrl) return fromUrl.slice(0, 80);

    const cookieMatch = document.cookie
      .split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${UTM_COOKIE_NAME}=`));
    if (cookieMatch) {
      const raw = decodeURIComponent(
        cookieMatch.slice(UTM_COOKIE_NAME.length + 1)
      );
      const parsed = parseUtmCookie(raw);
      return parsed.utmSource;
    }
  } catch {
    // Ignore cookie/URL parse errors
  }
  return null;
}

export function trackGaEvent(
  eventName: Ga4EventName,
  params: Record<string, unknown> = {}
) {
  if (typeof window === "undefined") return;
  try {
    const consent = window.localStorage.getItem("bombonera_cookie_consent");
    if (consent !== "accepted") return;
    if (typeof window.gtag !== "function") return;
    const utmSource = readClientUtmSource();
    window.gtag("event", eventName, {
      ...params,
      ...(utmSource ? { utm_source: utmSource } : {}),
    });
  } catch {
    // Never block UX on analytics failures
  }
}
