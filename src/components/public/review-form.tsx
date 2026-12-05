"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Send, Star } from "lucide-react";
import {
  submitReviewAction,
  type ReviewSubmitState,
} from "@/app/resenas/actions";

const initialState: ReviewSubmitState = { ok: false, message: null };

export function ReviewForm() {
  const t = useTranslations("reviews");
  const [rating, setRating] = useState(5);
  const [state, formAction, isPending] = useActionState(
    submitReviewAction,
    initialState
  );

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs space-y-4"
    >
      <h2 className="text-lg font-bold text-brand-deep">{t("formTitle")}</h2>
      <p className="text-xs text-text-secondary">
        {t("formHint")}
      </p>

      {state.message ? (
        <div
          role="status"
          className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
            state.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {state.message}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="review-name"
          className="mb-1 block text-xs font-semibold text-text-primary"
        >
          {t("nameLabel")}
        </label>
        <input
          id="review-name"
          name="name"
          required
          maxLength={80}
          placeholder={t("namePlaceholder")}
          className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm text-text-primary outline-none focus:border-brand-action"
        />
      </div>

      <div>
        <span className="mb-1.5 block text-xs font-semibold text-text-primary">
          {t("ratingLabel")}
        </span>
        <input type="hidden" name="rating" value={rating} />
        <div className="flex items-center gap-1.5" role="group" aria-label="Calificación de 1 a 5 estrellas">
          {[1, 2, 3, 4, 5].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setRating(num)}
              aria-label={`${num} ${num === 1 ? "estrella" : "estrellas"}`}
              aria-pressed={rating === num}
              className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border transition ${
                num <= rating
                  ? "border-brand-light bg-surface text-brand-action"
                  : "border-border-subtle bg-white text-text-secondary"
              }`}
            >
              <Star
                className={`h-5 w-5 ${
                  num <= rating ? "fill-brand-action text-brand-action" : ""
                }`}
              />
            </button>
          ))}
          <span className="ml-2 text-xs font-semibold text-brand-deep">
            {rating}/5
          </span>
        </div>
      </div>

      <div>
        <label
          htmlFor="review-comment"
          className="mb-1 block text-xs font-semibold text-text-primary"
        >
          {t("commentLabel")}
        </label>
        <textarea
          id="review-comment"
          name="comment"
          required
          minLength={10}
          maxLength={800}
          rows={4}
          placeholder={t("commentPlaceholder")}
          className="w-full rounded-lg border border-border-subtle bg-white p-3 text-sm text-text-primary outline-none focus:border-brand-action"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-brand-action px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
      >
        <Send className="h-4 w-4" />
        {isPending ? t("submitting") : t("submit")}
      </button>
    </form>
  );
}
