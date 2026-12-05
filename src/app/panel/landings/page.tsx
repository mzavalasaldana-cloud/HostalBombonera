import { Suspense } from "react";
import { sql } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { bookingFunnelEvents, reservations } from "@/db/schema";
import { getAllPostsForPanel } from "@/lib/blog";
import { formatDateTimeLima } from "@/lib/dates";
import {
  evaluateAbSample,
  getAllLandingsForPanel,
  publishDueScheduledContent,
} from "@/lib/marketing";
import { LandingsManager } from "@/components/panel/landings-manager";

async function LandingsPanelContent() {
  await requireRole(["propietario", "marketing"]);
  await publishDueScheduledContent();

  const [landings, allPosts] = await Promise.all([
    getAllLandingsForPanel(),
    getAllPostsForPanel(),
  ]);

  let visitsA = 0;
  let visitsB = 0;
  let bookingsA = 0;
  let bookingsB = 0;

  if (process.env.DATABASE_URL) {
    try {
      const visitRows = await db
        .select({
          variant: bookingFunnelEvents.abVariant,
          c: sql<number>`count(*)::int`,
        })
        .from(bookingFunnelEvents)
        .groupBy(bookingFunnelEvents.abVariant);
      for (const r of visitRows) {
        if (r.variant === "A") visitsA += r.c;
        if (r.variant === "B") visitsB += r.c;
      }

      const bookRows = await db
        .select({
          variant: reservations.abVariant,
          c: sql<number>`count(*)::int`,
        })
        .from(reservations)
        .groupBy(reservations.abVariant);
      for (const r of bookRows) {
        if (r.variant === "A") bookingsA += r.c;
        if (r.variant === "B") bookingsB += r.c;
      }
    } catch {
      // Fallback if DB columns not yet migrated
    }
  }

  const sample = evaluateAbSample(visitsA, visitsB);
  const convA = visitsA > 0 ? (bookingsA / visitsA) * 100 : 0;
  const convB = visitsB > 0 ? (bookingsB / visitsB) * 100 : 0;

  const editorialCalendar = [
    ...allPosts.map((p) => ({
      kind: "Blog" as const,
      title: p.title,
      slug: p.slug,
      status: p.editorialStatus ?? (p.published ? "publicado" : "borrador"),
      dateLabel: p.scheduledAt
        ? formatDateTimeLima(new Date(p.scheduledAt))
        : p.publishedAt
          ? formatDateTimeLima(new Date(p.publishedAt))
          : "Sin fecha",
    })),
    ...landings.map((l) => ({
      kind: "Landing" as const,
      title: l.title,
      slug: l.slug,
      status: l.editorialStatus,
      dateLabel: l.scheduledAt
        ? formatDateTimeLima(new Date(l.scheduledAt))
        : "Activa",
    })),
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep">
          Landings SEO, Ofertas SEM, A/B y Calendario Editorial
        </h1>
        <p className="text-sm text-text-secondary">
          Edita páginas de intención local, landings de anuncio sin menú y revisa
          el calendario editorial.
        </p>
      </div>

      <LandingsManager
        landings={landings}
        abStats={{
          visitsA,
          visitsB,
          bookingsA,
          bookingsB,
          convA,
          convB,
          sampleNotice: sample.notice,
        }}
        editorialCalendar={editorialCalendar}
      />
    </div>
  );
}

export default function PanelLandingsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando landings SEO...
        </div>
      }
    >
      <LandingsPanelContent />
    </Suspense>
  );
}
