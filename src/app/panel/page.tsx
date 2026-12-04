import { Suspense } from "react";
import Link from "next/link";
import { and, asc, desc, eq, gt, isNull, or, sql } from "drizzle-orm";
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
} from "lucide-react";
import { db } from "@/lib/db";
import {
  guests,
  reservations,
  rooms,
  roomTypes,
  waConversations,
} from "@/db/schema";
import { formatDateLima, formatDateTimeLima, todayLimaISO } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { computeReservationBalance } from "@/lib/reservations";
import {
  CHANNEL_LABELS,
  RESERVATION_STATUS_BADGE,
  RESERVATION_STATUS_LABELS,
} from "@/lib/ui-labels";
import { updateRoomStatusAction } from "./actions";

async function HoyContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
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
  ]);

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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#6B1E2E]">Resumen de Hoy</h1>
          <p className="text-sm text-[#5A4448]">
            Operación diaria del hostal · {formatDateLima(today)} (hora Lima)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/panel/calendario"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#E6D9C7] bg-white px-4 py-2 text-sm font-semibold text-[#6B1E2E] transition hover:bg-[#FBF6EE]"
          >
            <CalendarDays className="h-4 w-4" />
            Calendario
          </Link>
          <Link
            href="/panel/reservas/nueva"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#6B1E2E] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#571724]"
          >
            <Plus className="h-4 w-4" />
            Nueva reserva
          </Link>
        </div>
      </div>

      {/* Tarjetas resumen */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <a
          href="#llegadas"
          className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs transition hover:border-[#6B1E2E]/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#5A4448]">
              Llegadas hoy
            </span>
            <LogIn className="h-4 w-4 text-[#6B1E2E]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#6B1E2E]">
            {arrivals.length}
          </p>
        </a>

        <a
          href="#salidas"
          className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs transition hover:border-[#6B1E2E]/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#5A4448]">
              Salidas hoy
            </span>
            <LogOut className="h-4 w-4 text-[#C9A227]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#6B1E2E]">
            {departures.length}
          </p>
        </a>

        <a
          href="#en-casa"
          className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs transition hover:border-[#6B1E2E]/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#5A4448]">
              Huéspedes en casa
            </span>
            <Users className="h-4 w-4 text-[#6B1E2E]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#6B1E2E]">
            {inHouse.length}
          </p>
        </a>

        <Link
          href="/panel/whatsapp"
          className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs transition hover:border-[#1A7F4B]/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#5A4448]">
              WhatsApp derivados
            </span>
            <MessageCircle className="h-4 w-4 text-[#1A7F4B]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#1A7F4B]">
            {handoffConvs.length}
          </p>
        </Link>
      </div>

      {/* Habitaciones por estado + acción rápida de limpieza */}
      <section className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#6B1E2E]">
            <BedDouble className="h-4 w-4" />
            Habitaciones por estado
          </h2>
          <Link
            href="/panel/habitaciones"
            className="text-xs font-semibold text-[#6B1E2E] hover:underline"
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
            className="rounded-lg bg-[#6B1E2E]/10 p-3 text-[#6B1E2E] transition hover:bg-[#6B1E2E]/15"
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
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F1E8DA] pt-3">
            <span className="text-xs font-medium text-[#5A4448]">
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
          className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs"
        >
          <h2 className="text-base font-semibold text-[#6B1E2E]">
            Llegadas programadas para hoy ({arrivals.length})
          </h2>
          {arrivals.length === 0 ? (
            <p className="mt-3 text-sm text-[#5A4448]">
              No hay llegadas pendientes para hoy.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#F1E8DA]">
              {arrivals.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#2A1B1E]">
                      Hab. {item.roomNumber} · {item.guestFirst} {item.guestLast}
                    </p>
                    <p className="text-xs text-[#5A4448]">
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
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#6B1E2E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#571724]"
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
          className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs"
        >
          <h2 className="text-base font-semibold text-[#6B1E2E]">
            Salidas programadas para hoy ({departures.length})
          </h2>
          {departures.length === 0 ? (
            <p className="mt-3 text-sm text-[#5A4448]">
              No hay salidas pendientes para hoy.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#F1E8DA]">
              {departures.map((item) => {
                const balance = computeReservationBalance(item.total, item.paid);
                return (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#2A1B1E]">
                        Hab. {item.roomNumber} · {item.guestFirst}{" "}
                        {item.guestLast}
                      </p>
                      <p className="text-xs text-[#5A4448]">
                        {item.code} ·{" "}
                        {balance > 0
                          ? `Saldo pendiente: ${formatMoney(balance)}`
                          : "Saldo pagado"}
                      </p>
                    </div>
                    <Link
                      href={`/panel/reservas/${item.id}#checkout`}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#C9A227] px-3 py-1.5 text-xs font-semibold text-[#2A1B1E] hover:bg-[#b8921f]"
                    >
                      Check-out
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Pendientes de verificar pago */}
        <section className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#6B1E2E]">
            <Clock className="h-4 w-4 text-[#C9A227]" />
            Pagos por verificar ({pendingPayments.length})
          </h2>
          {pendingPayments.length === 0 ? (
            <p className="mt-3 text-sm text-[#5A4448]">
              No hay reservas esperando verificación de pago.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#F1E8DA]">
              {pendingPayments.slice(0, 6).map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <div>
                    <p className="flex flex-wrap items-center gap-1.5 font-semibold text-[#2A1B1E]">
                      <span>
                        {item.code} · {item.guestFirst} {item.guestLast}
                      </span>
                      {item.paymentReported ? (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-900">
                          Pago reportado
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-[#5A4448]">
                      Hab. {item.roomNumber} · Ingreso{" "}
                      {formatDateLima(item.checkIn)} · Adelanto{" "}
                      {formatMoney(item.deposit)}
                    </p>
                  </div>
                  <Link
                    href={`/panel/reservas/${item.id}#pago`}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#6B1E2E] px-3 py-1.5 text-xs font-semibold text-[#6B1E2E] hover:bg-[#6B1E2E] hover:text-white"
                  >
                    Verificar pago
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Huéspedes en casa + Conversaciones derivadas */}
        <div className="space-y-6">
          <section
            id="en-casa"
            className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs"
          >
            <h2 className="text-base font-semibold text-[#6B1E2E]">
              Huéspedes en casa ({inHouse.length})
            </h2>
            {inHouse.length === 0 ? (
              <p className="mt-3 text-sm text-[#5A4448]">
                No hay huéspedes alojados en este momento.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#F1E8DA]">
                {inHouse.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#2A1B1E]">
                        Hab. {item.roomNumber} · {item.guestFirst}{" "}
                        {item.guestLast}
                      </p>
                      <p className="text-xs text-[#5A4448]">
                        {item.code} · Salida {formatDateLima(item.checkOut)}
                      </p>
                    </div>
                    <Link
                      href={`/panel/reservas/${item.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B1E2E] hover:underline"
                    >
                      Abrir <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#1A7F4B]">
              <MessageCircle className="h-4 w-4" />
              Conversaciones derivadas ({handoffConvs.length})
            </h2>
            {handoffConvs.length === 0 ? (
              <p className="mt-3 text-sm text-[#5A4448]">
                No hay chats pendientes de atención manual.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#F1E8DA]">
                {handoffConvs.map((conv) => (
                  <li
                    key={conv.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#2A1B1E]">{conv.phone}</p>
                      <p className="text-xs text-[#5A4448]">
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
        <div className="rounded-xl border border-[#E6D9C7] bg-white p-8 text-sm text-[#5A4448]">
          Cargando resumen del día...
        </div>
      }
    >
      <HoyContent searchParams={searchParams} />
    </Suspense>
  );
}
