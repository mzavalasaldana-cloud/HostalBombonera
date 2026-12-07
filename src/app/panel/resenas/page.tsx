import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getAllReviewsForPanel } from "@/lib/reviews";
import { ReviewsModerator } from "@/components/panel/reviews-moderator";

async function ReviewsPanelContent() {
  const session = await requireRole(["propietario", "recepcion", "marketing"]);
  const allReviews = await getAllReviewsForPanel();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep">
          Moderación de Reseñas
        </h1>
        <p className="text-sm text-text-secondary">
          Aprueba o rechaza las reseñas enviadas desde la web pública antes de
          mostrarlas.
        </p>
      </div>

      <ReviewsModerator initialReviews={allReviews} role={session.role} />
    </div>
  );
}

export default function PanelResenasPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando reseñas...
        </div>
      }
    >
      <ReviewsPanelContent />
    </Suspense>
  );
}
