"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Send } from "lucide-react";
import {
  sendReceptionReplyAction,
  type WhatsAppActionFeedback,
} from "@/app/panel/whatsapp/actions";

const initialState: WhatsAppActionFeedback = { ok: false, message: null };

export function ReceptionReplyForm({
  conversationId,
}: {
  conversationId: string;
}) {
  const [state, formAction, isPending] = useActionState(
    sendReceptionReplyAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-2 border-t border-border-subtle pt-3">
      <input type="hidden" name="conversationId" value={conversationId} />

      {state.message ? (
        <div
          role="alert"
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${
            state.ok
              ? "bg-emerald-50 text-emerald-900"
              : "bg-red-50 text-red-800"
          }`}
        >
          {state.ok ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{state.message}</span>
        </div>
      ) : null}

      <div className="flex gap-2">
        <input
          type="text"
          name="body"
          required
          placeholder="Responder como recepción..."
          aria-label="Responder como recepción"
          className="min-h-[44px] flex-1 rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-[#1A7F4B]"
        />
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#1A7F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14653b] disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          {isPending ? "Enviando..." : "Enviar"}
        </button>
      </div>
    </form>
  );
}
