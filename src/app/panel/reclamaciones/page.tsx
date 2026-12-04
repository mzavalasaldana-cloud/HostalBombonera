import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getComplaintsForPanel } from "@/lib/complaints";
import { ComplaintsManager } from "@/components/panel/complaints-manager";

async function ReclamacionesPanelContent() {
  await requireRole(["propietario", "recepcion"]);
  const rows = await getComplaintsForPanel();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep">
          Libro de Reclamaciones — Gestión
        </h1>
        <p className="text-sm text-text-secondary">
          Seguimiento de hojas registradas, control de plazo legal de 15 días
          hábiles y registro de respuesta.
        </p>
      </div>

      <ComplaintsManager initialRows={rows} />
    </div>
  );
}

export default function PanelReclamacionesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando Libro de Reclamaciones...
        </div>
      }
    >
      <ReclamacionesPanelContent />
    </Suspense>
  );
}
