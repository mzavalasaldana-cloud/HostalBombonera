import { Suspense } from "react";
import { connection } from "next/server";
import { getRoomBoardData } from "@/lib/room-board";
import { RoomBoard } from "@/components/panel/room-board";

async function HabitacionesContent() {
  await connection();
  const { today, items } = await getRoomBoardData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep">
          Tablero de habitaciones
        </h1>
        <p className="text-sm text-text-secondary">
          12 habitaciones agrupadas por piso · Actualización automática cada 60 s
        </p>
      </div>

      <RoomBoard initialItems={items} today={today} />
    </div>
  );
}

export default function HabitacionesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando tablero de habitaciones...
        </div>
      }
    >
      <HabitacionesContent />
    </Suspense>
  );
}
