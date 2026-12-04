import { Suspense } from "react";
import Link from "next/link";
import { and, count, desc, eq, gte, ilike, lte, or } from "drizzle-orm";
import { Plus, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { db } from "@/lib/db";
import {
  guests,
  reservations,
  rooms,
  roomTypes,
  type Channel,
  type ReservationStatus,
} from "@/db/schema";
import { formatDateLima, parseLimaDateInput } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { computeReservationBalance } from "@/lib/reservations";
import {
  CHANNEL_LABELS,
  RESERVATION_STATUS_BADGE,
  RESERVATION_STATUS_LABELS,
} from "@/lib/ui-labels";

const PAGE_SIZE = 15;

const VALID_STATUSES: readonly ReservationStatus[] = [
  "pendiente_pago",
  "confirmada",
  "en_casa",
  "finalizada",
  "cancelada",
  "no_show",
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

function buildPageHref(
  params: Record<string, string | undefined>,
  targetPage: number
): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v && k !== "page") qs.set(k, v);
  }
  qs.set("page", String(targetPage));
  return `/panel/reservas?${qs.toString()}`;
}

async function ReservasListContent({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    channel?: string;
    from?: string;
    to?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const statusFilter = VALID_STATUSES.includes(
    params.status as ReservationStatus
  )
    ? (params.status as ReservationStatus)
    : undefined;
  const channelFilter = VALID_CHANNELS.includes(params.channel as Channel)
    ? (params.channel as Channel)
    : undefined;
  const fromIso = params.from ? parseLimaDateInput(params.from) : null;
  const toIso = params.to ? parseLimaDateInput(params.to) : null;

  const pageNum = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const conditions = [];
  if (statusFilter) {
    conditions.push(eq(reservations.status, statusFilter));
  }
  if (channelFilter) {
    conditions.push(eq(reservations.channel, channelFilter));
  }
  if (fromIso) {
    conditions.push(gte(reservations.checkIn, fromIso));
  }
  if (toIso) {
    conditions.push(lte(reservations.checkIn, toIso));
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(reservations.code, pattern),
        ilike(guests.firstName, pattern),
        ilike(guests.lastName, pattern),
        ilike(guests.phone, pattern)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ totalCount }] = await db
    .select({ totalCount: count() })
    .from(reservations)
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .where(whereClause);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(pageNum, totalPages);
  const offset = (currentPage - 1) * PAGE_SIZE;

  const rows = await db
    .select({
      id: reservations.id,
      code: reservations.code,
      checkIn: reservations.checkIn,
      checkOut: reservations.checkOut,
      nights: reservations.nights,
      total: reservations.total,
      paid: reservations.paid,
      status: reservations.status,
      paymentReported: reservations.paymentReported,
      channel: reservations.channel,
      roomNumber: rooms.number,
      typeName: roomTypes.name,
      guestFirst: guests.firstName,
      guestLast: guests.lastName,
      guestPhone: guests.phone,
    })
    .from(reservations)
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .innerJoin(rooms, eq(reservations.roomId, rooms.id))
    .innerJoin(roomTypes, eq(reservations.roomTypeId, roomTypes.id))
    .where(whereClause)
    .orderBy(desc(reservations.checkIn), desc(reservations.createdAt))
    .limit(PAGE_SIZE)
    .offset(offset);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-deep">Reservas</h1>
          <p className="text-sm text-text-secondary">
            {totalCount} reserva(s) encontrada(s) · Página {currentPage} de{" "}
            {totalPages}
          </p>
        </div>

        <Link
          href="/panel/reservas/nueva"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
        >
          <Plus className="h-4 w-4" />
          Nueva reserva
        </Link>
      </div>

      {/* Filtros y búsqueda */}
      <form
        method="GET"
        action="/panel/reservas"
        className="grid gap-3 rounded-xl border border-border-subtle bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-6"
      >
        <div className="lg:col-span-2">
          <label
            htmlFor="q"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Buscar (código, huésped o celular)
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-action/60" />
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Ej. LB-7K3Q o Quispe..."
              className="min-h-[42px] w-full rounded-lg border border-border-subtle pl-9 pr-3 text-sm outline-none focus:border-brand-action"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="status"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Estado
          </label>
          <select
            id="status"
            name="status"
            defaultValue={statusFilter ?? ""}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-2.5 text-sm outline-none focus:border-brand-action"
          >
            <option value="">Todos</option>
            {VALID_STATUSES.map((st) => (
              <option key={st} value={st}>
                {RESERVATION_STATUS_LABELS[st]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="channel"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Canal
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
            htmlFor="from"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Ingreso desde
          </label>
          <input
            id="from"
            name="from"
            type="date"
            defaultValue={fromIso ?? ""}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-2.5 text-sm outline-none focus:border-brand-action"
          />
        </div>

        <div className="flex flex-col justify-end gap-2 sm:flex-row lg:flex-col">
          <div>
            <label
              htmlFor="to"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              Hasta
            </label>
            <input
              id="to"
              name="to"
              type="date"
              defaultValue={toIso ?? ""}
              className="min-h-[42px] w-full rounded-lg border border-border-subtle px-2.5 text-sm outline-none focus:border-brand-action"
            />
          </div>
        </div>

        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-6">
          <button
            type="submit"
            className="min-h-[42px] rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
          >
            Aplicar filtros
          </button>
          <Link
            href="/panel/reservas"
            className="inline-flex min-h-[42px] items-center rounded-lg border border-border-subtle px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface"
          >
            Limpiar
          </Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-center text-sm text-text-secondary">
          No hay reservas que coincidan con los filtros seleccionados.
        </div>
      ) : (
        <>
          {/* Tarjetas móvil */}
          <div className="space-y-3 md:hidden">
            {rows.map((r) => {
              const balance = computeReservationBalance(r.total, r.paid);
              return (
                <Link
                  key={r.id}
                  href={`/panel/reservas/${r.id}`}
                  className="block rounded-xl border border-border-subtle bg-white p-4 shadow-xs transition hover:border-brand-action/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-brand-action">
                        {r.code} · Hab. {r.roomNumber}
                      </p>
                      <p className="text-sm font-semibold text-text-primary">
                        {r.guestFirst} {r.guestLast}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {formatDateLima(r.checkIn)} → {formatDateLima(r.checkOut)}{" "}
                        ({r.nights} noche{r.nights === 1 ? "" : "s"})
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${RESERVATION_STATUS_BADGE[r.status]}`}
                      >
                        {RESERVATION_STATUS_LABELS[r.status]}
                      </span>
                      {r.status === "pendiente_pago" && r.paymentReported ? (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                          Pago reportado
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-border-subtle pt-2 text-xs">
                    <span className="text-text-secondary">
                      Canal: {CHANNEL_LABELS[r.channel]}
                    </span>
                    <span className="font-semibold text-text-primary">
                      Total {formatMoney(r.total)} ·{" "}
                      <span
                        className={
                          balance > 0 ? "text-amber-700" : "text-emerald-700"
                        }
                      >
                        Saldo {formatMoney(balance)}
                      </span>
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Tabla escritorio / tablet */}
          <div className="hidden overflow-x-auto rounded-xl border border-border-subtle bg-white shadow-xs md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-surface text-xs font-semibold uppercase text-text-secondary">
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Huésped</th>
                  <th className="px-4 py-3">Habitación</th>
                  <th className="px-4 py-3">Estancia</th>
                  <th className="px-4 py-3">Canal</th>
                  <th className="px-4 py-3">Total / Saldo</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {rows.map((r) => {
                  const balance = computeReservationBalance(r.total, r.paid);
                  return (
                    <tr key={r.id} className="hover:bg-surface/60">
                      <td className="px-4 py-3 font-bold text-brand-action">
                        {r.code}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-text-primary">
                          {r.guestFirst} {r.guestLast}
                        </p>
                        {r.guestPhone ? (
                          <p className="text-xs text-text-secondary">
                            {r.guestPhone}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold">Hab. {r.roomNumber}</span>
                        <p className="text-xs text-text-secondary">{r.typeName}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p>{formatDateLima(r.checkIn)}</p>
                        <p className="text-text-secondary">
                          al {formatDateLima(r.checkOut)} ({r.nights} n.)
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {CHANNEL_LABELS[r.channel]}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold text-text-primary">
                          {formatMoney(r.total)}
                        </p>
                        <p
                          className={
                            balance > 0 ? "text-amber-700" : "text-emerald-700"
                          }
                        >
                          Saldo {formatMoney(balance)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${RESERVATION_STATUS_BADGE[r.status]}`}
                          >
                            {RESERVATION_STATUS_LABELS[r.status]}
                          </span>
                          {r.status === "pendiente_pago" && r.paymentReported ? (
                            <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                              Pago reportado
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/panel/reservas/${r.id}`}
                          className="inline-flex min-h-[36px] items-center rounded-lg border border-brand-action px-3 py-1 text-xs font-semibold text-brand-action hover:bg-brand-action hover:text-white"
                        >
                          Gestionar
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

      {/* Paginación */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-white px-4 py-3 text-sm">
          <span className="text-xs text-text-secondary">
            Página {currentPage} de {totalPages}
          </span>
          <div className="flex gap-2">
            {currentPage > 1 ? (
              <Link
                href={buildPageHref(params, currentPage - 1)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-medium text-brand-action hover:bg-surface"
              >
                <ChevronLeft className="h-4 w-4" /> Anterior
              </Link>
            ) : null}
            {currentPage < totalPages ? (
              <Link
                href={buildPageHref(params, currentPage + 1)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-medium text-brand-action hover:bg-surface"
              >
                Siguiente <ChevronRight className="h-4 w-4" />
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function ReservasPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    channel?: string;
    from?: string;
    to?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando reservas...
        </div>
      }
    >
      <ReservasListContent searchParams={searchParams} />
    </Suspense>
  );
}
