import { Suspense } from "react";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { rooms, roomTypes } from "@/db/schema";
import { getPublicSiteUrl } from "@/lib/public-constants";
import { RoomsQrSheet } from "@/components/panel/rooms-qr-sheet";

async function RoomsQrContent() {
  await requireRole(["propietario", "recepcion"]);

  let list: Array<{ number: string; floor: number; typeName: string }> = [];
  if (process.env.DATABASE_URL) {
    try {
      const rows = await db
        .select({
          number: rooms.number,
          floor: rooms.floor,
          typeName: roomTypes.name,
        })
        .from(rooms)
        .innerJoin(roomTypes, eq(rooms.roomTypeId, roomTypes.id))
        .orderBy(asc(rooms.number));
      list = rows;
    } catch {
      list = [];
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <Link
            href="/panel/habitaciones"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-action hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a habitaciones
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-brand-deep">
            QRs por Habitación (Bar y Tienda)
          </h1>
          <p className="text-sm text-text-secondary">
            Cada QR precarga automáticamente el número de habitación en “Pedir a
            mi habitación”.
          </p>
        </div>
      </div>

      <RoomsQrSheet rooms={list} baseUrl={getPublicSiteUrl()} />
    </div>
  );
}

export default function PanelHabitacionesQrPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Generando QRs de habitaciones...
        </div>
      }
    >
      <RoomsQrContent />
    </Suspense>
  );
}
