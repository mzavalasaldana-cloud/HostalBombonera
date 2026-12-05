import { Suspense } from "react";
import { desc } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { utmLinks } from "@/db/schema";
import { getPublicSiteUrl } from "@/lib/public-constants";
import { UtmManager, type UtmLinkRow } from "@/components/panel/utm-manager";

async function UtmPanelContent() {
  await requireRole(["propietario", "marketing"]);

  let history: UtmLinkRow[] = [];
  if (process.env.DATABASE_URL) {
    try {
      const rows = await db
        .select()
        .from(utmLinks)
        .orderBy(desc(utmLinks.createdAt))
        .limit(50);
      history = rows.map((r) => ({
        id: r.id,
        name: r.name,
        basePath: r.basePath,
        source: r.source,
        medium: r.medium,
        campaign: r.campaign,
        content: r.content,
        fullUrl: r.fullUrl,
        createdAt: r.createdAt.toISOString(),
      }));
    } catch {
      history = [];
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep">
          Enlaces UTM y Códigos QR
        </h1>
        <p className="text-sm text-text-secondary">
          Genera URLs estandarizadas en minúsculas sin espacios y descarga su QR
          en PNG para redes o impresos.
        </p>
      </div>

      <UtmManager baseUrl={getPublicSiteUrl()} history={history} />
    </div>
  );
}

export default function PanelUtmPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando generador UTM...
        </div>
      }
    >
      <UtmPanelContent />
    </Suspense>
  );
}
