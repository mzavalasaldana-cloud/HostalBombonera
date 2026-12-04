"use client";

import Link from "next/link";
import { AlertTriangle, MessageCircle, RefreshCw } from "lucide-react";
import { buildPublicWhatsAppUrl } from "@/lib/public-constants";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-12 text-text-primary">
      <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-brand-action">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-brand-deep">
          No pudimos cargar esta página en este momento
        </h1>
        <p className="mt-2 text-sm text-text-primary">
          Si estás consultando disponibilidad, intenta nuevamente o escríbenos
          directamente por WhatsApp.
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
          >
            <RefreshCw className="h-4 w-4" />
            Reintentar
          </button>
          <a
            href={buildPublicWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#1A7F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14653b]"
          >
            <MessageCircle className="h-4 w-4" />
            Escribir por WhatsApp
          </a>
          <Link
            href="/"
            className="mt-1 text-xs font-medium text-brand-action hover:underline"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
