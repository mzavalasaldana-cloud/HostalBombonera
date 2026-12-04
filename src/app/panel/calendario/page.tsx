import { Suspense } from "react";
import Link from "next/link";
import { and, asc, eq, gt, lt, ne } from "drizzle-orm";
import { ChevronLeft, ChevronRight, Plus, Calendar } from "lucide-react";
import { db } from "@/lib/db";
import { guests, reservations, rooms, roomTypes } from "@/db/schema";
import { isBlockingReservation } from "@/lib/availability";
import {
  addDaysISO,
  diffNights,
  formatDateLima,
  parseLimaDateInput,
  todayLimaISO,
} from "@/lib/dates";
import { RESERVATION_STATUS_LABELS } from "@/lib/ui-labels";

const CALENDAR_DAYS = 14;

const BLOCK_COLORS: Record<string, string> = {
  en_casa: "bg-brand-action text-white hover:bg-brand-action-hover",
  confirmada: "bg-emerald-600 text-white hover:bg-emerald-700",
  pendiente_pago: "bg-amber-500 text-text-primary hover:bg-amber-600",
  finalizada: "bg-stone-300 text-stone-800 hover:bg-stone-400",
};

const WEEKDAY_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function getWeekdayShort(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return WEEKDAY_SHORT[dt.getUTCDay()] ?? "";
}

async function CalendarioContent({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  const params = await searchParams;
  const today = todayLimaISO();
  const parsedStart = params.start ? parseLimaDateInput(params.start) : null;
  const windowStart = parsedStart ?? today;
  const windowEnd = addDaysISO(windowStart, CALENDAR_DAYS);
  const now = new Date();

  const days = Array.from({ length: CALENDAR_DAYS }, (_, idx) =>
    addDaysISO(windowStart, idx)
  );

  const [allRooms, overlappingReservations] = await Promise.all([
    db
      .select({
        id: rooms.id,
        number: rooms.number,
        floor: rooms.floor,
        status: rooms.status,
        typeCode: roomTypes.code,
      })
      .from(rooms)
      .innerJoin(roomTypes, eq(rooms.roomTypeId, roomTypes.id))
      .orderBy(asc(rooms.floor), asc(rooms.number)),
    db
      .select({
        id: reservations.id,
        code: reservations.code,
        roomId: reservations.roomId,
        checkIn: reservations.checkIn,
        checkOut: reservations.checkOut,
        status: reservations.status,
        holdExpiresAt: reservations.holdExpiresAt,
        guestFirst: guests.firstName,
        guestLast: guests.lastName,
      })
      .from(reservations)
      .innerJoin(guests, eq(reservations.guestId, guests.id))
      .where(
        and(
          ne(reservations.status, "cancelada"),
          ne(reservations.status, "no_show"),
          lt(reservations.checkIn, windowEnd),
          gt(reservations.checkOut, windowStart)
        )
      ),
  ]);

  // Filtrar holds vencidos para no confundir en la vista de calendario
  const visibleReservations = overlappingReservations.filter((r) => {
    if (r.status === "finalizada") return true;
    return isBlockingReservation(
      { status: r.status, holdExpiresAt: r.holdExpiresAt },
      now
    );
  });

  const byRoom = new Map<string, typeof visibleReservations>();
  for (const res of visibleReservations) {
    const list = byRoom.get(res.roomId) ?? [];
    list.push(res);
    byRoom.set(res.roomId, list);
  }

  const prevWeek = addDaysISO(windowStart, -7);
  const nextWeek = addDaysISO(windowStart, 7);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-deep">
            Calendario (14 días)
          </h1>
          <p className="text-sm text-text-secondary">
            Del {formatDateLima(windowStart)} al{" "}
            {formatDateLima(addDaysISO(windowEnd, -1))} · Toca una celda libre
            para crear reserva o un bloque para abrirla.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/panel/calendario?start=${prevWeek}`}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-border-subtle bg-white px-3 py-2 text-sm font-medium text-brand-action hover:bg-surface"
          >
            <ChevronLeft className="h-4 w-4" />
            Semana ant.
          </Link>
          <Link
            href={`/panel/calendario?start=${today}`}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-subtle bg-white px-3 py-2 text-sm font-semibold text-brand-action hover:bg-surface"
          >
            <Calendar className="h-4 w-4" />
            Hoy
          </Link>
          <Link
            href={`/panel/calendario?start=${nextWeek}`}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-border-subtle bg-white px-3 py-2 text-sm font-medium text-brand-action hover:bg-surface"
          >
            Semana sig.
            <ChevronRight className="h-4 w-4" />
          </Link>
          <Link
            href="/panel/reservas/nueva"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
          >
            <Plus className="h-4 w-4" />
            Nueva reserva
          </Link>
        </div>
      </div>

      {/* Leyenda */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border-subtle bg-white px-4 py-2.5 text-xs font-medium">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-brand-action" /> En casa
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-emerald-600" /> Confirmada
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-amber-500" /> Pendiente pago
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-stone-300" /> Finalizada
        </span>
      </div>

      {/* Cuadrícula horizontalmente desplazable */}
      <div className="overflow-x-auto rounded-xl border border-border-subtle bg-white shadow-xs">
        <table className="w-full min-w-[960px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-border-subtle bg-surface">
              <th className="sticky left-0 z-10 w-36 border-r border-border-subtle bg-surface px-3 py-3 text-left font-semibold text-brand-action">
                Habitación
              </th>
              {days.map((day) => {
                const isToday = day === today;
                const [, m, d] = day.split("-");
                return (
                  <th
                    key={day}
                    className={`min-w-[64px] border-r border-border-subtle px-1.5 py-2 text-center font-medium ${
                      isToday
                        ? "bg-brand-action/10 font-bold text-brand-action"
                        : "text-text-secondary"
                    }`}
                  >
                    <div className="text-[10px] uppercase">
                      {getWeekdayShort(day)}
                    </div>
                    <div>
                      {d}/{m}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-border-subtle">
            {allRooms.map((room) => {
              const roomRes = byRoom.get(room.id) ?? [];
              const cells: React.ReactNode[] = [];
              let idx = 0;

              while (idx < days.length) {
                const day = days[idx];
                const matching = roomRes.find(
                  (r) => r.checkIn <= day && r.checkOut > day
                );

                if (matching) {
                  const nightsRemainingInWindow = diffNights(
                    day,
                    matching.checkOut
                  );
                  const span = Math.max(
                    1,
                    Math.min(days.length - idx, nightsRemainingInWindow)
                  );
                  const colorClass =
                    BLOCK_COLORS[matching.status] ??
                    "bg-stone-500 text-white";

                  cells.push(
                    <td
                      key={`${room.id}-${day}`}
                      colSpan={span}
                      className="border-r border-border-subtle p-1 align-middle"
                    >
                      <Link
                        href={`/panel/reservas/${matching.id}`}
                        title={`${matching.code} · ${matching.guestFirst} ${matching.guestLast} (${RESERVATION_STATUS_LABELS[matching.status]})`}
                        className={`flex min-h-[38px] flex-col justify-center rounded-md px-2 py-1 text-[11px] font-semibold leading-tight shadow-2xs transition ${colorClass}`}
                      >
                        <span className="truncate">
                          {matching.guestLast} · {matching.code}
                        </span>
                        <span className="truncate text-[10px] opacity-85">
                          {RESERVATION_STATUS_LABELS[matching.status]}
                        </span>
                      </Link>
                    </td>
                  );

                  idx += span;
                } else {
                  const isToday = day === today;
                  cells.push(
                    <td
                      key={`${room.id}-${day}`}
                      className={`border-r border-border-subtle p-1 text-center ${
                        isToday ? "bg-brand-action/[0.03]" : ""
                      }`}
                    >
                      {room.status === "mantenimiento" ? (
                        <span
                          title="En mantenimiento"
                          className="inline-flex min-h-[38px] w-full items-center justify-center rounded-md bg-stone-100 text-[10px] text-stone-500"
                        >
                          Mant.
                        </span>
                      ) : (
                        <Link
                          href={`/panel/reservas/nueva?roomId=${room.id}&checkIn=${day}`}
                          aria-label={`Nueva reserva en habitación ${room.number} el ${formatDateLima(day)}`}
                          title={`Reservar Hab. ${room.number} desde ${formatDateLima(day)}`}
                          className="flex min-h-[38px] w-full items-center justify-center rounded-md text-transparent transition hover:bg-brand-light/25 hover:text-brand-action"
                        >
                          +
                        </Link>
                      )}
                    </td>
                  );
                  idx += 1;
                }
              }

              return (
                <tr key={room.id} className="hover:bg-surface/60">
                  <th
                    scope="row"
                    className="sticky left-0 z-10 border-r border-border-subtle bg-white px-3 py-2 text-left"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-brand-action">
                        Hab. {room.number}
                      </span>
                      <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-text-secondary">
                        {room.typeCode}
                      </span>
                    </div>
                    {room.status === "limpieza" ? (
                      <span className="text-[10px] font-medium text-amber-700">
                        En limpieza
                      </span>
                    ) : room.status === "mantenimiento" ? (
                      <span className="text-[10px] font-medium text-stone-500">
                        Mantenimiento
                      </span>
                    ) : null}
                  </th>
                  {cells}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function CalendarioPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando calendario...
        </div>
      }
    >
      <CalendarioContent searchParams={searchParams} />
    </Suspense>
  );
}
