"use client";

import { useEffect } from "react";
import { trackGaEvent } from "@/lib/analytics";

export function ConfirmationTracker({
  code,
  total,
}: {
  code: string;
  total: number;
}) {
  useEffect(() => {
    try {
      window.localStorage.removeItem("bombonera_booking_draft");
      const sid =
        window.sessionStorage.getItem("bombonera_funnel_session") ??
        `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      void fetch("/api/funnel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sid, step: "confirmada" }),
        keepalive: true,
      });
    } catch {
      // ignore
    }
    trackGaEvent("purchase", {
      transaction_id: code,
      currency: "PEN",
      value: total,
    });
  }, [code, total]);

  return null;
}
