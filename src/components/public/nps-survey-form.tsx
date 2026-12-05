"use client";

import { useActionState, useState } from "react";
import { useLocale } from "next-intl";
import { CheckCircle2, ExternalLink } from "lucide-react";
import {
  submitNpsSurveyAction,
  type NpsSubmitState,
} from "@/app/encuesta/[token]/actions";

const initialState: NpsSubmitState = {
  ok: false,
  submitted: false,
  message: null,
};

export function NpsSurveyForm({
  token,
  alreadySubmitted,
  googleReviewUrl,
}: {
  token: string;
  alreadySubmitted: boolean;
  googleReviewUrl: string;
}) {
  const isEn = useLocale() === "en";
  const [score, setScore] = useState<number | null>(null);
  const [state, action, isPending] = useActionState(
    submitNpsSurveyAction,
    initialState
  );

  // Mismo agradecimiento y enlace a Google para TODOS los puntajes (sin filtrar ni incentivos)
  if (alreadySubmitted || state.submitted) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
        <h2 className="mt-3 text-xl font-bold text-brand-deep">
          {isEn
            ? "Thank you for sharing your feedback!"
            : "¡Gracias por compartir tu opinión!"}
        </h2>
        <p className="mt-2 text-sm text-text-primary">
          {isEn
            ? "Your response helps us keep improving our service at Hostal La Bombonera."
            : "Tu respuesta nos ayuda a seguir mejorando cada día en el Hostal La Bombonera."}
        </p>

        {googleReviewUrl ? (
          <div className="mt-5">
            <a
              href={googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-brand-action bg-white px-5 py-2.5 text-sm font-semibold text-brand-action hover:bg-surface"
            >
              {isEn
                ? "Leave us a review on Google"
                : "Déjanos tu reseña en Google"}
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <form
      action={action}
      className="space-y-5 rounded-2xl border border-border-subtle bg-white p-6 shadow-sm sm:p-8"
    >
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="score" value={score ?? ""} />

      <div>
        <p className="text-sm font-bold text-brand-deep">
          {isEn
            ? "On a scale from 0 to 10, how likely are you to recommend Hostal La Bombonera?"
            : "Del 0 al 10, ¿qué tan probable es que recomiendes el Hostal La Bombonera?"}
        </p>
        <div className="mt-3 grid grid-cols-6 gap-2 sm:grid-cols-11">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setScore(n)}
              aria-pressed={score === n}
              className={`min-h-[44px] rounded-lg border text-sm font-bold transition ${
                score === n
                  ? "border-brand-action bg-brand-action text-white"
                  : "border-border-subtle bg-surface text-brand-deep hover:border-brand-action"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] text-text-secondary">
          <span>{isEn ? "0 = Not likely" : "0 = Nada probable"}</span>
          <span>{isEn ? "10 = Very likely" : "10 = Muy probable"}</span>
        </div>
      </div>

      <div>
        <label
          htmlFor="nps-improvement"
          className="mb-1.5 block text-sm font-semibold text-brand-deep"
        >
          {isEn ? "What could we improve?" : "¿Qué mejorarías?"}
        </label>
        <textarea
          id="nps-improvement"
          name="improvement"
          rows={3}
          maxLength={1000}
          placeholder={
            isEn
              ? "Tell us anything we can do better..."
              : "Cuéntanos en qué podemos mejorar..."
          }
          className="w-full rounded-lg border border-border-subtle p-3 text-sm outline-none focus:border-brand-action"
        />
      </div>

      {state.message ? (
        <p className="text-xs font-semibold text-red-700">{state.message}</p>
      ) : null}

      <button
        type="submit"
        disabled={isPending || score === null}
        className="min-h-[46px] w-full rounded-xl bg-brand-action px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-50"
      >
        {isPending
          ? isEn
            ? "Sending..."
            : "Enviando..."
          : isEn
            ? "Submit feedback"
            : "Enviar respuesta"}
      </button>
    </form>
  );
}
