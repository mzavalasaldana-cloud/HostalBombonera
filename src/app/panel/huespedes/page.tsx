import { Suspense } from "react";
import Link from "next/link";
import { and, desc, eq, ilike, isNull, or } from "drizzle-orm";
import {
  GitMerge,
  Megaphone,
  Plus,
  Search,
  Star,
  Gift,
  CheckCircle2,
} from "lucide-react";
import { db } from "@/lib/db";
import { benefits, consents, guests, type Channel, type GuestSegment } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { CHANNEL_LABELS, SEGMENT_LABELS } from "@/lib/ui-labels";

const VALID_SEGMENTS: readonly GuestSegment[] = [
  "pareja",
  "trabajo",
  "familia",
  "turismo",
  "otro",
];

const VALID_CHANNELS: readonly Channel[] = [
  "web",
  "whatsapp",
  "recepcion",
  "telefono",
  "facebook",
  "instagram",
  "tiktok",
  "google",
  "booking",
  "otro",
];

async function HuespedesListContent({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    segment?: string;
    channel?: string;
    frequent?: string;
    promo?: string;
  }>;
}) {
  const [params, session] = await Promise.all([searchParams, requireSession()]);

  const q = params.q?.trim() ?? "";
  const segmentFilter = VALID_SEGMENTS.includes(params.segment as GuestSegment)
    ? (params.segment as GuestSegment)
    : undefined;
  const channelFilter = VALID_CHANNELS.includes(params.channel as Channel)
    ? (params.channel as Channel)
    : undefined;
  const frequentFilter =
    params.frequent === "si" || params.frequent === "no"
      ? params.frequent
      : undefined;
  const promoFilter =
    params.promo === "vigente" || params.promo === "sin_permiso"
      ? params.promo
      : undefined;

  const conditions = [];
  if (segmentFilter) {
    conditions.push(eq(guests.segment, segmentFilter));
  }
  if (channelFilter) {
    conditions.push(eq(guests.sourceChannel, channelFilter));
  }
  if (frequentFilter === "si") {
    conditions.push(eq(guests.isFrequent, true));
  } else if (frequentFilter === "no") {
    conditions.push(eq(guests.isFrequent, false));
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(guests.firstName, pattern),
        ilike(guests.lastName, pattern),
        ilike(guests.phone, pattern),
        ilike(guests.docNumber, pattern)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [guestRows, activePromoRows, unusedBenefitRows] = await Promise.all([
    db
      .select()
      .from(guests)
      .where(whereClause)
      .orderBy(desc(guests.isFrequent), desc(guests.staysCount), guests.lastName),
    db
      .select({ guestId: consents.guestId })
      .from(consents)
      .where(
        and(
          eq(consents.purpose, "promociones"),
          eq(consents.granted, true),
          isNull(consents.revokedAt)
        )
      ),
    db
      .select({ guestId: benefits.guestId })
      .from(benefits)
      .where(isNull(benefits.usedAt)),
  ]);

  const activePromoSet = new Set(activePromoRows.map((r) => r.guestId));
  const benefitCountByGuest = new Map<string, number>();
  for (const b of unusedBenefitRows) {
    benefitCountByGuest.set(
      b.guestId,
      (benefitCountByGuest.get(b.guestId) ?? 0) + 1
    );
  }

  const filteredGuests = guestRows.filter((g) => {
    const hasPromo = activePromoSet.has(g.id);
    if (promoFilter === "vigente") return hasPromo;
    if (promoFilter === "sin_permiso") return !hasPromo;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-deep">Huéspedes (CRM)</h1>
          <p className="text-sm text-text-secondary">
            {filteredGuests.length} huésped(es) · Programa de cliente frecuente
            (5+ estancias) y consentimientos Ley N.° 29733.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/panel/huespedes/difusion"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#1A7F4B] bg-white px-4 py-2 text-sm font-semibold text-[#1A7F4B] transition hover:bg-[#1A7F4B]/10"
          >
            <Megaphone className="h-4 w-4" />
            Lista de difusión
          </Link>
          {session.role === "propietario" ? (
            <Link
              href="/panel/huespedes/duplicados"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border-subtle bg-white px-4 py-2 text-sm font-semibold text-brand-action transition hover:bg-surface"
            >
              <GitMerge className="h-4 w-4" />
              Duplicados
            </Link>
          ) : null}
          <Link
            href="/panel/huespedes/nuevo"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-action-hover"
          >
            <Plus className="h-4 w-4" />
            Nuevo huésped
          </Link>
        </div>
      </div>

      {/* Filtros */}
      <form
        method="GET"
        action="/panel/huespedes"
        className="grid gap-3 rounded-xl border border-border-subtle bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-6"
      >
        <div className="lg:col-span-2">
          <label
            htmlFor="q"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Buscar (nombre, celular o documento)
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-action/60" />
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Ej. Quispe, +519..."
              className="min-h-[42px] w-full rounded-lg border border-border-subtle pl-9 pr-3 text-sm outline-none focus:border-brand-action"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="segment"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Segmento
          </label>
          <select
            id="segment"
            name="segment"
            defaultValue={segmentFilter ?? ""}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-2.5 text-sm outline-none focus:border-brand-action"
          >
            <option value="">Todos</option>
            {VALID_SEGMENTS.map((seg) => (
              <option key={seg} value={seg}>
                {SEGMENT_LABELS[seg]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="channel"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Canal de origen
          </label>
          <select
            id="channel"
            name="channel"
            defaultValue={channelFilter ?? ""}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-2.5 text-sm outline-none focus:border-brand-action"
          >
            <option value="">Todos</option>
            {VALID_CHANNELS.map((ch) => (
              <option key={ch} value={ch}>
                {CHANNEL_LABELS[ch]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="frequent"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Fidelización
          </label>
          <select
            id="frequent"
            name="frequent"
            defaultValue={frequentFilter ?? ""}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-2.5 text-sm outline-none focus:border-brand-action"
          >
            <option value="">Todos</option>
            <option value="si">Solo frecuentes (5+)</option>
            <option value="no">No frecuentes</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="promo"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Promociones
          </label>
          <select
            id="promo"
            name="promo"
            defaultValue={promoFilter ?? ""}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-2.5 text-sm outline-none focus:border-brand-action"
          >
            <option value="">Todos</option>
            <option value="vigente">Consentimiento vigente</option>
            <option value="sin_permiso">Sin consentimiento</option>
          </select>
        </div>

        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-6">
          <button
            type="submit"
            className="min-h-[42px] rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
          >
            Filtrar
          </button>
          <Link
            href="/panel/huespedes"
            className="inline-flex min-h-[42px] items-center rounded-lg border border-border-subtle px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface"
          >
            Limpiar
          </Link>
        </div>
      </form>

      {filteredGuests.length === 0 ? (
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-center text-sm text-text-secondary">
          No hay huéspedes que coincidan con los filtros seleccionados.
        </div>
      ) : (
        <>
          {/* Tarjetas móvil */}
          <div className="space-y-3 md:hidden">
            {filteredGuests.map((g) => {
              const hasPromo = activePromoSet.has(g.id);
              const availableBenefits = benefitCountByGuest.get(g.id) ?? 0;
              return (
                <Link
                  key={g.id}
                  href={`/panel/huespedes/${g.id}`}
                  className="block rounded-xl border border-border-subtle bg-white p-4 shadow-xs transition hover:border-brand-action/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-brand-action">
                        {g.firstName} {g.lastName}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {g.phone ?? "Sin celular"} · {SEGMENT_LABELS[g.segment]}{" "}
                        · {CHANNEL_LABELS[g.sourceChannel]}
                      </p>
                    </div>
                    <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-brand-action">
                      {g.staysCount} est.
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                    {g.isFrequent ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-light/20 px-2 py-0.5 font-semibold text-brand-action">
                        <Star className="h-3 w-3 text-brand-deep" /> Frecuente
                      </span>
                    ) : null}
                    {availableBenefits > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-900">
                        <Gift className="h-3 w-3" /> {availableBenefits} benef.
                      </span>
                    ) : null}
                    {hasPromo ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#1A7F4B]/15 px-2 py-0.5 font-semibold text-[#1A7F4B]">
                        <CheckCircle2 className="h-3 w-3" /> Promo vigente
                      </span>
                    ) : null}
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Tabla escritorio */}
          <div className="hidden overflow-x-auto rounded-xl border border-border-subtle bg-white shadow-xs md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-surface text-xs font-semibold uppercase text-text-secondary">
                  <th className="px-4 py-3">Huésped</th>
                  <th className="px-4 py-3">Celular / Doc.</th>
                  <th className="px-4 py-3">Segmento / Canal</th>
                  <th className="px-4 py-3">Estancias</th>
                  <th className="px-4 py-3">Promociones</th>
                  <th className="px-4 py-3 text-right">Ficha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filteredGuests.map((g) => {
                  const hasPromo = activePromoSet.has(g.id);
                  const availableBenefits = benefitCountByGuest.get(g.id) ?? 0;
                  return (
                    <tr key={g.id} className="hover:bg-surface/60">
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-text-primary">
                            {g.firstName} {g.lastName}
                          </span>
                          {g.isFrequent ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-brand-light/20 px-2 py-0.5 text-[11px] font-bold text-brand-action">
                              <Star className="h-3 w-3 text-brand-deep" />{" "}
                              Frecuente
                            </span>
                          ) : null}
                          {availableBenefits > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
                              <Gift className="h-3 w-3" /> Beneficio
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-text-primary">
                          {g.phone ?? "—"}
                        </p>
                        <p className="text-text-secondary">
                          {g.docType && g.docNumber
                            ? `${g.docType}: ${g.docNumber}`
                            : "Sin documento"}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium">
                          {SEGMENT_LABELS[g.segment]}
                        </p>
                        <p className="text-text-secondary">
                          {CHANNEL_LABELS[g.sourceChannel]}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-brand-action">
                        {g.staysCount}
                      </td>
                      <td className="px-4 py-3">
                        {hasPromo ? (
                          <span className="inline-block rounded-full bg-[#1A7F4B]/15 px-2.5 py-0.5 text-xs font-semibold text-[#1A7F4B]">
                            Vigente
                          </span>
                        ) : (
                          <span className="inline-block rounded-full bg-stone-100 px-2.5 py-0.5 text-xs text-stone-600">
                            No autorizado
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/panel/huespedes/${g.id}`}
                          className="inline-flex min-h-[36px] items-center rounded-lg border border-brand-action px-3 py-1 text-xs font-semibold text-brand-action hover:bg-brand-action hover:text-white"
                        >
                          Ver ficha
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default function HuespedesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    segment?: string;
    channel?: string;
    frequent?: string;
    promo?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando lista de huéspedes...
        </div>
      }
    >
      <HuespedesListContent searchParams={searchParams} />
    </Suspense>
  );
}
