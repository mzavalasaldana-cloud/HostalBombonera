import { Suspense } from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/public/public-shell";
import {
  BookingWizard,
  type HoldSummary,
  type WizardRoomType,
} from "@/components/public/booking-wizard";
import { getAvailabilityByRoomType } from "@/lib/availability";
import { addDaysISO, parseLimaDateInput, todayLimaISO } from "@/lib/dates";
import {
  findAlternativeAvailableDates,
  getHoldSummaryByCode,
  type DateSuggestion,
} from "@/lib/public-booking";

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

  // Si estamos en paso 4 con código, cargar la reserva real desde BD
  let holdSummary: HoldSummary | null = null;
  if (params.step === "4" && params.code) {
    holdSummary = await getHoldSummaryByCode(params.code);
  }

  let wizardTypes: WizardRoomType[] = [];
  let suggestions: DateSuggestion[] = [];

  if (!holdSummary) {
    const availability = await getAvailabilityByRoomType({
      checkIn,
      checkOut,
      guestsCount,
    });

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
          ? "/fotos/doble-1.jpg"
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

  const initialStep: 1 | 2 | 3 | 4 = holdSummary
    ? 4
    : params.step === "2" || params.checkIn
      ? 2
      : 1;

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
    />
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
      <div className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#6B1E2E] sm:text-3xl">
            Reserva en línea
          </h1>
          <p className="mt-1 text-sm text-[#4B363A]">
            Disponibilidad real en el Hostal La Bombonera — Chepén.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="rounded-2xl border border-[#E6D9C7] bg-white p-8 text-sm text-[#5A4448]">
              Consultando disponibilidad en tiempo real...
            </div>
          }
        >
          <ReservarContent searchParams={searchParams} />
        </Suspense>
      </div>
    </PublicShell>
  );
}
