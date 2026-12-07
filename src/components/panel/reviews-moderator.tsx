"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  EyeOff,
  ExternalLink,
  MessageSquareReply,
  Star,
  Trash2,
} from "lucide-react";
import type { PublicReview } from "@/lib/reviews";
import type { UserRole } from "@/db/schema";
import {
  deleteReviewAction,
  replyToReviewAction,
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
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  function handleReply(review: PublicReview) {
    const text = (replyDrafts[review.id] ?? review.ownerReply ?? "").trim();
    startTransition(async () => {
      const res = await replyToReviewAction(review.id, text);
      setFeedback(res);
    });
  }

  const lowRatingCount = initialReviews.filter((r) => r.rating <= 2).length;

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
      {lowRatingCount > 0 ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-xs font-semibold text-red-900"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-700" />
          Atención: hay {lowRatingCount} reseña(s) con calificación de 1–2
          estrellas que requieren seguimiento.
        </div>
      ) : null}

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

                {review.ownerReply ? (
                  <p className="rounded-lg bg-surface px-3 py-2 text-xs text-brand-deep">
                    <strong>Respuesta publicada:</strong> {review.ownerReply}
                  </p>
                ) : null}

                {role === "propietario" || role === "recepcion" ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={replyDrafts[review.id] ?? review.ownerReply ?? ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [review.id]: e.target.value,
                        }))
                      }
                      placeholder="Responder en público como propietario..."
                      className="min-h-[38px] flex-1 rounded-lg border border-border-subtle px-3 text-xs outline-none focus:border-brand-action"
                    />
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleReply(review)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-brand-action px-3 py-1 text-xs font-semibold text-brand-action hover:bg-surface"
                    >
                      <MessageSquareReply className="h-3.5 w-3.5" />
                      Responder
                    </button>
                  </div>
                ) : null}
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

                {role === "propietario" || role === "recepcion" ? (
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
