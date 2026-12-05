"use client";

import { useState, useTransition } from "react";
import { Ban } from "lucide-react";
import { voidSimulatedInvoiceAction } from "@/app/panel/pagos-por-verificar/actions";

export function InvoiceVoidButton({ invoiceId }: { invoiceId: string }) {
  const [reason, setReason] = useState("");
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
      >
        <Ban className="h-3.5 w-3.5" />
        Anular (simulado)
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="text"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Motivo de anulación..."
        className="min-h-[36px] rounded-lg border border-border-subtle px-2.5 text-xs"
      />
      <button
        type="button"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const res = await voidSimulatedInvoiceAction(invoiceId, reason);
            if (res.ok) setOpen(false);
            if (res.message) setMsg(res.message);
          })
        }
        className="min-h-[36px] rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
      >
        Confirmar anulación
      </button>
      {msg ? <span className="text-xs text-red-700">{msg}</span> : null}
    </div>
  );
}
