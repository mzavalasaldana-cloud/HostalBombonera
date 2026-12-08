import { Suspense } from "react";
import Link from "next/link";
import { and, asc, desc, eq, gt, gte, isNotNull, isNull, or, sql } from "drizzle-orm";
import {
  LogIn,
  LogOut,
  Users,
  BedDouble,
  Clock,
  MessageCircle,
  AlertTriangle,
  Plus,
  CalendarDays,
  CheckCircle2,
  ArrowRight,
  Megaphone,
  Tag,
  Star,
  Smile,
  Globe,
  ShoppingCart,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  bookingFunnelEvents,
  guests,
  landingPages,
  npsResponses,
  promoCodes,
  reservations,
  reviews,
  rooms,
  roomTypes,
  waConversations,
} from "@/db/schema";
import { formatDateLima, formatDateTimeLima, todayLimaISO } from "@/lib/dates";
import { getComplaintsForPanel } from "@/lib/complaints";
import { getPendingPaymentProofs } from "@/lib/payment-proofs";
import { getRoomBoardData } from "@/lib/room-board";
import { RoomBoard } from "@/components/panel/room-board";
import { formatMoney } from "@/lib/money";
import { computeReservationBalance } from "@/lib/reservations";
import {
  CHANNEL_LABELS,
  RESERVATION_STATUS_BADGE,
  RESERVATION_STATUS_LABELS,
} from "@/lib/ui-labels";
import { updateRoomStatusAction } from "./actions";

async function MarketingHomeSummary({ error }: { error?: string }) {
  const today = todayLimaISO();
  const monthStart = `${today.slice(0, 7)}-01`;

  let utmRows: Array<{ source: string; count: number }> = [];
  let promoUsesTotal = 0;
  let activePromosCount = 0;
  let pendingReviewsCount = 0;
  let npsAvg: number | null = null;
  let npsTotal = 0;
  let topLandings: Array<{ slug: string; title: string; visits: number }> = [];
  let abandonedCount = 0;

  if (process.env.DATABASE_URL) {
    const monthStartDate = new Date(`${monthStart}T00:00:00-05:00`);
    const [
      utmAgg,
      promoRows,
      revPending,
      npsRows,
      landingRows,
      funnelRows,
    ] = await Promise.all([
      db
        .select({
          source: sql<string>`coalesce(${reservations.utmSource}, 'directo')`,
          count: sql<number>`count(*)::int`,
        })
        .from(reservations)
        .where(gte(reservations.createdAt, monthStartDate))
        .groupBy(sql`coalesce(${reservations.utmSource}, 'directo')`)
        .orderBy(sql`count(*) desc`),
      db
        .select({
          usesCount: promoCodes.usesCount,
          active: promoCodes.active,
        })
        .from(promoCodes),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(reviews)
        .where(eq(reviews.approved, false)),
      db
        .select({ score: npsResponses.score })
        .from(npsResponses)
        .where(isNotNull(npsResponses.score)),
      db
        .select({
          slug: landingPages.slug,
          title: landingPages.title,
        })
        .from(landingPages)
        .where(eq(landingPages.published, true))
        .orderBy(desc(landingPages.updatedAt))
        .limit(6),
      db
        .select({
          step: bookingFunnelEvents.step,
          abSlug: bookingFunnelEvents.abSlug,
        })
        .from(bookingFunnelEvents)
        .where(gte(bookingFunnelEvents.createdAt, monthStartDate)),
    ]);

    utmRows = utmAgg;
    promoUsesTotal = promoRows.reduce((acc, r) => acc + r.usesCount, 0);
    activePromosCount = promoRows.filter((r) => r.active).length;
    pendingReviewsCount = revPending[0]?.count ?? 0;

    const validScores = npsRows
      .map((r) => r.score)
      .filter((s): s is number => typeof s === "number");
    npsTotal = validScores.length;
    npsAvg =
      npsTotal > 0
        ? Number(
            (validScores.reduce((a, b) => a + b, 0) / npsTotal).toFixed(1)
          )
        : null;

    const landingVisits = new Map<string, number>();
    let startedSteps = 0;
    let completedSteps = 0;
    for (const ev of funnelRows) {
      if (ev.abSlug) {
        landingVisits.set(
          ev.abSlug,
          (landingVisits.get(ev.abSlug) ?? 0) + 1
        );
      }
      if (ev.step === "datos" || ev.step === "pago") startedSteps += 1;
      if (ev.step === "confirmada") completedSteps += 1;
    }
    abandonedCount = Math.max(0, startedSteps - completedSteps);

    topLandings = landingRows
      .map((l) => ({
        slug: l.slug,
        title: l.title,
        visits: landingVisits.get(l.slug) ?? 0,
      }))
      .sort((a, b) => b.visits - a.visits)
      .slice(0, 5);
  }

  return (
    <div className="space-y-6">
      {error === "sin_permiso" ? (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
          <span>No tienes permisos para acceder a esa sección operativa.</span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-deep">
            Resumen de Marketing
          </h1>
          <p className="text-sm text-text-secondary">
            Métricas agregadas del mes · {formatDateLima(today)} (sin datos
            personales de huéspedes)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/panel/utm"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border-subtle bg-white px-4 py-2 text-sm font-semibold text-brand-action hover:bg-surface"
          >
            <Megaphone className="h-4 w-4" />
            Enlaces UTM
          </Link>
          <Link
            href="/panel/codigos"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
          >
            <Tag className="h-4 w-4" />
            Códigos promo
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          href="/panel/codigos"
          className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs transition hover:border-brand-action/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Códigos promo usados
            </span>
            <Tag className="h-4 w-4 text-brand-action" />
          </div>
          <p className="mt-2 text-3xl font-bold text-brand-action">
            {promoUsesTotal}
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            {activePromosCount} código(s) activo(s)
          </p>
        </Link>

        <Link
          href="/panel/resenas"
          className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs transition hover:border-brand-action/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Reseñas nuevas (pendientes)
            </span>
            <Star className="h-4 w-4 text-brand-action" />
          </div>
          <p className="mt-2 text-3xl font-bold text-brand-action">
            {pendingReviewsCount}
          </p>
        </Link>

        <Link
          href="/panel/reputacion"
          className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs transition hover:border-brand-action/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              NPS promedio
            </span>
            <Smile className="h-4 w-4 text-brand-action" />
          </div>
          <p className="mt-2 text-3xl font-bold text-brand-action">
            {npsAvg !== null ? `${npsAvg}/10` : "—"}
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            {npsTotal} respuesta(s)
          </p>
        </Link>

        <Link
          href="/panel/abandonadas"
          className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs transition hover:border-brand-action/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Reservas abandonadas (mes)
            </span>
            <ShoppingCart className="h-4 w-4 text-brand-action" />
          </div>
          <p className="mt-2 text-3xl font-bold text-brand-action">
            {abandonedCount}
          </p>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-semibold text-brand-deep">
            <Megaphone className="h-4 w-4 text-brand-action" />
            Reservas por origen UTM del mes
          </h2>
          {utmRows.length === 0 ? (
            <p className="mt-3 text-sm text-text-secondary">
              Aún no hay reservas registradas este mes.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border-subtle text-sm">
              {utmRows.map((row) => (
                <li
                  key={row.source}
                  className="flex items-center justify-between py-2.5"
                >
                  <span className="font-medium text-text-primary">
                    {row.source}
                  </span>
                  <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold text-brand-action">
                    {row.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-semibold text-brand-deep">
            <Globe className="h-4 w-4 text-brand-action" />
            Landings más visitadas
          </h2>
          {topLandings.length === 0 ? (
            <p className="mt-3 text-sm text-text-secondary">
              Aún no hay visitas registradas en landings este mes.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border-subtle text-sm">
              {topLandings.map((l) => (
                <li
                  key={l.slug}
                  className="flex items-center justify-between py-2.5"
                >
                  <span className="truncate font-medium text-text-primary">
                    {l.title}
                  </span>
                  <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold text-brand-action">
                    {l.visits} vistas
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

async function HoyContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  if (session?.role === "marketing") {
    return <MarketingHomeSummary error={params.error} />;
  }

  const today = todayLimaISO();
  const now = new Date();

  const [
    arrivals,
    departures,
    inHouse,
    pendingPayments,
    roomStatusRows,
    cleaningRooms,
    handoffConvs,
    complaintRows,
    pendingProofs,
    roomBoard,
  ] = await Promise.all([
    db
      .select({
        id: reservations.id,
        code: reservations.code,
        status: reservations.status,
        total: reservations.total,
        paid: reservations.paid,
        arrivalTime: reservations.arrivalTime,
        roomNumber: rooms.number,
        guestFirst: guests.firstName,
        guestLast: guests.lastName,
        channel: reservations.channel,
      })
      .from(reservations)
      .innerJoin(rooms, eq(reservations.roomId, rooms.id))
      .innerJoin(guests, eq(reservations.guestId, guests.id))
      .where(
        and(
          eq(reservations.checkIn, today),
          or(
            eq(reservations.status, "confirmada"),
            eq(reservations.status, "pendiente_pago")
          )
        )
      )
      .orderBy(asc(rooms.number)),
    db
      .select({
        id: reservations.id,
        code: reservations.code,
        total: reservations.total,
        paid: reservations.paid,
        roomNumber: rooms.number,
        guestFirst: guests.firstName,
        guestLast: guests.lastName,
      })
      .from(reservations)
      .innerJoin(rooms, eq(reservations.roomId, rooms.id))
      .innerJoin(guests, eq(reservations.guestId, guests.id))
      .where(
        and(
          eq(reservations.checkOut, today),
          eq(reservations.status, "en_casa")
        )
      )
      .orderBy(asc(rooms.number)),
    db
      .select({
        id: reservations.id,
        code: reservations.code,
        checkOut: reservations.checkOut,
        total: reservations.total,
        paid: reservations.paid,
        roomNumber: rooms.number,
        typeName: roomTypes.name,
        guestFirst: guests.firstName,
        guestLast: guests.lastName,
      })
      .from(reservations)
      .innerJoin(rooms, eq(reservations.roomId, rooms.id))
      .innerJoin(roomTypes, eq(reservations.roomTypeId, roomTypes.id))
      .innerJoin(guests, eq(reservations.guestId, guests.id))
      .where(eq(reservations.status, "en_casa"))
      .orderBy(asc(rooms.number)),
    db
      .select({
        id: reservations.id,
        code: reservations.code,
        checkIn: reservations.checkIn,
        total: reservations.total,
        deposit: reservations.deposit,
        paid: reservations.paid,
        paymentReported: reservations.paymentReported,
        roomNumber: rooms.number,
        guestFirst: guests.firstName,
        guestLast: guests.lastName,
        channel: reservations.channel,
      })
      .from(reservations)
      .innerJoin(rooms, eq(reservations.roomId, rooms.id))
      .innerJoin(guests, eq(reservations.guestId, guests.id))
      .where(
        and(
          eq(reservations.status, "pendiente_pago"),
          or(
            eq(reservations.paymentReported, true),
            isNull(reservations.holdExpiresAt),
            gt(reservations.holdExpiresAt, now)
          )
        )
      )
      .orderBy(desc(reservations.paymentReported), asc(reservations.checkIn)),
    db
      .select({
        status: rooms.status,
        total: sql<number>`count(*)::int`,
      })
      .from(rooms)
      .groupBy(rooms.status),
    db
      .select({
        id: rooms.id,
        number: rooms.number,
      })
      .from(rooms)
      .where(eq(rooms.status, "limpieza"))
      .orderBy(asc(rooms.number)),
    db
      .select({
        id: waConversations.id,
        phone: waConversations.phone,
        lastMessageAt: waConversations.lastMessageAt,
      })
      .from(waConversations)
      .where(eq(waConversations.handoff, true))
      .orderBy(desc(waConversations.lastMessageAt)),
    getComplaintsForPanel(),
    getPendingPaymentProofs(),
    getRoomBoardData(),
  ]);

  const expiringComplaints = complaintRows.filter(
    (c) => c.status !== "respondido" && c.remainingBusinessDays <= 5
  );

  const statusCounts = {
    disponible: 0,
    ocupada: 0,
    limpieza: 0,
    mantenimiento: 0,
  };
  for (const row of roomStatusRows) {
    statusCounts[row.status] = row.total;
  }

  return (
    <div className="space-y-6">
      {params.error === "sin_permiso" ? (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            No tienes permisos para acceder a esa sección (exclusiva del
            propietario).
          </span>
        </div>
      ) : null}

      {expiringComplaints.length > 0 ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-700" />
            <span>
              <strong>Libro de Reclamaciones:</strong> tienes{" "}
              {expiringComplaints.length} hoja(s) por vencer o vencida(s) (plazo
              de 15 días hábiles).
            </span>
          </div>
          <Link
            href="/panel/reclamaciones"
            className="text-xs font-bold text-red-900 underline"
          >
            Atender ahora →
          </Link>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-deep">Resumen de Hoy</h1>
          <p className="text-sm text-text-secondary">
            Operación diaria del hostal · {formatDateLima(today)} (hora Lima)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/panel/calendario"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border-subtle bg-white px-4 py-2 text-sm font-semibold text-brand-action transition hover:bg-surface"
          >
            <CalendarDays className="h-4 w-4" />
            Calendario
          </Link>
          <Link
            href="/panel/reservas/nueva"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-action-hover"
          >
            <Plus className="h-4 w-4" />
            Nueva reserva
          </Link>
        </div>
      </div>

      {/* Bloque principal: Tablero de habitaciones */}
      <div className="space-y-2">
        <h2 className="text-lg font-bold text-brand-deep">
          Tablero de habitaciones
        </h2>
        <RoomBoard initialItems={roomBoard.items} today={roomBoard.today} />
      </div>

      {/* Tarjetas resumen */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <a
          href="#llegadas"
          className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs transition hover:border-brand-action/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Llegadas hoy
            </span>
            <LogIn className="h-4 w-4 text-brand-action" />
          </div>
          <p className="mt-2 text-3xl font-bold text-brand-action">
            {arrivals.length}
          </p>
        </a>

        <a
          href="#salidas"
          className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs transition hover:border-brand-action/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Salidas hoy
            </span>
            <LogOut className="h-4 w-4 text-brand-deep" />
          </div>
          <p className="mt-2 text-3xl font-bold text-brand-action">
            {departures.length}
          </p>
        </a>

        <a
          href="#en-casa"
          className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs transition hover:border-brand-action/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Huéspedes en casa
            </span>
            <Users className="h-4 w-4 text-brand-action" />
          </div>
          <p className="mt-2 text-3xl font-bold text-brand-action">
            {inHouse.length}
          </p>
        </a>

        <Link
          href="/panel/whatsapp"
          className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs transition hover:border-[#1A7F4B]/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              WhatsApp derivados
            </span>
            <MessageCircle className="h-4 w-4 text-[#1A7F4B]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#1A7F4B]">
            {handoffConvs.length}
          </p>
        </Link>

        <Link
          href="/panel/pagos-por-verificar"
          className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs transition hover:border-brand-action/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Pagos por verificar
            </span>
            <Clock className="h-4 w-4 text-brand-action" />
          </div>
          <p className="mt-2 text-3xl font-bold text-brand-action">
            {pendingProofs.length}
          </p>
        </Link>
      </div>

      {/* Habitaciones por estado + acción rápida de limpieza */}
      <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-semibold text-brand-deep">
            <BedDouble className="h-4 w-4" />
            Habitaciones por estado
          </h2>
          <Link
            href="/panel/habitaciones"
            className="text-xs font-semibold text-brand-action hover:underline"
          >
            Ver las 12 habitaciones →
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link
            href="/panel/habitaciones"
            className="rounded-lg bg-emerald-50 p-3 text-emerald-900 transition hover:bg-emerald-100"
          >
            <p className="text-xs font-medium">Disponibles</p>
            <p className="text-2xl font-bold">{statusCounts.disponible}</p>
          </Link>
          <Link
            href="/panel/habitaciones"
            className="rounded-lg bg-brand-action/10 p-3 text-brand-action transition hover:bg-brand-action/15"
          >
            <p className="text-xs font-medium">Ocupadas</p>
            <p className="text-2xl font-bold">{statusCounts.ocupada}</p>
          </Link>
          <Link
            href="/panel/habitaciones"
            className="rounded-lg bg-amber-50 p-3 text-amber-900 transition hover:bg-amber-100"
          >
            <p className="text-xs font-medium">Limpieza</p>
            <p className="text-2xl font-bold">{statusCounts.limpieza}</p>
          </Link>
          <Link
            href="/panel/habitaciones"
            className="rounded-lg bg-stone-100 p-3 text-stone-800 transition hover:bg-stone-200"
          >
            <p className="text-xs font-medium">Mantenimiento</p>
            <p className="text-2xl font-bold">{statusCounts.mantenimiento}</p>
          </Link>
        </div>

        {cleaningRooms.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
            <span className="text-xs font-medium text-text-secondary">
              Listas para habilitar:
            </span>
            {cleaningRooms.map((rm) => (
              <form key={rm.id} action={updateRoomStatusAction}>
                <input type="hidden" name="roomId" value={rm.id} />
                <input type="hidden" name="newStatus" value="disponible" />
                <button
                  type="submit"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Hab. {rm.number} → Disponible
                </button>
              </form>
            ))}
          </div>
        ) : null}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Llegadas hoy */}
        <section
          id="llegadas"
          className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs"
        >
          <h2 className="text-base font-semibold text-brand-deep">
            Llegadas programadas para hoy ({arrivals.length})
          </h2>
          {arrivals.length === 0 ? (
            <p className="mt-3 text-sm text-text-secondary">
              No hay llegadas pendientes para hoy.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border-subtle">
              {arrivals.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-text-primary">
                      Hab. {item.roomNumber} · {item.guestFirst} {item.guestLast}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {item.code} · {CHANNEL_LABELS[item.channel]}
                      {item.arrivalTime ? ` · Llegada ${item.arrivalTime}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${RESERVATION_STATUS_BADGE[item.status]}`}
                    >
                      {RESERVATION_STATUS_LABELS[item.status]}
                    </span>
                    <Link
                      href={`/panel/reservas/${item.id}#checkin`}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-brand-action px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-action-hover"
                    >
                      Check-in
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Salidas hoy */}
        <section
          id="salidas"
          className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs"
        >
          <h2 className="text-base font-semibold text-brand-deep">
            Salidas programadas para hoy ({departures.length})
          </h2>
          {departures.length === 0 ? (
            <p className="mt-3 text-sm text-text-secondary">
              No hay salidas pendientes para hoy.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border-subtle">
              {departures.map((item) => {
                const balance = computeReservationBalance(item.total, item.paid);
                return (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-text-primary">
                        Hab. {item.roomNumber} · {item.guestFirst}{" "}
                        {item.guestLast}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {item.code} ·{" "}
                        {balance > 0
                          ? `Saldo pendiente: ${formatMoney(balance)}`
                          : "Saldo pagado"}
                      </p>
                    </div>
                    <Link
                      href={`/panel/reservas/${item.id}#checkout`}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-brand-light px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-brand-light/85"
                    >
                      Check-out
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Reservas sin pago (sin comprobante subido) */}
        {(() => {
          const unpaidReservations = pendingPayments.filter(
            (p) => !p.paymentReported
          );
          return (
            <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-semibold text-brand-deep">
                  <Clock className="h-4 w-4 text-brand-deep" />
                  Reservas sin pago ({unpaidReservations.length})
                </h2>
                {pendingProofs.length > 0 ? (
                  <Link
                    href="/panel/pagos-por-verificar"
                    className="text-xs font-semibold text-brand-action hover:underline"
                  >
                    Pagos por verificar ({pendingProofs.length}) →
                  </Link>
                ) : null}
              </div>
              {unpaidReservations.length === 0 ? (
                <p className="mt-3 text-sm text-text-secondary">
                  No hay reservas sin comprobante pendiente de pago.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-border-subtle">
                  {unpaidReservations.slice(0, 6).map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-text-primary">
                          {item.code} · {item.guestFirst} {item.guestLast}
                        </p>
                        <p className="text-xs text-text-secondary">
                          Hab. {item.roomNumber} · Ingreso{" "}
                          {formatDateLima(item.checkIn)} · Adelanto{" "}
                          {formatMoney(item.deposit)}
                        </p>
                      </div>
                      <Link
                        href={`/panel/reservas/${item.id}#pago`}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-brand-action px-3 py-1.5 text-xs font-semibold text-brand-action hover:bg-brand-action hover:text-white"
                      >
                        Registrar pago
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })()}

        {/* Huéspedes en casa + Conversaciones derivadas */}
        <div className="space-y-6">
          <section
            id="en-casa"
            className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs"
          >
            <h2 className="text-base font-semibold text-brand-deep">
              Huéspedes en casa ({inHouse.length})
            </h2>
            {inHouse.length === 0 ? (
              <p className="mt-3 text-sm text-text-secondary">
                No hay huéspedes alojados en este momento.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border-subtle">
                {inHouse.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium text-text-primary">
                        Hab. {item.roomNumber} · {item.guestFirst}{" "}
                        {item.guestLast}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {item.code} · Salida {formatDateLima(item.checkOut)}
                      </p>
                    </div>
                    <Link
                      href={`/panel/reservas/${item.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-action hover:underline"
                    >
                      Abrir <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#1A7F4B]">
              <MessageCircle className="h-4 w-4" />
              Conversaciones derivadas ({handoffConvs.length})
            </h2>
            {handoffConvs.length === 0 ? (
              <p className="mt-3 text-sm text-text-secondary">
                No hay chats pendientes de atención manual.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border-subtle">
                {handoffConvs.map((conv) => (
                  <li
                    key={conv.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium text-text-primary">{conv.phone}</p>
                      <p className="text-xs text-text-secondary">
                        {conv.lastMessageAt
                          ? `Último mensaje: ${formatDateTimeLima(conv.lastMessageAt)}`
                          : "Pendiente de atención"}
                      </p>
                    </div>
                    <Link
                      href="/panel/whatsapp"
                      className="inline-flex min-h-[36px] items-center rounded-lg bg-[#1A7F4B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#14653b]"
                    >
                      Atender
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default function PanelHoyPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando resumen del día...
        </div>
      }
    >
      <HoyContent searchParams={searchParams} />
    </Suspense>
  );
}
