import { Suspense } from "react";
import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import {
  consents,
  guests,
  reservations,
  rooms,
  waConversations,
  waMessages,
} from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { hasActivePromoConsent, normalizePhoneE164 } from "@/lib/guests";
import { WhatsAppSimulator } from "@/components/panel/whatsapp-simulator";

const DEFAULT_SIM_PHONE = "+51999111222";

async function SimuladorContent({
  searchParams,
}: {
  searchParams: Promise<{ phone?: string }>;
}) {
  await requireSession();
  const params = await searchParams;
  const phone = normalizePhoneE164(params.phone) ?? DEFAULT_SIM_PHONE;

  const [conv] = await db
    .select()
    .from(waConversations)
    .where(eq(waConversations.phone, phone))
    .limit(1);

  const [guest] = await db
    .select()
    .from(guests)
    .where(eq(guests.phone, phone))
    .limit(1);

  const messages = conv
    ? await db
        .select({
          id: waMessages.id,
          direction: waMessages.direction,
          sender: waMessages.sender,
          body: waMessages.body,
        })
        .from(waMessages)
        .where(eq(waMessages.conversationId, conv.id))
        .orderBy(asc(waMessages.createdAt))
    : [];

  let hasPromo: boolean | null = null;
  let guestReservations: Array<{
    id: string;
    code: string;
    checkIn: string;
    checkOut: string;
    total: string;
    status: typeof reservations.$inferSelect.status;
    roomNumber: string;
  }> = [];

  if (guest) {
    const [guestConsents, resRows] = await Promise.all([
      db.select().from(consents).where(eq(consents.guestId, guest.id)),
      db
        .select({
          id: reservations.id,
          code: reservations.code,
          checkIn: reservations.checkIn,
          checkOut: reservations.checkOut,
          total: reservations.total,
          status: reservations.status,
          roomNumber: rooms.number,
        })
        .from(reservations)
        .innerJoin(rooms, eq(reservations.roomId, rooms.id))
        .where(eq(reservations.guestId, guest.id))
        .orderBy(desc(reservations.createdAt))
        .limit(5),
    ]);
    hasPromo = hasActivePromoConsent(guestConsents);
    guestReservations = resRows;
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/panel/whatsapp"
          className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-brand-action hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Volver a bandeja WhatsApp
        </Link>
        <h1 className="text-2xl font-bold text-brand-deep">
          Probar el bot de WhatsApp
        </h1>
        <p className="text-sm text-text-secondary">
          Prueba reservas completas, derivación automática por 2 errores y
          comando BAJA directamente contra la base de datos real.
        </p>
      </div>

      <WhatsAppSimulator
        phone={phone}
        initialMessages={messages}
        initialState={conv?.state ?? "MENU"}
        initialHandoff={conv?.handoff ?? false}
        initialUnknownCount={conv?.unknownCount ?? 0}
        hasActivePromoConsent={hasPromo}
        reservations={guestReservations}
      />
    </div>
  );
}

export default function SimuladorPage({
  searchParams,
}: {
  searchParams: Promise<{ phone?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando prueba del bot...
        </div>
      }
    >
      <SimuladorContent searchParams={searchParams} />
    </Suspense>
  );
}
