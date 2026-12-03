"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Imprimir cierre del día" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#6B1E2E] bg-white px-4 py-2 text-sm font-semibold text-[#6B1E2E] transition hover:bg-[#6B1E2E] hover:text-white print:hidden"
    >
      <Printer className="h-4 w-4" />
      {label}
    </button>
  );
}
