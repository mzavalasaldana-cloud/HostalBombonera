import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PublicShell } from "@/components/public/public-shell";
import {
  BookingWizard,
  type HoldSummary,
  type WizardRoomType,
} from "@/components/public/booking-wizard";
import { VerifyBookingPhoneCard } from "@/components/public/verify-phone-card";
import {
  getAvailabilityByRoomType,
  getDailyAvailabilityCalendar,
  type DailyCalendarSlot,
} from "@/lib/availability";
import { resolveBookingStep } from "@/lib/booking-steps";
import { hasVerifiedBookingAccess } from "@/lib/booking-access";
import { getPaymentSettings } from "@/lib/billing";
import { addDaysISO, parseLimaDateInput, todayLimaISO } from "@/lib/dates";
import {
  findAlternativeAvailableDates,
  getHoldSummaryByCode,
  type DateSuggestion,
} from "@/lib/public-booking";
import { getPublicHostelData } from "@/lib/public-data";
import { getReservationExtras, type PublicProductItem } from "@/lib/store";

export const metadata: Metadata = {
  title: "Reservar habitación | Hostal La Bombonera",
  description:
    "Consulta disponibilidad real en Chepén y reserva tu habitación en 4 pasos con Yape, Plin o pago en recepción.",
};

async function ReservarContent({
  searchParams,
}: {
  searchParams: Promise<{
    checkIn?: string;
    checkOut?: string;
    guests?: string;
    type?: string;
    step?: string;
    code?: string;
  }>;
}) {
  await connection();
  const params = await searchParams;
  const today = todayLimaISO();

  const parsedIn = params.checkIn ? parseLimaDateInput(params.checkIn) : null;
  const parsedOut = params.checkOut
    ? parseLimaDateInput(params.checkOut)
    : null;

  const checkIn = parsedIn ?? today;
  const checkOut =
    parsedOut && parsedOut > checkIn ? parsedOut : addDaysISO(checkIn, 1);
  const guestsCount = Math.min(
    4,
    Math.max(1, Number.parseInt(params.guests ?? "2", 10) || 2)
  );

  const [hostelData, paymentSettings] = await Promise.all([
    getPublicHostelData(),
    getPaymentSettings(),
  ]);

  // Si estamos en paso 3 (o enlace antiguo paso 4) con código, exigir sesión verificada antes de mostrar datos o pago
  let holdSummary: HoldSummary | null = null;
  if ((params.step === "3" || params.step === "4") && params.code) {
    const rawHold = await getHoldSummaryByCode(params.code);
    if (rawHold) {
      const verified = await hasVerifiedBookingAccess(rawHold.code);
      if (!verified) {
        return <VerifyBookingPhoneCard code={rawHold.code} redirectTo="step3" />;
      }
      holdSummary = rawHold;
    }
  }

  let wizardTypes: WizardRoomType[] = [];
  let suggestions: DateSuggestion[] = [];
  let calendarSlots: DailyCalendarSlot[] = [];
  let extras: PublicProductItem[] = [];

  if (!holdSummary) {
    const [availability, cal, extraList] = await Promise.all([
      getAvailabilityByRoomType({
        checkIn,
        checkOut,
        guestsCount,
      }),
      getDailyAvailabilityCalendar({
        days: 14,
        guestsCount,
        startDate: today,
      }),
      getReservationExtras(),
    ]);

    calendarSlots = cal;
    extras = extraList;

    wizardTypes = availability.map((item) => ({
      roomTypeId: item.roomTypeId,
      code: item.code,
      name: item.name,
      capacity: item.capacity,
      basePrice: item.basePrice,
      nights: item.nights,
      total: item.total,
      availableCount: item.availableCount,
      photo:
        item.code === "DOB"
          ? "/fotos/doble-3.jpg"
          : "/fotos/matrimonial-1.jpg",
    }));

    const anyAvailable = wizardTypes.some((t) => t.availableCount > 0);
    if (!anyAvailable) {
      suggestions = await findAlternativeAvailableDates({
        checkIn,
        checkOut,
        guestsCount,
      });
    }
  }

  const initialStep = resolveBookingStep(undefined, Boolean(holdSummary));

  return (
    <BookingWizard
      initialStep={initialStep}
      checkIn={checkIn}
      checkOut={checkOut}
      guestsCount={guestsCount}
      preselectedTypeCode={params.type}
      roomTypes={wizardTypes}
      suggestions={suggestions}
      holdSummary={holdSummary}
      phoneDisplay={hostelData.info.phoneDisplay}
      whatsappNumber={hostelData.info.whatsappNumber}
      calendarSlots={calendarSlots}
      extras={extras}
      checkInTime={hostelData.info.checkInTime}
      checkOutTime={hostelData.info.checkOutTime}
      cancellationPolicy={paymentSettings.cancellationPolicy}
      unpaidCutoffTime={paymentSettings.unpaidCutoffTime}
      depositRule={hostelData.info.depositRule}
    />
  );
}

async function ReservarHeader() {
  const t = await getTranslations("booking");
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-brand-deep sm:text-3xl">
        {t("title")}
      </h1>
      <p className="mt-1 text-sm text-text-primary">{t("subtitle")}</p>
    </div>
  );
}

export default function ReservarPage({
  searchParams,
}: {
  searchParams: Promise<{
    checkIn?: string;
    checkOut?: string;
    guests?: string;
    type?: string;
    step?: string;
    code?: string;
  }>;
}) {
  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-4 pt-8 pb-20 sm:pt-10">
        <Suspense
          fallback={
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-brand-deep sm:text-3xl">
                Hostal La Bombonera
              </h1>
            </div>
          }
        >
          <ReservarHeader />
        </Suspense>

        <div className="min-h-[640px]">
          <Suspense
            fallback={
              <div className="flex min-h-[640px] items-center justify-center rounded-2xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
                ...
              </div>
            }
          >
            <ReservarContent searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </PublicShell>
  );
}
