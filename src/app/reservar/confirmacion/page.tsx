import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import {
  CheckCircle2,
  MapPin,
  MessageCircle,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { VerifyBookingPhoneCard } from "@/components/public/verify-phone-card";
import { ConfirmationTracker } from "@/components/public/confirmation-tracker";
import { CesWidget } from "@/components/public/ces-widget";
import { BookingReceiptsCard } from "@/components/public/booking-receipts-card";
import { db } from "@/lib/db";
import {
  guests,
  invoices,
  paymentProofs,
  reservations,
  rooms,
  roomTypes,
} from "@/db/schema";
import { hasVerifiedBookingAccess } from "@/lib/booking-access";
import { formatDateLima } from "@/lib/dates";
import { formatMoney, toNumber } from "@/lib/money";
import {
  buildPublicWhatsAppUrl,
  GOOGLE_MAPS_DIRECT_URL,
} from "@/lib/public-constants";
import { getPublicHostelData } from "@/lib/public-data";
import { computeReservationBalance } from "@/lib/reservations";

export const metadata: Metadata = {
  title: "Confirmación de reserva | Hostal La Bombonera",
  description: "Resumen y código de tu reserva en el Hostal La Bombonera.",
  robots: {
    index: false,
    follow: false,
  },
};

async function ConfirmationQueryContent({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string; code?: string }>;
}) {
  const sp = await searchParams;
  const rawCode = (sp.codigo ?? sp.code ?? "").trim().toUpperCase();

  if (!rawCode) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <VerifyBookingPhoneCard redirectTo="confirmacion" />
      </div>
    );
  }

  const [row] = await db
    .select({
      id: reservations.id,
      code: reservations.code,
      status: reservations.status,
      paymentReported: reservations.paymentReported,
      paymentObservation: reservations.paymentObservation,
      invoiceType: reservations.invoiceType,
      cesScore: reservations.cesScore,
      checkIn: reservations.checkIn,
      checkOut: reservations.checkOut,
      nights: reservations.nights,
      total: reservations.total,
      deposit: reservations.deposit,
      paid: reservations.paid,
      arrivalTime: reservations.arrivalTime,
      roomNumber: rooms.number,
      roomTypeName: roomTypes.name,
      guestFirst: guests.firstName,
      guestLast: guests.lastName,
      staysCount: guests.staysCount,
      isFrequent: guests.isFrequent,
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
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          No encontramos una reserva con el código <strong>{rawCode}</strong>.
          Verifica el código e intenta nuevamente.
        </div>
        <VerifyBookingPhoneCard redirectTo="confirmacion" />
      </div>
    );
  }

  const verified = await hasVerifiedBookingAccess(row.code);
  if (!verified) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <VerifyBookingPhoneCard code={row.code} redirectTo="confirmacion" />
      </div>
    );
  }

  const [hostelData, issuedInvoices, pendingProofs] = await Promise.all([
    getPublicHostelData(),
    db
      .select({
        id: invoices.id,
        type: invoices.type,
        fullNumber: invoices.fullNumber,
        total: invoices.total,
        issuedAt: invoices.issuedAt,
      })
      .from(invoices)
      .where(
        and(
          eq(invoices.reservationId, row.id),
          eq(invoices.status, "emitido")
        )
      )
      .orderBy(desc(invoices.issuedAt)),
    db
      .select({ declaredAmount: paymentProofs.declaredAmount })
      .from(paymentProofs)
      .where(
        and(
          eq(paymentProofs.reservationId, row.id),
          eq(paymentProofs.status, "pendiente")
        )
      )
      .orderBy(desc(paymentProofs.createdAt))
      .limit(1),
  ]);
  const balance = computeReservationBalance(row.total, row.paid);
  const waUrl = buildPublicWhatsAppUrl(
    `Hola, acabo de registrar mi reserva ${row.code} (${formatDateLima(row.checkIn)} al ${formatDateLima(row.checkOut)}, monto ${formatMoney(row.deposit)}) en ${hostelData.info.name}.`,
    hostelData.info.whatsappNumber
  );

  const isConfirmed =
    row.status === "confirmada" ||
    row.status === "en_casa" ||
    row.status === "finalizada";
  const isObserved = row.status === "pago_observado";
  const isVerifying = row.status === "pendiente_pago" && row.paymentReported;
  const verifyingAmount = isVerifying
    ? toNumber(pendingProofs[0]?.declaredAmount ?? row.deposit)
    : 0;
  const remainingAfterVerify = isVerifying
    ? Math.max(0, balance - verifyingAmount)
    : balance;

  const remainingStaysForBenefit = Math.max(0, 5 - row.staysCount);

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-10">
      <ConfirmationTracker code={row.code} total={Number(row.total)} />
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
              {isConfirmed
                ? "Reserva confirmada"
                : isObserved
                  ? "Pago observado"
                  : isVerifying
                    ? "Pago en verificación"
                    : "Reserva registrada"}
            </p>
            <h1 className="text-2xl font-bold text-brand-deep">
              Código {row.code}
            </h1>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-brand-action/30 bg-surface px-4 py-3 text-xs text-text-primary">
          Guarda tu código <strong className="font-mono text-brand-deep">{row.code}</strong>.{" "}
          <Link href="/mi-reserva" className="font-semibold text-brand-action underline">
            Consulta tu reserva en Mi reserva
          </Link>{" "}
          en cualquier momento sin crear cuenta.
        </div>

        <BookingReceiptsCard
          code={row.code}
          initialStatus={row.status}
          initialPaymentReported={row.paymentReported}
          initialVerifyingAmount={verifyingAmount}
          initialBalance={balance}
          initialInvoices={issuedInvoices.map((inv) => ({
            id: inv.id,
            type: inv.type,
            fullNumber: inv.fullNumber,
            total: toNumber(inv.total),
            issuedAtIso: inv.issuedAt.toISOString(),
          }))}
        />

        {/* Línea de tiempo de verificación según forma de pago */}
        {!row.paymentReported && !isObserved && toNumber(row.paid) === 0 ? (
          <ol
            aria-label="Estado de reserva"
            className="mt-5 grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-3"
          >
            <li className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 font-semibold text-emerald-900">
              Reserva registrada ✓
            </li>
            <li
              className={`rounded-lg border px-2.5 py-2 font-semibold ${
                isConfirmed
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-brand-light bg-surface text-brand-deep"
              }`}
            >
              Recepción confirma {isConfirmed ? "✓" : "·"}
            </li>
            <li className="rounded-lg border border-border-subtle bg-surface px-2.5 py-2 font-semibold text-text-secondary">
              Pagas al llegar
            </li>
          </ol>
        ) : (
          <ol
            aria-label="Estado de verificación"
            className="mt-5 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4"
          >
            <li className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 font-semibold text-emerald-900">
              Reserva registrada ✓
            </li>
            <li
              className={`rounded-lg border px-2.5 py-2 font-semibold ${
                isVerifying || isConfirmed
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-border-subtle bg-surface text-text-secondary"
              }`}
            >
              Comprobante enviado {isVerifying || isConfirmed ? "✓" : "·"}
            </li>
            <li
              className={`rounded-lg border px-2.5 py-2 font-semibold ${
                isConfirmed
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : isVerifying
                    ? "border-brand-light bg-surface text-brand-deep"
                    : "border-border-subtle bg-surface text-text-secondary"
              }`}
            >
              Recepción verifica {isConfirmed ? "✓" : "·"}
            </li>
            <li
              className={`rounded-lg border px-2.5 py-2 font-semibold ${
                isConfirmed
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-border-subtle bg-surface text-text-secondary"
              }`}
            >
              Reserva confirmada {isConfirmed ? "✓" : "·"}
            </li>
          </ol>
        )}

        {isVerifying ? (
          <div className="mt-4 rounded-xl border border-brand-light bg-surface px-4 py-3 text-xs font-medium text-brand-deep">
            <strong>Tu habitación queda bloqueada 24 h mientras verificamos.</strong>{" "}
            Puedes recargar esta página o{" "}
            <Link
              href={`/reservar/confirmacion?codigo=${encodeURIComponent(row.code)}`}
              className="font-bold text-brand-action underline"
            >
              consultar el estado aquí
            </Link>
            .
          </div>
        ) : null}

        {isObserved ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
            <span>
              <strong>Pago observado:</strong>{" "}
              {row.paymentObservation ??
                "Recepción no pudo validar tu comprobante. Por favor envía uno nuevo o contáctanos por WhatsApp."}
            </span>
          </div>
        ) : null}

        <p className="mt-4 text-sm text-text-primary">
          ¡Gracias,{" "}
          <strong>
            {row.guestFirst} {row.guestLast}
          </strong>
          !{" "}
          {isConfirmed
            ? "Tu pago fue verificado y tu reserva está confirmada."
            : "Tu reserva está registrada en nuestro sistema de recepción."}
        </p>

        <dl className="mt-6 grid gap-3 rounded-xl bg-surface p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-text-secondary">Habitación asignada</dt>
            <dd className="font-bold text-brand-action">
              {row.roomTypeName} · Hab. {row.roomNumber}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-text-secondary">Fechas</dt>
            <dd className="font-semibold">
              {formatDateLima(row.checkIn)} al {formatDateLima(row.checkOut)} (
              {row.nights} noche{row.nights === 1 ? "" : "s"})
            </dd>
          </div>
          <div>
            <dt className="text-xs text-text-secondary">Total de estancia</dt>
            <dd className="font-bold text-text-primary">
              {formatMoney(row.total)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-text-secondary">
              {isVerifying ? "En verificación" : "Adelanto sugerido"}
            </dt>
            <dd className="font-semibold text-amber-800">
              {formatMoney(isVerifying ? verifyingAmount : row.deposit)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-text-secondary">
              {isVerifying ? "Saldo" : "Saldo por pagar"}
            </dt>
            <dd className="font-bold text-brand-action">
              {formatMoney(isVerifying ? remainingAfterVerify : balance)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-text-secondary">Check-in / Llegada</dt>
            <dd className="flex items-center gap-1 font-medium">
              <Clock className="h-3.5 w-3.5 text-brand-action" />
              {row.arrivalTime ?? `Desde ${hostelData.info.checkInTime}`}
            </dd>
          </div>
        </dl>

        {/* Programa de cliente frecuente (solo si está activado en Ajustes) */}
        {hostelData.info.loyaltyEnabled ? (
          <div className="mt-4 rounded-xl border border-brand-light/60 bg-surface px-4 py-3 text-xs text-brand-deep">
            <strong>Programa de cliente frecuente:</strong>{" "}
            {row.isFrequent || remainingStaysForBenefit === 0
              ? "¡Ya eres cliente frecuente del Hostal La Bombonera!"
              : `Te faltan ${remainingStaysForBenefit} estancia(s) para tu beneficio de noche de descuento (llevas ${row.staysCount}/5).`}
          </div>
        ) : null}

        {row.status === "pendiente_pago" || row.status === "pago_observado" ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface px-4 py-3 text-xs text-text-primary">
            <span>
              {row.paymentReported && !isObserved
                ? "Comprobante enviado. Recepción validará tu abono pronto."
                : "¿Deseas cambiar tu medio de pago o subir tu comprobante?"}
            </span>
            <Link
              href={`/reservar?step=3&code=${encodeURIComponent(row.code)}`}
              className="font-semibold text-brand-action underline"
            >
              {row.paymentReported && !isObserved
                ? "Enviar otro comprobante"
                : "Subir comprobante o cambiar pago"}
            </Link>
          </div>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#1A7F4B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14653b]"
          >
            <MessageCircle className="h-4 w-4" />
            Escribir por WhatsApp
          </a>
          <a
            href={GOOGLE_MAPS_DIRECT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-brand-action px-4 py-2.5 text-sm font-semibold text-brand-action hover:bg-surface"
          >
            <MapPin className="h-4 w-4" />
            Ver en Google Maps
          </a>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-center">
          <Link
            href={`/mi-reserva?codigo=${encodeURIComponent(row.code)}`}
            className="text-xs font-semibold text-brand-action hover:underline"
          >
            Ver estado completo en Mi reserva →
          </Link>
          <Link
            href="/"
            className="text-xs font-medium text-text-secondary hover:underline"
          >
            Volver al inicio
          </Link>
        </div>

        <details className="mt-6 rounded-xl border border-border-subtle bg-surface p-4">
          <summary className="cursor-pointer text-xs font-bold text-brand-deep">
            ¿Qué tan fácil fue reservar?
          </summary>
          <div className="mt-2">
            <CesWidget
              code={row.code}
              alreadySubmitted={typeof row.cesScore === "number"}
            />
          </div>
        </details>
      </div>
    </div>
  );
}

export default function ConfirmacionQueryPage({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string; code?: string }>;
}) {
  return (
    <PublicShell>
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl px-4 py-12 text-sm text-text-secondary">
            Cargando confirmación...
          </div>
        }
      >
        <ConfirmationQueryContent searchParams={searchParams} />
      </Suspense>
    </PublicShell>
  );
}
