import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, ne } from "drizzle-orm";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileDown,
  MapPin,
  MessageCircle,
  Upload,
} from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { VerifyBookingPhoneCard } from "@/components/public/verify-phone-card";
import { db } from "@/lib/db";
import {
  guests,
  invoices,
  payments,
  reservations,
  rooms,
  roomTypes,
} from "@/db/schema";
import { hasVerifiedBookingAccess } from "@/lib/booking-access";
import { formatDateLima, formatDateTimeLima } from "@/lib/dates";
import { getCurrentLocale } from "@/lib/i18n-helpers";
import { formatMoney, toNumber } from "@/lib/money";
import {
  buildPublicWhatsAppUrl,
  GOOGLE_MAPS_DIRECT_URL,
} from "@/lib/public-constants";
import { getPublicHostelData } from "@/lib/public-data";
import { computeReservationBalance } from "@/lib/reservations";
import {
  PAYMENT_METHOD_LABELS,
  RESERVATION_STATUS_LABELS,
} from "@/lib/ui-labels";

export const metadata: Metadata = {
  title: "Mi reserva | Hostal La Bombonera",
  description: "Consulta el estado, pagos y comprobantes de tu reserva.",
  robots: { index: false, follow: false },
};

async function MiReservaContent({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string; code?: string }>;
}) {
  const [sp, locale] = await Promise.all([searchParams, getCurrentLocale()]);
  const isEn = locale === "en";
  const rawCode = (sp.codigo ?? sp.code ?? "").trim().toUpperCase();

  if (!rawCode) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <VerifyBookingPhoneCard redirectTo="mi_reserva" />
      </div>
    );
  }

  const [row] = await db
    .select({
      id: reservations.id,
      code: reservations.code,
      status: reservations.status,
      createdAt: reservations.createdAt,
      paymentReported: reservations.paymentReported,
      paymentObservation: reservations.paymentObservation,
      checkIn: reservations.checkIn,
      checkOut: reservations.checkOut,
      nights: reservations.nights,
      total: reservations.total,
      paid: reservations.paid,
      roomNumber: rooms.number,
      roomTypeName: roomTypes.name,
      guestFirst: guests.firstName,
      guestLast: guests.lastName,
    })
    .from(reservations)
    .innerJoin(rooms, eq(reservations.roomId, rooms.id))
    .innerJoin(roomTypes, eq(reservations.roomTypeId, roomTypes.id))
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .where(eq(reservations.code, rawCode))
    .limit(1);

  if (!row) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-10">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
          {isEn
            ? `We could not find a reservation with code ${rawCode}.`
            : `No encontramos una reserva con el código ${rawCode}.`}
        </div>
        <VerifyBookingPhoneCard redirectTo="mi_reserva" />
      </div>
    );
  }

  const hasAccess = await hasVerifiedBookingAccess(row.code);
  if (!hasAccess) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <VerifyBookingPhoneCard code={row.code} redirectTo="mi_reserva" />
      </div>
    );
  }

  const [paymentRows, invoiceRows, hostelData] = await Promise.all([
    db
      .select({
        id: payments.id,
        amount: payments.amount,
        method: payments.method,
        paidAt: payments.paidAt,
      })
      .from(payments)
      .where(eq(payments.reservationId, row.id))
      .orderBy(desc(payments.paidAt)),
    db
      .select({
        id: invoices.id,
        fullNumber: invoices.fullNumber,
        type: invoices.type,
        total: invoices.total,
      })
      .from(invoices)
      .where(
        and(
          eq(invoices.reservationId, row.id),
          ne(invoices.status, "anulado")
        )
      )
      .orderBy(desc(invoices.issuedAt)),
    getPublicHostelData(),
  ]);

  const balance = computeReservationBalance(row.total, row.paid);
  const waUrl = buildPublicWhatsAppUrl(
    isEn
      ? `Hello, I am checking my booking ${row.code} (${row.guestFirst} ${row.guestLast}).`
      : `Hola, consulto por mi reserva ${row.code} (${row.guestFirst} ${row.guestLast}).`,
    hostelData.info.whatsappNumber
  );

  const isConfirmedOrFurther =
    row.status === "confirmada" ||
    row.status === "en_casa" ||
    row.status === "finalizada";

  const stepActive =
    row.status === "en_casa" || row.status === "finalizada"
      ? 4
      : isConfirmedOrFurther
        ? 3
        : row.paymentReported
          ? 2
          : 1;

  const canUploadMore =
    balance > 0 && row.status !== "cancelada" && row.status !== "finalizada";

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <div className="rounded-2xl border border-border-subtle bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              {isEn ? "My Booking" : "Mi reserva"}
            </p>
            <h1 className="mt-1 font-mono text-2xl font-bold text-brand-deep">
              {row.code}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-text-secondary">
              <Clock className="h-3.5 w-3.5 text-brand-action" />
              {isEn ? "Booked on" : "Registrada el"}{" "}
              <strong>{formatDateTimeLima(row.createdAt)}</strong> (hora Lima)
            </p>
          </div>
          <span className="rounded-full bg-surface px-3 py-1 text-xs font-bold text-brand-deep">
            {RESERVATION_STATUS_LABELS[row.status]}
          </span>
        </div>

        {/* Línea de tiempo */}
        {row.status === "pago_observado" ? (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
            <p className="flex items-center gap-1.5 font-bold">
              <AlertTriangle className="h-4 w-4" />
              {isEn ? "Payment requires review" : "Pago observado por recepción"}
            </p>
            <p className="mt-1">
              {row.paymentObservation ??
                (isEn
                  ? "We could not verify your transfer. Please upload a clearer proof or contact reception."
                  : "No pudimos verificar tu comprobante. Sube otra captura o escríbenos por WhatsApp.")}
            </p>
          </div>
        ) : row.status === "cancelada" ? (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
            {isEn ? "This booking has been cancelled." : "Esta reserva fue cancelada."}
          </div>
        ) : (
          <ol className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              {
                n: 1,
                label: isEn ? "Request" : "Solicitud",
              },
              {
                n: 2,
                label: isEn ? "Verifying payment" : "Pago en verificación",
              },
              {
                n: 3,
                label: isEn ? "Confirmed" : "Confirmada",
              },
              {
                n: 4,
                label:
                  row.status === "finalizada"
                    ? isEn
                      ? "Checked out"
                      : "Finalizada"
                    : isEn
                      ? "Checked in"
                      : "En casa",
              },
            ].map((st) => {
              const done = stepActive >= st.n;
              return (
                <li
                  key={st.n}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    done
                      ? "border-brand-action bg-surface text-brand-deep"
                      : "border-border-subtle bg-white text-text-secondary"
                  }`}
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      done ? "text-brand-action" : "opacity-30"
                    }`}
                  />
                  <span>{st.label}</span>
                </li>
              );
            })}
          </ol>
        )}

        {/* Detalle de estancia */}
        <dl className="mt-6 grid gap-3 rounded-xl border border-border-subtle bg-surface p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold text-text-secondary">
              {isEn ? "Guest" : "Huésped"}
            </dt>
            <dd className="font-semibold text-brand-deep">
              {row.guestFirst} {row.guestLast}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-text-secondary">
              {isEn ? "Room" : "Habitación"}
            </dt>
            <dd className="font-semibold text-brand-deep">
              {row.roomTypeName} · Hab. {row.roomNumber}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-xs font-semibold text-text-secondary">
              <CalendarDays className="h-3.5 w-3.5 text-brand-action" />
              {isEn ? "Stay dates" : "Fechas de estancia"}
            </dt>
            <dd className="font-semibold text-brand-deep">
              {formatDateLima(row.checkIn)} → {formatDateLima(row.checkOut)} (
              {row.nights} {isEn ? "night(s)" : "noche(s)"})
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-text-secondary">
              {isEn ? "Total / Paid / Balance" : "Total / Pagado / Saldo"}
            </dt>
            <dd className="font-semibold text-brand-deep">
              {formatMoney(row.total)} · {formatMoney(row.paid)} ·{" "}
              <span className="text-brand-action">
                {isEn ? "Balance" : "Saldo"} {formatMoney(balance)}
              </span>
            </dd>
          </div>
        </dl>

        {/* Pagos realizados */}
        <div className="mt-6">
          <h2 className="text-sm font-bold text-brand-deep">
            {isEn ? "Recorded payments" : "Pagos realizados"}
          </h2>
          {paymentRows.length === 0 ? (
            <p className="mt-1.5 text-xs text-text-secondary">
              {isEn
                ? "No confirmed payments recorded yet."
                : "Aún no hay pagos confirmados registrados."}
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-border-subtle rounded-xl border border-border-subtle text-xs">
              {paymentRows.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
                >
                  <span>
                    <strong>{PAYMENT_METHOD_LABELS[p.method]}</strong> ·{" "}
                    {formatDateTimeLima(p.paidAt)}
                  </span>
                  <span className="font-bold text-brand-action">
                    {formatMoney(toNumber(p.amount))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Boletas / Facturas */}
        <div className="mt-6">
          <h2 className="text-sm font-bold text-brand-deep">
            {isEn
              ? "Receipts & Invoices (Simulated PDF)"
              : "Boletas / Facturas (PDF simulado)"}
          </h2>
          {invoiceRows.length === 0 ? (
            <p className="mt-1.5 text-xs text-text-secondary">
              {isEn
                ? "Available automatically once reception confirms a payment."
                : "Se emitirán automáticamente cuando recepción confirme un pago."}
            </p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2">
              {invoiceRows.map((inv) => (
                <a
                  key={inv.id}
                  href={`/api/invoices/${inv.id}/pdf`}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-brand-action bg-white px-3.5 py-2 text-xs font-semibold text-brand-action hover:bg-surface"
                >
                  <FileDown className="h-4 w-4" />
                  {inv.fullNumber} ({formatMoney(toNumber(inv.total))})
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Acciones */}
        <div className="mt-6 flex flex-wrap gap-3 border-t border-border-subtle pt-5">
          {canUploadMore ? (
            <Link
              href={`/reservar?step=4&code=${encodeURIComponent(row.code)}`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
            >
              <Upload className="h-4 w-4" />
              {isEn ? "Send another payment proof" : "Enviar otro comprobante"}
            </Link>
          ) : null}

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#1A7F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14653b]"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>

          <a
            href={GOOGLE_MAPS_DIRECT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border-subtle bg-white px-4 py-2 text-sm font-semibold text-brand-deep hover:bg-surface"
          >
            <MapPin className="h-4 w-4 text-brand-action" />
            {isEn ? "Directions" : "Cómo llegar"}
          </a>
        </div>
      </div>
    </div>
  );
}

export default function MiReservaPage({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string; code?: string }>;
}) {
  return (
    <PublicShell>
      <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-10" />}>
        <MiReservaContent searchParams={searchParams} />
      </Suspense>
    </PublicShell>
  );
}
