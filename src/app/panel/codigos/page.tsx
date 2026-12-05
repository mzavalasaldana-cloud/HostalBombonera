import { Suspense } from "react";
import { desc, ne, sql } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { promoCodes, reservations } from "@/db/schema";
import { todayLimaISO } from "@/lib/dates";
import { toNumber } from "@/lib/money";
import { CodigosManager, type PromoCodeRow } from "@/components/panel/codigos-manager";

async function CodigosPanelContent() {
  await requireRole(["propietario", "marketing"]);

  let list: PromoCodeRow[] = [];
  if (process.env.DATABASE_URL) {
    try {
      const [rows, revRows] = await Promise.all([
        db.select().from(promoCodes).orderBy(desc(promoCodes.createdAt)),
        db
          .select({
            promoCodeId: reservations.promoCodeId,
            revenue: sql<string>`COALESCE(SUM(${reservations.total}), 0)`,
          })
          .from(reservations)
          .where(ne(reservations.status, "cancelada"))
          .groupBy(reservations.promoCodeId),
      ]);

      const revMap = new Map(
        revRows
          .filter((r) => Boolean(r.promoCodeId))
          .map((r) => [r.promoCodeId!, toNumber(r.revenue)])
      );

      list = rows.map((r) => ({
        id: r.id,
        code: r.code,
        discountType: r.discountType,
        discountValue: toNumber(r.discountValue),
        startsAt: r.startsAt,
        endsAt: r.endsAt,
        maxUses: r.maxUses,
        usesCount: r.usesCount,
        campaign: r.campaign,
        active: r.active,
        revenueGenerated: revMap.get(r.id) ?? 0,
      }));
    } catch {
      list = [];
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep">
          Códigos Promocionales
        </h1>
        <p className="text-sm text-text-secondary">
          Crea códigos de descuento porcentual o fijo para campañas y mide sus
          usos e ingresos.
        </p>
      </div>

      <CodigosManager codes={list} todayISO={todayLimaISO()} />
    </div>
  );
}

export default function PanelCodigosPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando códigos promocionales...
        </div>
      }
    >
      <CodigosPanelContent />
    </Suspense>
  );
}
