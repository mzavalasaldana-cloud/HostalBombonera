"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Imprimir cierre del día" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-brand-action bg-white px-4 py-2 text-sm font-semibold text-brand-action transition hover:bg-brand-action hover:text-white print:hidden"
    >
      <Printer className="h-4 w-4" />
      {label}
    </button>
  );
}
