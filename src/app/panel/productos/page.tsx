import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getAllProductsForPanel } from "@/lib/store";
import { ProductsManager } from "@/components/panel/products-manager";

async function ProductosPanelContent() {
  const session = await requireRole(["propietario", "recepcion", "marketing"]);
  const { categories, products } = await getAllProductsForPanel();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep">
          Bar y Tienda — Productos e Inventario
        </h1>
        <p className="text-sm text-text-secondary">
          Administra el catálogo, precios reales, extras de reserva y ajustes de
          stock con trazabilidad.
        </p>
      </div>

      <ProductsManager
        categories={categories}
        initialProducts={products}
        canEditCatalog={
          session.role === "propietario" || session.role === "marketing"
        }
      />
    </div>
  );
}

export default function PanelProductosPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando productos...
        </div>
      }
    >
      <ProductosPanelContent />
    </Suspense>
  );
}
