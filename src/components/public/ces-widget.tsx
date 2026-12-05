"use client";

import { useActionState, useState } from "react";
import { useLocale } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import {
  submitCesFeedbackAction,
  type CesActionResult,
} from "@/app/reservar/confirmacion/actions";

const initialState: CesActionResult = {
  ok: false,
  submitted: false,
  message: null,
};

export function CesWidget({
  code,
  alreadySubmitted,
}: {
  code: string;
  alreadySubmitted: boolean;
}) {
  const isEn = useLocale() === "en";
  const [score, setScore] = useState<number | null>(null);
  const [state, action, isPending] = useActionState(
    submitCesFeedbackAction,
    initialState
  );

  if (alreadySubmitted || state.submitted) {
    return (
      <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-900">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>
          {isEn
            ? "Thanks for rating your booking experience!"
            : "¡Gracias por calificar tu experiencia de reserva!"}
        </span>
      </div>
    );
  }

  return (
    <form
      action={action}
      className="mt-5 space-y-3 rounded-xl border border-border-subtle bg-surface p-4 text-xs"
    >
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="score" value={score ?? ""} />

      <p className="font-bold text-brand-deep">
        {isEn
          ? "How easy was it to book? (1 = Hard, 5 = Very easy)"
          : "¿Qué tan fácil fue reservar? (1 = Difícil, 5 = Muy fácil)"}
      </p>

      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setScore(n)}
            aria-pressed={score === n}
            className={`min-h-[40px] flex-1 rounded-lg border font-bold transition ${
              score === n
                ? "border-brand-action bg-brand-action text-white"
                : "border-border-subtle bg-white text-brand-deep hover:border-brand-action"
            }`}
          >
            {n}
          </button>
        ))}
      </div>

      <input
        name="comment"
        maxLength={500}
        placeholder={
          isEn ? "Optional comment..." : "Comentario opcional..."
        }
        className="min-h-[40px] w-full rounded-lg border border-border-subtle bg-white px-3 text-xs"
      />

      {state.message && !state.ok ? (
        <p className="font-semibold text-red-700">{state.message}</p>
      ) : null}

      <button
        type="submit"
        disabled={isPending || score === null}
        className="min-h-[40px] rounded-lg bg-brand-action px-4 py-2 font-semibold text-white hover:bg-brand-action-hover disabled:opacity-50"
      >
        {isPending
          ? isEn
            ? "Sending..."
            : "Enviando..."
          : isEn
            ? "Send rating"
            : "Enviar calificación"}
      </button>
    </form>
  );
}
