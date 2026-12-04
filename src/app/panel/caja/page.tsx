import { Suspense } from "react";
import Link from "next/link";
import { and, desc, eq, gte, lt } from "drizzle-orm";
import { fromZonedTime } from "date-fns-tz";
import { Wallet } from "lucide-react";
import { db } from "@/lib/db";
import {
  guests,
  payments,
  reservations,
  rooms,
  users,
  type PaymentMethod,
} from "@/db/schema";
import {
  addDaysISO,
  formatDateLima,
  formatDateTimeLima,
  LIMA_TIMEZONE,
  parseLimaDateInput,
  todayLimaISO,
} from "@/lib/dates";
import { formatMoney, roundMoney, toNumber } from "@/lib/money";
import { PAYMENT_METHOD_LABELS } from "@/lib/ui-labels";
import { PrintButton } from "@/components/panel/print-button";

const METHODS: readonly PaymentMethod[] = [
  "yape",
  "plin",
  "efectivo",
  "tarjeta",
  "transferencia",
];

async function CajaContent({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const params = await searchParams;
  const today = todayLimaISO();
  const selectedDate =
    (params.date ? parseLimaDateInput(params.date) : null) ?? today;
  const nextDate = addDaysISO(selectedDate, 1);

  const rangeStart = fromZonedTime(`${selectedDate} 00:00:00`, LIMA_TIMEZONE);
  const rangeEnd = fromZonedTime(`${nextDate} 00:00:00`, LIMA_TIMEZONE);

  const paymentRows = await db
    .select({
      id: payments.id,
      amount: payments.amount,
      method: payments.method,
      reference: payments.reference,
      paidAt: payments.paidAt,
      reservationId: reservations.id,
      reservationCode: reservations.code,
      roomNumber: rooms.number,
      guestFirst: guests.firstName,
      guestLast: guests.lastName,
      verifierName: users.name,
    })
    .from(payments)
    .innerJoin(reservations, eq(payments.reservationId, reservations.id))
    .innerJoin(rooms, eq(reservations.roomId, rooms.id))
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .leftJoin(users, eq(payments.verifiedBy, users.id))
    .where(and(gte(payments.paidAt, rangeStart), lt(payments.paidAt, rangeEnd)))
    .orderBy(desc(payments.paidAt));

  const totalsByMethod: Record<PaymentMethod, number> = {
    yape: 0,
    plin: 0,
    efectivo: 0,
    tarjeta: 0,
    transferencia: 0,
  };

  let grandTotal = 0;
  for (const p of paymentRows) {
    const amt = toNumber(p.amount);
    totalsByMethod[p.method] = roundMoney(totalsByMethod[p.method] + amt);
    grandTotal = roundMoney(grandTotal + amt);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-deep">
            Caja — Cierre del día
          </h1>
          <p className="text-sm text-text-secondary">
            Hostal La Bombonera · Fecha: {formatDateLima(selectedDate)} (hora
            Lima)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <form method="GET" action="/panel/caja" className="flex gap-2">
            <input
              type="date"
              name="date"
              aria-label="Filtrar fecha de caja"
              defaultValue={selectedDate}
              className="min-h-[44px] rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
            />
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
            >
              Ver fecha
            </button>
          </form>
          <PrintButton />
        </div>
      </div>

      {/* Total general y resumen por método */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="rounded-xl border border-brand-action/30 bg-brand-action p-4 text-white sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-xs uppercase text-surface/80">
            <span>Total día</span>
            <Wallet className="h-4 w-4 text-brand-deep" />
          </div>
          <p className="mt-2 text-2xl font-bold">{formatMoney(grandTotal)}</p>
          <p className="mt-1 text-xs text-surface/80">
            {paymentRows.length} movimiento(s)
          </p>
        </div>

        {METHODS.map((method) => (
          <div
            key={method}
            className="rounded-xl border border-border-subtle bg-white p-4 shadow-xs"
          >
            <p className="text-xs font-semibold uppercase text-text-secondary">
              {PAYMENT_METHOD_LABELS[method]}
            </p>
            <p className="mt-2 text-xl font-bold text-brand-action">
              {formatMoney(totalsByMethod[method])}
            </p>
          </div>
        ))}
      </div>

      {/* Detalle de pagos */}
      <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-brand-deep">
          Movimientos registrados ({paymentRows.length})
        </h2>

        {paymentRows.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">
            No hay pagos registrados el {formatDateLima(selectedDate)}.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-xs uppercase text-text-secondary">
                  <th className="py-2.5 pr-4">Hora</th>
                  <th className="py-2.5 pr-4">Reserva</th>
                  <th className="py-2.5 pr-4">Huésped</th>
                  <th className="py-2.5 pr-4">Método</th>
                  <th className="py-2.5 pr-4">Referencia</th>
                  <th className="py-2.5 pr-4">Verificado por</th>
                  <th className="py-2.5 text-right">Monto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {paymentRows.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4 text-xs">
                      {formatDateTimeLima(p.paidAt)}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold text-brand-action">
                      <Link
                        href={`/panel/reservas/${p.reservationId}`}
                        className="hover:underline"
                      >
                        {p.reservationCode} (Hab. {p.roomNumber})
                      </Link>
                    </td>
                    <td className="py-2.5 pr-4">
                      {p.guestFirst} {p.guestLast}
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
                    <td className="py-2.5 text-right font-semibold text-text-primary">
                      {formatMoney(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-brand-action font-bold">
                  <td colSpan={6} className="py-3 text-right text-brand-action">
                    TOTAL DEL DÍA
                  </td>
                  <td className="py-3 text-right text-base text-brand-action">
                    {formatMoney(grandTotal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function CajaPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando caja del día...
        </div>
      }
    >
      <CajaContent searchParams={searchParams} />
    </Suspense>
  );
}
