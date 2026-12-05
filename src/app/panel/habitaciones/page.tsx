import { Suspense } from "react";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import {
  AlertCircle,
  BedDouble,
  CheckCircle2,
  Sparkles,
  Wrench,
} from "lucide-react";
import { db } from "@/lib/db";
import { guests, reservations, rooms, roomTypes } from "@/db/schema";
import { formatMoney } from "@/lib/money";
import { ROOM_STATUS_BADGE, ROOM_STATUS_LABELS } from "@/lib/ui-labels";
import { updateRoomStatusAction } from "@/app/panel/actions";

async function HabitacionesContent({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const params = await searchParams;

  const [roomRows, inHouseRows] = await Promise.all([
    db
      .select({
        id: rooms.id,
        number: rooms.number,
        floor: rooms.floor,
        status: rooms.status,
        notes: rooms.notes,
        typeName: roomTypes.name,
        typeCode: roomTypes.code,
        basePrice: roomTypes.basePrice,
      })
      .from(rooms)
      .innerJoin(roomTypes, eq(rooms.roomTypeId, roomTypes.id))
      .orderBy(asc(rooms.floor), asc(rooms.number)),
    db
      .select({
        reservationId: reservations.id,
        code: reservations.code,
        roomId: reservations.roomId,
        guestFirst: guests.firstName,
        guestLast: guests.lastName,
      })
      .from(reservations)
      .innerJoin(guests, eq(reservations.guestId, guests.id))
      .where(eq(reservations.status, "en_casa")),
  ]);

  const inHouseByRoom = new Map(inHouseRows.map((r) => [r.roomId, r]));
  const floors = Array.from(new Set(roomRows.map((r) => r.floor))).sort(
    (a, b) => a - b
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-deep">Habitaciones</h1>
          <p className="text-sm text-text-secondary">
            12 habitaciones en 3 pisos · Cambia rápidamente entre limpieza,
            disponible y mantenimiento.
          </p>
        </div>
        <Link
          href="/panel/habitaciones/qr"
          className="inline-flex min-h-[42px] items-center rounded-lg border border-brand-action bg-white px-4 py-2 text-xs font-semibold text-brand-action hover:bg-surface"
        >
          Imprimir QRs de habitaciones
        </Link>
      </div>

      {params.ok === "1" ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          Estado de habitación actualizado correctamente.
        </div>
      ) : null}

      {params.error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="h-4 w-4 text-red-600" />
          {params.error}
        </div>
      ) : null}

      {floors.map((floor) => {
        const floorRooms = roomRows.filter((r) => r.floor === floor);
        return (
          <section key={floor} className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-text-secondary">
              Piso {floor}
            </h2>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {floorRooms.map((rm) => {
                const inHouse = inHouseByRoom.get(rm.id);
                return (
                  <article
                    key={rm.id}
                    className="flex flex-col justify-between rounded-xl border border-border-subtle bg-white p-4 shadow-xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BedDouble className="h-5 w-5 text-brand-action" />
                          <div>
                            <h3 className="text-lg font-bold text-brand-deep">
                              Hab. {rm.number}
                            </h3>
                            <p className="text-xs text-text-secondary">
                              {rm.typeName} · {formatMoney(rm.basePrice)}/noche
                            </p>
                          </div>
                        </div>

                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ROOM_STATUS_BADGE[rm.status]}`}
                        >
                          {ROOM_STATUS_LABELS[rm.status]}
                        </span>
                      </div>

                      {inHouse ? (
                        <div className="mt-3 rounded-lg bg-surface px-3 py-2 text-xs">
                          <p className="font-semibold text-text-primary">
                            {inHouse.guestFirst} {inHouse.guestLast}
                          </p>
                          <Link
                            href={`/panel/reservas/${inHouse.reservationId}`}
                            className="font-medium text-brand-action hover:underline"
                          >
                            Ver reserva {inHouse.code} →
                          </Link>
                        </div>
                      ) : null}

                      {rm.notes ? (
                        <p className="mt-2 text-xs text-text-secondary">
                          {rm.notes}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-border-subtle pt-3">
                      {rm.status === "ocupada" ? (
                        <Link
                          href={
                            inHouse
                              ? `/panel/reservas/${inHouse.reservationId}#checkout`
                              : "/panel/reservas"
                          }
                          className="inline-flex min-h-[38px] flex-1 items-center justify-center rounded-lg bg-brand-light px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-brand-light/85"
                        >
                          Ir a Check-out
                        </Link>
                      ) : (
                        <>
                          {rm.status !== "disponible" ? (
                            <form
                              action={updateRoomStatusAction}
                              className="flex-1"
                            >
                              <input type="hidden" name="roomId" value={rm.id} />
                              <input
                                type="hidden"
                                name="newStatus"
                                value="disponible"
                              />
                              <button
                                type="submit"
                                className="inline-flex min-h-[38px] w-full items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Disponible
                              </button>
                            </form>
                          ) : null}

                          {rm.status !== "limpieza" ? (
                            <form
                              action={updateRoomStatusAction}
                              className="flex-1"
                            >
                              <input type="hidden" name="roomId" value={rm.id} />
                              <input
                                type="hidden"
                                name="newStatus"
                                value="limpieza"
                              />
                              <button
                                type="submit"
                                className="inline-flex min-h-[38px] w-full items-center justify-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                              >
                                <Sparkles className="h-3.5 w-3.5" />
                                Limpieza
                              </button>
                            </form>
                          ) : null}

                          {rm.status !== "mantenimiento" ? (
                            <form action={updateRoomStatusAction}>
                              <input type="hidden" name="roomId" value={rm.id} />
                              <input
                                type="hidden"
                                name="newStatus"
                                value="mantenimiento"
                              />
                              <button
                                type="submit"
                                title="Marcar en mantenimiento"
                                className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-stone-300 bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-200"
                              >
                                <Wrench className="h-3.5 w-3.5" />
                                Mant.
                              </button>
                            </form>
                          ) : null}
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export default function HabitacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando habitaciones...
        </div>
      }
    >
      <HabitacionesContent searchParams={searchParams} />
    </Suspense>
  );
}
