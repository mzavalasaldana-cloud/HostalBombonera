import { Suspense } from "react";
import { desc, eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  complaints,
  guests,
  npsResponses,
  replyTemplates,
  reservations,
  reviews,
} from "@/db/schema";
import { ReputacionHub } from "@/components/panel/reputacion-hub";

async function ReputacionContent() {
  const session = await requireRole(["propietario", "recepcion", "marketing"]);

  let npsScore: number | null = null;
  let npsTotal = 0;
  let avgReviewResponseHours: number | null = null;
  let avgComplaintResponseHours: number | null = null;
  let detractorCases: Array<{
    id: string;
    reservationCode: string;
    guestName: string;
    score: number;
    improvement: string | null;
    caseStatus: string;
    caseNotes: string | null;
  }> = [];
  let recentReviews: Array<{
    id: string;
    name: string;
    rating: number;
    comment: string;
    tags: string[];
  }> = [];
  let tagCounts: Array<{ tag: string; count: number }> = [];
  let templates: Array<{
    id: string;
    title: string;
    category: string;
    body: string;
    approvedByOwner: boolean;
  }> = [];

  if (process.env.DATABASE_URL) {
    try {
      const [npsRows, revRows, compRows, tplRows] = await Promise.all([
        db
          .select({
            id: npsResponses.id,
            score: npsResponses.score,
            improvement: npsResponses.improvement,
            isDetractorCase: npsResponses.isDetractorCase,
            caseStatus: npsResponses.caseStatus,
            caseNotes: npsResponses.caseNotes,
            respondedAt: npsResponses.respondedAt,
            reservationCode: reservations.code,
            guestFirst: guests.firstName,
            guestLast: guests.lastName,
          })
          .from(npsResponses)
          .innerJoin(reservations, eq(npsResponses.reservationId, reservations.id))
          .innerJoin(guests, eq(reservations.guestId, guests.id))
          .orderBy(desc(npsResponses.createdAt)),
        db.select().from(reviews).orderBy(desc(reviews.createdAt)).limit(30),
        db.select().from(complaints).orderBy(desc(complaints.createdAt)).limit(50),
        db.select().from(replyTemplates).orderBy(desc(replyTemplates.createdAt)),
      ]);

      const responded = npsRows.filter((r) => typeof r.score === "number");
      npsTotal = responded.length;
      if (npsTotal > 0) {
        const promoters = responded.filter((r) => (r.score ?? 0) >= 9).length;
        const detractors = responded.filter((r) => (r.score ?? 0) <= 6).length;
        npsScore = Math.round(((promoters - detractors) / npsTotal) * 100);
      }

      detractorCases = responded
        .filter((r) => r.isDetractorCase)
        .map((r) => ({
          id: r.id,
          reservationCode: r.reservationCode,
          guestName: `${r.guestFirst} ${r.guestLast}`,
          score: r.score ?? 0,
          improvement: r.improvement,
          caseStatus: r.caseStatus,
          caseNotes: r.caseNotes,
        }));

      const revDiffs = revRows
        .filter((r) => r.firstRespondedAt || r.ownerRepliedAt)
        .map(
          (r) =>
            ((r.firstRespondedAt ?? r.ownerRepliedAt)!.getTime() -
              r.createdAt.getTime()) /
            3600000
        );
      if (revDiffs.length > 0) {
        avgReviewResponseHours =
          revDiffs.reduce((a, b) => a + b, 0) / revDiffs.length;
      }

      const compDiffs = compRows
        .filter((c) => c.respondedAt)
        .map((c) => (c.respondedAt!.getTime() - c.createdAt.getTime()) / 3600000);
      if (compDiffs.length > 0) {
        avgComplaintResponseHours =
          compDiffs.reduce((a, b) => a + b, 0) / compDiffs.length;
      }

      const tagMap = new Map<string, number>();
      recentReviews = revRows.map((r) => {
        const tags = Array.isArray(r.tags) ? r.tags : [];
        for (const t of tags) {
          tagMap.set(t, (tagMap.get(t) ?? 0) + 1);
        }
        return {
          id: r.id,
          name: r.name,
          rating: r.rating,
          comment: r.comment,
          tags,
        };
      });
      tagCounts = Array.from(tagMap.entries())
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count);

      templates = tplRows.map((t) => ({
        id: t.id,
        title: t.title,
        category: t.category,
        body: t.body,
        approvedByOwner: t.approvedByOwner,
      }));
    } catch {
      // Fallback
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep">
          Reputación y Calidad (NPS)
        </h1>
        <p className="text-sm text-text-secondary">
          Monitorea el NPS post-estancia, tiempos de primera respuesta, temas
          frecuentes y plantillas aprobadas.
        </p>
      </div>

      <ReputacionHub
        isOwner={session.role === "propietario"}
        npsScore={npsScore}
        npsTotal={npsTotal}
        avgReviewResponseHours={avgReviewResponseHours}
        avgComplaintResponseHours={avgComplaintResponseHours}
        detractorCases={detractorCases}
        recentReviews={recentReviews}
        tagCounts={tagCounts}
        templates={templates}
      />
    </div>
  );
}

export default function PanelReputacionPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando módulo de reputación...
        </div>
      }
    >
      <ReputacionContent />
    </Suspense>
  );
}
