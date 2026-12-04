import type { Metadata } from "next";
import { ExternalLink, MessageSquareQuote, Star } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { ReviewForm } from "@/components/public/review-form";
import { computeReviewSummary, getApprovedReviews } from "@/lib/reviews";

export const metadata: Metadata = {
  title: "Reseñas de huéspedes | Hostal La Bombonera",
  description:
    "Opiniones reales aprobadas de huéspedes del Hostal La Bombonera en Chepén y formulario para compartir tu experiencia.",
};

export default async function ResenasPage() {
  const approvedReviews = await getApprovedReviews();
  const summary = computeReviewSummary(approvedReviews);
  const googleReviewUrl = process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL?.trim() || "";

  return (
    <PublicShell>
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-brand-deep">
              <MessageSquareQuote className="h-3.5 w-3.5 text-brand-action" />
              Opiniones verificadas
            </span>
            <h1 className="mt-3 text-3xl font-bold text-brand-deep">
              Reseñas de nuestros huéspedes
            </h1>
            <p className="mt-2 text-sm text-text-secondary">
              Publicamos únicamente comentarios reales enviados por huéspedes y
              aprobados tras su verificación.
            </p>
          </div>

          {googleReviewUrl ? (
            <a
              href={googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-brand-action bg-white px-4 py-2 text-sm font-semibold text-brand-action hover:bg-surface"
            >
              Déjanos tu reseña en Google
              <ExternalLink className="h-4 w-4" />
            </a>
          ) : null}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {summary ? (
              <div className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-surface px-5 py-4">
                <span className="text-2xl font-bold text-brand-deep">
                  {summary.average.toFixed(1)}
                </span>
                <div>
                  <div className="flex items-center gap-1 text-brand-action">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i <= Math.round(summary.average)
                            ? "fill-brand-action"
                            : ""
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-text-secondary">
                    Basado en {summary.count}{" "}
                    {summary.count === 1 ? "reseña aprobada" : "reseñas aprobadas"}
                  </p>
                </div>
              </div>
            ) : null}

            {approvedReviews.length === 0 ? (
              <div className="rounded-2xl border border-border-subtle bg-surface p-8 text-center">
                <p className="text-base font-semibold text-brand-deep">
                  Aún no hay reseñas
                </p>
                <p className="mt-1 text-sm text-text-secondary">
                  Sé el primero en compartir cómo fue tu estadía usando el
                  formulario.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {approvedReviews.map((review) => (
                  <article
                    key={review.id}
                    className="rounded-2xl border border-border-subtle bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-brand-deep">
                        {review.name}
                      </h2>
                      <div
                        className="flex items-center gap-0.5 text-brand-action"
                        aria-label={`${review.rating} de 5 estrellas`}
                      >
                        {[1, 2, 3, 4, 5].map((i) => (
                          <Star
                            key={i}
                            className={`h-4 w-4 ${
                              i <= review.rating ? "fill-brand-action" : "opacity-30"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-text-primary">
                      {review.comment}
                    </p>
                    {review.ownerReply ? (
                      <div className="mt-3 rounded-lg border border-brand-light/60 bg-surface p-3 text-xs text-brand-deep">
                        <strong>Respuesta del Hostal:</strong>{" "}
                        {review.ownerReply}
                      </div>
                    ) : null}
                    <p className="mt-3 text-[11px] text-text-secondary">
                      {new Date(review.createdAt).toLocaleDateString("es-PE", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <ReviewForm />
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
