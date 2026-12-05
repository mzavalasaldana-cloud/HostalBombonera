import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getAllPromotionsForPanel } from "@/lib/promotions";
import { PromotionsManager } from "@/components/panel/promotions-manager";

async function PromosPanelContent() {
  await requireRole(["propietario", "marketing"]);
  const promos = await getAllPromotionsForPanel();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep">
          Promociones Programadas (Solo propietario)
        </h1>
        <p className="text-sm text-text-secondary">
          Configura banners temporales que aparecen y desaparecen
          automáticamente en la portada y en /habitaciones según su fecha.
        </p>
      </div>

      <PromotionsManager initialPromos={promos} />
    </div>
  );
}

export default function PanelPromocionesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando promociones...
        </div>
      }
    >
      <PromosPanelContent />
    </Suspense>
  );
}
