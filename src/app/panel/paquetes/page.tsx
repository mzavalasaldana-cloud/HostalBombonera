import { Suspense } from "react";
import { desc, eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { packages, roomTypes } from "@/db/schema";
import { todayLimaISO } from "@/lib/dates";
import { toNumber } from "@/lib/money";
import { PaquetesManager } from "@/components/panel/paquetes-manager";

async function PaquetesPanelContent() {
  await requireRole(["propietario", "marketing"]);

  let rtList: Array<{ id: string; name: string; basePrice: number }> = [];
  let pkgList: Array<{
    id: string;
    name: string;
    roomTypeName: string;
    nights: number;
    normalPrice: number;
    packagePrice: number;
    startsAt: string;
    endsAt: string;
    active: boolean;
    includedLabel: string;
  }> = [];

  if (process.env.DATABASE_URL) {
    try {
      const [rts, pkgs] = await Promise.all([
        db.select().from(roomTypes),
        db
          .select({
            id: packages.id,
            name: packages.name,
            nights: packages.nights,
            packagePrice: packages.packagePrice,
            startsAt: packages.startsAt,
            endsAt: packages.endsAt,
            active: packages.active,
            includedProducts: packages.includedProducts,
            roomTypeName: roomTypes.name,
            basePrice: roomTypes.basePrice,
          })
          .from(packages)
          .innerJoin(roomTypes, eq(packages.roomTypeId, roomTypes.id))
          .orderBy(desc(packages.createdAt)),
      ]);

      rtList = rts.map((r) => ({
        id: r.id,
        name: r.name,
        basePrice: toNumber(r.basePrice),
      }));

      pkgList = pkgs.map((p) => ({
        id: p.id,
        name: p.name,
        roomTypeName: p.roomTypeName,
        nights: p.nights,
        normalPrice: toNumber(p.basePrice) * p.nights,
        packagePrice: toNumber(p.packagePrice),
        startsAt: p.startsAt,
        endsAt: p.endsAt,
        active: p.active,
        includedLabel: (p.includedProducts ?? []).map((x) => x.name).join(", "),
      }));
    } catch {
      // Fallback
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep">
          Paquetes de Hospedaje
        </h1>
        <p className="text-sm text-text-secondary">
          Combina noches de habitación y productos con tarifa transparente vs.
          precio normal.
        </p>
      </div>

      <PaquetesManager
        roomTypes={rtList}
        packagesList={pkgList}
        todayISO={todayLimaISO()}
      />
    </div>
  );
}

export default function PanelPaquetesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando paquetes...
        </div>
      }
    >
      <PaquetesPanelContent />
    </Suspense>
  );
}
