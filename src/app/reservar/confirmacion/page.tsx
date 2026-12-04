import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import {
  CheckCircle2,
  MapPin,
  MessageCircle,
  Clock,
} from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { VerifyBookingPhoneCard } from "@/components/public/verify-phone-card";
import { ConfirmationTracker } from "@/components/public/confirmation-tracker";
import { db } from "@/lib/db";
import { guests, reservations, rooms, roomTypes } from "@/db/schema";
import { hasVerifiedBookingAccess } from "@/lib/booking-access";
import { formatDateLima } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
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
      code: reservations.code,
      status: reservations.status,
      paymentReported: reservations.paymentReported,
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

  const hostelData = await getPublicHostelData();
  const balance = computeReservationBalance(row.total, row.paid);
  const waUrl = buildPublicWhatsAppUrl(
    `Hola, acabo de registrar mi reserva ${row.code} (${formatDateLima(row.checkIn)} al ${formatDateLima(row.checkOut)}) en ${hostelData.info.name}.`,
    hostelData.info.whatsappNumber
  );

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
              Reserva registrada
            </p>
            <h1 className="text-2xl font-bold text-brand-deep">
              Código {row.code}
            </h1>
          </div>
        </div>

        <p className="mt-4 text-sm text-text-primary">
          ¡Gracias,{" "}
          <strong>
            {row.guestFirst} {row.guestLast}
          </strong>
          ! Tu reserva está registrada en nuestro sistema de recepción como{" "}
          <strong>pendiente de verificación de pago</strong>.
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
            <dt className="text-xs text-text-secondary">Adelanto sugerido</dt>
            <dd className="font-semibold text-text-primary">
              {formatMoney(row.deposit)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-text-secondary">Saldo por pagar</dt>
            <dd className="font-bold text-brand-action">{formatMoney(balance)}</dd>
          </div>
          <div>
            <dt className="text-xs text-text-secondary">Check-in / Llegada</dt>
            <dd className="flex items-center gap-1 font-medium">
              <Clock className="h-3.5 w-3.5 text-brand-action" />
              {row.arrivalTime ?? `Desde ${hostelData.info.checkInTime}`}
            </dd>
          </div>
        </dl>

        {/* Programa de cliente frecuente (C.8) */}
        <div className="mt-4 rounded-xl border border-brand-light/60 bg-surface px-4 py-3 text-xs text-brand-deep">
          <strong>Programa de cliente frecuente:</strong>{" "}
          {row.isFrequent || remainingStaysForBenefit === 0
            ? "¡Ya eres cliente frecuente del Hostal La Bombonera!"
            : `Te faltan ${remainingStaysForBenefit} estancia(s) para tu beneficio de noche de descuento (llevas ${row.staysCount}/5).`}
        </div>

        {row.status === "pendiente_pago" ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface px-4 py-3 text-xs text-text-primary">
            <span>
              {row.paymentReported
                ? "Pago reportado correctamente. Recepción validará tu abono pronto."
                : "¿Deseas cambiar tu medio de pago o reportar tu abono Yape/Plin?"}
            </span>
            <Link
              href={`/reservar?step=4&code=${encodeURIComponent(row.code)}`}
              className="font-semibold text-brand-action underline"
            >
              {row.paymentReported
                ? "Actualizar referencia"
                : "Cambiar o reportar pago"}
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

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-brand-action hover:underline"
          >
            Volver al inicio
          </Link>
        </div>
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
