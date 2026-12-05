import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { ArrowLeft, CheckCircle2, FileDown, MessageCircle, Star } from "lucide-react";
import { db } from "@/lib/db";
import {
  guests,
  invoices,
  payments,
  reservations,
  rooms,
  roomTypes,
  users,
} from "@/db/schema";
import { getSession } from "@/lib/auth";
import { formatDateLima, formatDateTimeLima } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { getPublicSiteUrl } from "@/lib/public-constants";
import { computeReservationBalance } from "@/lib/reservations";
import {
  CHANNEL_LABELS,
  PAYMENT_METHOD_LABELS,
  RESERVATION_STATUS_BADGE,
  RESERVATION_STATUS_LABELS,
} from "@/lib/ui-labels";
import { ReservationActions } from "@/components/panel/reservation-actions";
import { InvoiceVoidButton } from "@/components/panel/invoice-void-button";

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

  const [session, paymentRows, allRooms, invoiceRows] = await Promise.all([
    getSession(),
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
    db
      .select()
      .from(invoices)
      .where(eq(invoices.reservationId, id))
      .orderBy(desc(invoices.issuedAt)),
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
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-brand-action hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver a reservas
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-brand-deep">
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
          <p className="text-sm text-text-secondary">
            Habitación {room.number} ({roomType.name}) · Piso {room.floor}
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-white px-4 py-3 text-right">
          <p className="text-xs text-text-secondary">Saldo pendiente</p>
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
        <div className="rounded-xl border border-border-subtle bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-text-secondary">
            Estancia
          </p>
          <p className="mt-2 text-sm font-semibold text-text-primary">
            {formatDateLima(reservation.checkIn)} →{" "}
            {formatDateLima(reservation.checkOut)}
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            {reservation.nights} noche{reservation.nights === 1 ? "" : "s"} ·{" "}
            {reservation.adults} adulto{reservation.adults === 1 ? "" : "s"}
            {reservation.children > 0
              ? `, ${reservation.children} niño(s)`
              : ""}
          </p>
          {reservation.arrivalTime ? (
            <p className="mt-1 text-xs text-text-secondary">
              Llegada estimada: {reservation.arrivalTime}
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-border-subtle bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-text-secondary">
            Huésped
          </p>
          <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-text-primary">
            {guest.firstName} {guest.lastName}
            {guest.isFrequent ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-brand-light/20 px-2 py-0.5 text-[10px] font-bold text-brand-action">
                <Star className="h-3 w-3 text-brand-deep" /> Frecuente
              </span>
            ) : null}
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            {guest.phone ?? "Sin celular"} ·{" "}
            {guest.docType && guest.docNumber
              ? `${guest.docType}: ${guest.docNumber}`
              : "Documento pendiente"}
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            Estancias completadas: {guest.staysCount}
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-text-secondary">
            Montos y origen
          </p>
          <p className="mt-2 text-sm">
            Total:{" "}
            <strong className="text-brand-action">
              {formatMoney(reservation.total)}
            </strong>
          </p>
          <p className="text-xs text-text-secondary">
            Pagado: {formatMoney(reservation.paid)} · Adelanto ref.:{" "}
            {formatMoney(reservation.deposit)}
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            Canal: {CHANNEL_LABELS[reservation.channel]} ·{" "}
            {reservation.invoiceType === "factura"
              ? `Factura (${reservation.ruc ?? "-"})`
              : "Boleta"}
          </p>
        </div>
      </div>

      {reservation.notes ? (
        <div className="rounded-xl border border-border-subtle bg-white p-4 text-sm text-text-primary">
          <strong className="text-xs uppercase text-text-secondary">Notas:</strong>
          <p className="mt-1 whitespace-pre-line">{reservation.notes}</p>
        </div>
      ) : null}

      {reservation.status === "finalizada" && guest.phone ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-light/60 bg-surface p-4 text-xs text-brand-deep">
          <span>
            Estancia finalizada: invita a{" "}
            <strong>{guest.firstName}</strong> a dejar una reseña sobre su
            estadía.
          </span>
          <a
            href={`https://wa.me/${guest.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
              `¡Hola ${guest.firstName}! Gracias por hospedarte en Hostal La Bombonera (Chepén). ¿Nos ayudas con una breve reseña? Puedes dejarla aquí: ${getPublicSiteUrl()}/resenas${process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ? ` o en Google: ${process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL}` : ""}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1A7F4B] px-3.5 py-2 font-semibold text-white hover:bg-[#14653b]"
          >
            Pedir reseña por WhatsApp
          </a>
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
      <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-brand-deep">
          Pagos registrados ({paymentRows.length})
        </h2>
        {paymentRows.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">
            Aún no hay pagos registrados para esta reserva.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-xs uppercase text-text-secondary">
                  <th className="py-2 pr-4">Fecha y hora</th>
                  <th className="py-2 pr-4">Método</th>
                  <th className="py-2 pr-4">Referencia</th>
                  <th className="py-2 pr-4">Verificado por</th>
                  <th className="py-2 text-right">Monto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {paymentRows.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4 text-xs">
                      {formatDateTimeLima(p.paidAt)}
                    </td>
                    <td className="py-2.5 pr-4 font-medium">
                      {PAYMENT_METHOD_LABELS[p.method]}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-text-secondary">
                      {p.reference ?? "—"}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-text-secondary">
                      {p.verifierName ?? "Sistema"}
                    </td>
                    <td className="py-2.5 text-right font-semibold text-brand-action">
                      {formatMoney(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Comprobantes PDF simulados (Complemento B.4 y B.5) */}
      <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-brand-deep">
          Comprobantes emitidos (Boleta / Factura PDF simulada)
        </h2>
        {invoiceRows.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">
            Aún no hay comprobantes emitidos. Se generan automáticamente al
            confirmar cada pago.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {invoiceRows.map((inv) => {
              const pdfUrl = `${getPublicSiteUrl()}/api/invoices/${inv.id}/pdf`;
              const waPhone = (guest.phone ?? "").replace(/\D/g, "");
              return (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-3.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-brand-deep">
                      {inv.fullNumber} ({inv.type.toUpperCase()}) ·{" "}
                      {formatMoney(inv.total)}
                    </p>
                    <p className="text-text-secondary">
                      Estado:{" "}
                      <strong
                        className={
                          inv.status === "anulado"
                            ? "text-red-700"
                            : "text-emerald-800"
                        }
                      >
                        {inv.status === "anulado"
                          ? `Anulado (simulado): ${inv.voidReason ?? ""}`
                          : "Emitido (simulado)"}
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`/api/invoices/${inv.id}/pdf`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-brand-action px-3 py-1.5 font-semibold text-white hover:bg-brand-action-hover"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      Descargar PDF
                    </a>
                    {waPhone ? (
                      <a
                        href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                          `Hola ${guest.firstName}, aquí tienes tu comprobante ${inv.fullNumber} de tu reserva ${reservation.code} en Hostal La Bombonera: ${pdfUrl}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#1A7F4B] px-3 py-1.5 font-semibold text-white hover:bg-[#14653b]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Reenviar por WhatsApp
                      </a>
                    ) : null}
                    {session?.role === "propietario" && inv.status !== "anulado" ? (
                      <InvoiceVoidButton invoiceId={inv.id} />
                    ) : null}
                  </div>
                </div>
              );
            })}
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
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando detalle de reserva...
        </div>
      }
    >
      <ReservaDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
