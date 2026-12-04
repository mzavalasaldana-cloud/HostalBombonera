import { Suspense } from "react";
import Link from "next/link";
import { asc, desc, isNull } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { benefits, guests } from "@/db/schema";
import { addDaysISO, parseLimaDateInput, todayLimaISO } from "@/lib/dates";
import { getRoomsForPanel, getRoomTypesForPanel } from "@/lib/reservations";
import { NewReservationForm } from "@/components/panel/new-reservation-form";

async function NuevaReservaContent({
  searchParams,
}: {
  searchParams: Promise<{ roomId?: string; checkIn?: string; guestId?: string }>;
}) {
  const params = await searchParams;
  const today = todayLimaISO();
  const parsedCheckIn = params.checkIn
    ? parseLimaDateInput(params.checkIn)
    : null;
  const defaultCheckIn = parsedCheckIn ?? today;
  const defaultCheckOut = addDaysISO(defaultCheckIn, 1);

  const [roomTypes, rooms, guestRows, unusedBenefits] = await Promise.all([
    getRoomTypesForPanel(),
    getRoomsForPanel(),
    db
      .select({
        id: guests.id,
        firstName: guests.firstName,
        lastName: guests.lastName,
        phone: guests.phone,
        email: guests.email,
        docType: guests.docType,
        docNumber: guests.docNumber,
        segment: guests.segment,
        isFrequent: guests.isFrequent,
        staysCount: guests.staysCount,
      })
      .from(guests)
      .orderBy(desc(guests.isFrequent), asc(guests.lastName), asc(guests.firstName)),
    db
      .select({
        id: benefits.id,
        guestId: benefits.guestId,
        type: benefits.type,
      })
      .from(benefits)
      .where(isNull(benefits.usedAt)),
  ]);

  const benefitByGuest = new Map<string, string>();
  for (const b of unusedBenefits) {
    if (!benefitByGuest.has(b.guestId)) {
      benefitByGuest.set(b.guestId, b.id);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/panel/reservas"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-brand-action hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver a reservas
          </Link>
          <h1 className="text-2xl font-bold text-brand-deep">
            Nueva reserva presencial / teléfono
          </h1>
          <p className="text-sm text-text-secondary">
            Usa el motor de disponibilidad en tiempo real con protección
            anti-sobreventa y aplicación de beneficios.
          </p>
        </div>
      </div>

      <NewReservationForm
        roomTypes={roomTypes.map((rt) => ({
          id: rt.id,
          code: rt.code,
          name: rt.name,
          capacity: rt.capacity,
          basePrice: rt.basePrice,
        }))}
        rooms={rooms.map((rm) => ({
          id: rm.id,
          number: rm.number,
          floor: rm.floor,
          status: rm.status,
          roomTypeId: rm.roomTypeId,
          typeCode: rm.typeCode,
        }))}
        guests={guestRows.map((g) => ({
          ...g,
          availableBenefitId: benefitByGuest.get(g.id) ?? null,
        }))}
        defaultCheckIn={defaultCheckIn}
        defaultCheckOut={defaultCheckOut}
        defaultRoomId={params.roomId}
        defaultGuestId={params.guestId}
      />
    </div>
  );
}

export default function NuevaReservaPage({
  searchParams,
}: {
  searchParams: Promise<{ roomId?: string; checkIn?: string; guestId?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando formulario de reserva...
        </div>
      }
    >
      <NuevaReservaContent searchParams={searchParams} />
    </Suspense>
  );
}
