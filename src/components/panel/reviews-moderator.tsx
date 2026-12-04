"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, EyeOff, ExternalLink, Star, Trash2 } from "lucide-react";
import type { PublicReview } from "@/lib/reviews";
import type { UserRole } from "@/db/schema";
import {
  deleteReviewAction,
  setReviewApprovalAction,
  type ReviewModerationResult,
} from "@/app/panel/resenas/actions";

export function ReviewsModerator({
  initialReviews,
  role,
}: {
  initialReviews: PublicReview[];
  role: UserRole;
}) {
  const [feedback, setFeedback] = useState<ReviewModerationResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleApproval(review: PublicReview, approved: boolean) {
    startTransition(async () => {
      const res = await setReviewApprovalAction(review.id, approved);
      setFeedback(res);
    });
  }

  function handleDelete(review: PublicReview) {
    if (!window.confirm(`¿Eliminar la reseña de "${review.name}"?`)) return;
    startTransition(async () => {
      const res = await deleteReviewAction(review.id);
      setFeedback(res);
    });
  }

  const pendingCount = initialReviews.filter((r) => !r.approved).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-white px-5 py-4 shadow-xs">
        <div className="text-sm text-text-primary">
          <span className="font-bold text-brand-deep">
            {pendingCount} pendiente(s)
          </span>{" "}
          · {initialReviews.length - pendingCount} aprobada(s)
        </div>
        <Link
          href="/resenas"
          target="_blank"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-action hover:underline"
        >
          Ver página pública de reseñas
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {feedback?.message ? (
        <div
          role="status"
          className={`rounded-lg border px-4 py-2.5 text-xs font-medium ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {initialReviews.length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-white p-8 text-center text-sm text-text-secondary">
          Aún no hay reseñas registradas por huéspedes.
        </div>
      ) : (
        <div className="space-y-3">
          {initialReviews.map((review) => (
            <article
              key={review.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-border-subtle bg-white p-5 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      review.approved
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {review.approved ? "Aprobada" : "Pendiente"}
                  </span>
                  <span className="text-sm font-bold text-brand-deep">
                    {review.name}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-brand-action">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i <= review.rating ? "fill-brand-action" : "opacity-30"
                        }`}
                      />
                    ))}
                  </span>
                </div>
                <p className="text-sm text-text-primary">{review.comment}</p>
                <p className="text-[11px] text-text-secondary">
                  Enviada el{" "}
                  {new Date(review.createdAt).toLocaleString("es-PE", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!review.approved ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleApproval(review, true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-brand-action px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Aprobar
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleApproval(review, false)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold text-brand-deep hover:bg-surface disabled:opacity-60"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    Ocultar
                  </button>
                )}

                {role === "propietario" ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDelete(review)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
