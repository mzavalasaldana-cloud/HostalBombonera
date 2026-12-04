"use client";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackGaEvent(
  eventName:
    | "view_item_list"
    | "view_item"
    | "add_to_cart"
    | "begin_checkout"
    | "purchase"
    | "generate_lead",
  params?: Record<string, unknown>
) {
  if (typeof window === "undefined") return;
  try {
    if (window.localStorage.getItem("bombonera_cookie_consent") !== "accepted") {
      return;
    }
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, params ?? {});
    }
  } catch {
    // Ignora errores de almacenamiento o bloqueadores
  }
}
