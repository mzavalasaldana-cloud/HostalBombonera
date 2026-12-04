import { Suspense } from "react";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { db } from "@/lib/db";
import { guests } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { MergeGuestsForm } from "@/components/panel/merge-guests-form";

async function DuplicadosContent() {
  await requireRole(["propietario"]);

  const allGuests = await db
    .select({
      id: guests.id,
      firstName: guests.firstName,
      lastName: guests.lastName,
      phone: guests.phone,
      staysCount: guests.staysCount,
    })
    .from(guests)
    .orderBy(asc(guests.lastName), asc(guests.firstName));

  // Detectar posibles duplicados por nombre completo normalizado
  const byName = new Map<string, typeof allGuests>();
  for (const g of allGuests) {
    const key = `${g.firstName.trim().toLowerCase()} ${g.lastName.trim().toLowerCase()}`;
    const list = byName.get(key) ?? [];
    list.push(g);
    byName.set(key, list);
  }

  const candidateGroups = Array.from(byName.values()).filter(
    (group) => group.length > 1
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/panel/huespedes"
          className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-brand-action hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Volver a huéspedes
        </Link>
        <h1 className="text-2xl font-bold text-brand-deep">
          Fusionar huéspedes duplicados (Solo propietario)
        </h1>
        <p className="text-sm text-text-secondary">
          Unifica reservas, consentimientos, beneficios y conversaciones de
          WhatsApp en una sola ficha.
        </p>
      </div>

      {candidateGroups.length > 0 ? (
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            Posibles duplicados por nombre detectados ({candidateGroups.length})
          </div>
          <ul className="mt-2 space-y-1 text-xs">
            {candidateGroups.map((group, idx) => (
              <li key={idx}>
                •{" "}
                {group
                  .map(
                    (g) =>
                      `${g.firstName} ${g.lastName} (${g.phone ?? "sin cel."}, ${g.staysCount} est.)`
                  )
                  .join("  ↔  ")}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="rounded-xl border border-border-subtle bg-white p-4 text-xs text-text-secondary">
          No se detectaron nombres repetidos automáticamente. Puedes seleccionar
          manualmente dos registros abajo si deseas fusionarlos.
        </p>
      )}

      <MergeGuestsForm
        guests={allGuests}
        defaultPrimaryId={candidateGroups[0]?.[0]?.id}
        defaultDuplicateId={candidateGroups[0]?.[1]?.id}
      />
    </div>
  );
}

export default function DuplicadosPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Verificando permisos de propietario...
        </div>
      }
    >
      <DuplicadosContent />
    </Suspense>
  );
}
