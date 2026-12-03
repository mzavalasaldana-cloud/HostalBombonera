"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChannelMetricRow, DailyOccupancyPoint } from "@/lib/kpi";

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function KpiCharts({
  dailyOccupancy,
  byChannel,
  funnel,
}: {
  dailyOccupancy: DailyOccupancyPoint[];
  byChannel: ChannelMetricRow[];
  funnel: Array<{ stage: string; count: number }>;
}) {
  const isClient = useIsClient();

  if (!isClient) {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-72 rounded-xl border border-[#E6D9C7] bg-white p-5 text-xs text-[#5A4448]">
          Cargando gráfico de ocupación diaria...
        </div>
        <div className="h-72 rounded-xl border border-[#E6D9C7] bg-white p-5 text-xs text-[#5A4448]">
          Cargando gráfico por canal...
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* 1. Ocupación diaria (Línea) */}
      <section className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-[#6B1E2E]">
          Ocupación diaria (%)
        </h2>
        <p className="mb-3 text-xs text-[#5A4448]">
          Porcentaje de habitaciones activas ocupadas o confirmadas cada día.
        </p>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dailyOccupancy}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6D9C7" />
              <XAxis dataKey="dateLabel" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
              <Tooltip
                formatter={(value) => [`${String(value ?? 0)} %`, "Ocupación"]}
              />
              <Line
                type="monotone"
                dataKey="occupancyPct"
                name="Ocupación %"
                stroke="#6B1E2E"
                strokeWidth={2.5}
                dot={{ r: 2.5, fill: "#C9A227" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 2. Reservas e ingresos por canal (Barras) */}
      <section className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-[#6B1E2E]">
          Reservas e ingresos por canal
        </h2>
        <p className="mb-3 text-xs text-[#5A4448]">
          Cantidad de reservas válidas e ingresos acumulados (S/) por origen.
        </p>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byChannel}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6D9C7" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: 11 }}
              />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                yAxisId="left"
                dataKey="count"
                name="Reservas"
                fill="#6B1E2E"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                yAxisId="right"
                dataKey="revenue"
                name="Ingresos (S/)"
                fill="#C9A227"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 3. Embudo Conversaciones -> Reservas -> Estancias */}
      <section className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs lg:col-span-2">
        <h2 className="text-base font-bold text-[#6B1E2E]">
          Embudo comercial: Conversaciones → Reservas → Estancias
        </h2>
        <p className="mb-3 text-xs text-[#5A4448]">
          Relación entre conversaciones de WhatsApp, reservas válidas totales y
          estancias concretadas en el periodo.
        </p>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={funnel} layout="vertical" margin={{ left: 30 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6D9C7" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis
                dataKey="stage"
                type="category"
                width={150}
                tick={{ fontSize: 12 }}
              />
              <Tooltip />
              <Bar
                dataKey="count"
                name="Cantidad"
                fill="#1A7F4B"
                radius={[0, 6, 6, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
