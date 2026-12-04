import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { ArrowLeft, CheckCircle2, Star } from "lucide-react";
import { db } from "@/lib/db";
import {
  guests,
  payments,
  reservations,
  rooms,
  roomTypes,
  users,
} from "@/db/schema";
import { formatDateLima, formatDateTimeLima } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { computeReservationBalance } from "@/lib/reservations";
import {
  CHANNEL_LABELS,
  PAYMENT_METHOD_LABELS,
  RESERVATION_STATUS_BADGE,
  RESERVATION_STATUS_LABELS,
} from "@/lib/ui-labels";
import { ReservationActions } from "@/components/panel/reservation-actions";

async function ReservaDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ creada?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  if (!isUuid) {
    notFound();
  }

  const [row] = await db
    .select({
      reservation: reservations,
      guest: guests,
      room: rooms,
      roomType: roomTypes,
    })
    .from(reservations)
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .innerJoin(rooms, eq(reservations.roomId, rooms.id))
    .innerJoin(roomTypes, eq(reservations.roomTypeId, roomTypes.id))
    .where(eq(reservations.id, id))
    .limit(1);

  if (!row) {
    notFound();
  }

  const [paymentRows, allRooms] = await Promise.all([
    db
      .select({
        id: payments.id,
        amount: payments.amount,
        method: payments.method,
        reference: payments.reference,
        paidAt: payments.paidAt,
        verifierName: users.name,
      })
      .from(payments)
      .leftJoin(users, eq(payments.verifiedBy, users.id))
      .where(eq(payments.reservationId, id))
      .orderBy(desc(payments.paidAt)),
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
  ]);

  const { reservation, guest, room, roomType } = row;
  const balance = computeReservationBalance(reservation.total, reservation.paid);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {query.creada === "1" ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          Reserva {reservation.code} creada y asignada a la habitación{" "}
          {room.number}.
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/panel/reservas"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-[#6B1E2E] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver a reservas
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-[#6B1E2E]">
              Reserva {reservation.code}
            </h1>
            <span
              className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${RESERVATION_STATUS_BADGE[reservation.status]}`}
            >
              {RESERVATION_STATUS_LABELS[reservation.status]}
            </span>
            {reservation.status === "pendiente_pago" &&
            reservation.paymentReported ? (
              <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-900">
                Pago reportado (Yape/Plin)
              </span>
            ) : null}
          </div>
          <p className="text-sm text-[#5A4448]">
            Habitación {room.number} ({roomType.name}) · Piso {room.floor}
          </p>
        </div>

        <div className="rounded-xl border border-[#E6D9C7] bg-white px-4 py-3 text-right">
          <p className="text-xs text-[#5A4448]">Saldo pendiente</p>
          <p
            className={`text-xl font-bold ${
              balance > 0 ? "text-amber-700" : "text-emerald-700"
            }`}
          >
            {formatMoney(balance)}
          </p>
        </div>
      </div>

      {/* Tarjetas de resumen */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#E6D9C7] bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-[#5A4448]">
            Estancia
          </p>
          <p className="mt-2 text-sm font-semibold text-[#2A1B1E]">
            {formatDateLima(reservation.checkIn)} →{" "}
            {formatDateLima(reservation.checkOut)}
          </p>
          <p className="mt-1 text-xs text-[#5A4448]">
            {reservation.nights} noche{reservation.nights === 1 ? "" : "s"} ·{" "}
            {reservation.adults} adulto{reservation.adults === 1 ? "" : "s"}
            {reservation.children > 0
              ? `, ${reservation.children} niño(s)`
              : ""}
          </p>
          {reservation.arrivalTime ? (
            <p className="mt-1 text-xs text-[#5A4448]">
              Llegada estimada: {reservation.arrivalTime}
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-[#E6D9C7] bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-[#5A4448]">
            Huésped
          </p>
          <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-[#2A1B1E]">
            {guest.firstName} {guest.lastName}
            {guest.isFrequent ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#C9A227]/20 px-2 py-0.5 text-[10px] font-bold text-[#6B1E2E]">
                <Star className="h-3 w-3 text-[#C9A227]" /> Frecuente
              </span>
            ) : null}
          </p>
          <p className="mt-1 text-xs text-[#5A4448]">
            {guest.phone ?? "Sin celular"} ·{" "}
            {guest.docType && guest.docNumber
              ? `${guest.docType}: ${guest.docNumber}`
              : "Documento pendiente"}
          </p>
          <p className="mt-1 text-xs text-[#5A4448]">
            Estancias completadas: {guest.staysCount}
          </p>
        </div>

        <div className="rounded-xl border border-[#E6D9C7] bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-[#5A4448]">
            Montos y origen
          </p>
          <p className="mt-2 text-sm">
            Total:{" "}
            <strong className="text-[#6B1E2E]">
              {formatMoney(reservation.total)}
            </strong>
          </p>
          <p className="text-xs text-[#5A4448]">
            Pagado: {formatMoney(reservation.paid)} · Adelanto ref.:{" "}
            {formatMoney(reservation.deposit)}
          </p>
          <p className="mt-1 text-xs text-[#5A4448]">
            Canal: {CHANNEL_LABELS[reservation.channel]} ·{" "}
            {reservation.invoiceType === "factura"
              ? `Factura (${reservation.ruc ?? "-"})`
              : "Boleta"}
          </p>
        </div>
      </div>

      {reservation.notes ? (
        <div className="rounded-xl border border-[#E6D9C7] bg-white p-4 text-sm text-[#4B363A]">
          <strong className="text-xs uppercase text-[#5A4448]">Notas:</strong>
          <p className="mt-1 whitespace-pre-line">{reservation.notes}</p>
        </div>
      ) : null}

      {/* Acciones operativas */}
      <ReservationActions
        reservationId={reservation.id}
        status={reservation.status}
        balance={balance}
        deposit={Number(reservation.deposit)}
        currentRoomId={room.id}
        guestDocType={guest.docType}
        guestDocNumber={guest.docNumber}
        rooms={allRooms
          .filter((r) => r.status !== "mantenimiento")
          .map((r) => ({
            id: r.id,
            number: r.number,
            floor: r.floor,
            typeCode: r.typeCode,
          }))}
      />

      {/* Historial de pagos (sin botón borrar según SPEC §6.10) */}
      <section className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-[#6B1E2E]">
          Pagos registrados ({paymentRows.length})
        </h2>
        {paymentRows.length === 0 ? (
          <p className="mt-2 text-sm text-[#5A4448]">
            Aún no hay pagos registrados para esta reserva.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E6D9C7] text-xs uppercase text-[#5A4448]">
                  <th className="py-2 pr-4">Fecha y hora</th>
                  <th className="py-2 pr-4">Método</th>
                  <th className="py-2 pr-4">Referencia</th>
                  <th className="py-2 pr-4">Verificado por</th>
                  <th className="py-2 text-right">Monto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1E8DA]">
                {paymentRows.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4 text-xs">
                      {formatDateTimeLima(p.paidAt)}
                    </td>
                    <td className="py-2.5 pr-4 font-medium">
                      {PAYMENT_METHOD_LABELS[p.method]}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-[#5A4448]">
                      {p.reference ?? "—"}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-[#5A4448]">
                      {p.verifierName ?? "Sistema"}
                    </td>
                    <td className="py-2.5 text-right font-semibold text-[#6B1E2E]">
                      {formatMoney(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function ReservaDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ creada?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-[#E6D9C7] bg-white p-8 text-sm text-[#5A4448]">
          Cargando detalle de reserva...
        </div>
      }
    >
      <ReservaDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
