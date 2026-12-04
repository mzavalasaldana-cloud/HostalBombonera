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
        <div className="h-72 rounded-xl border border-border-subtle bg-white p-5 text-xs text-text-secondary">
          Cargando gráfico de ocupación diaria...
        </div>
        <div className="h-72 rounded-xl border border-border-subtle bg-white p-5 text-xs text-text-secondary">
          Cargando gráfico por canal...
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* 1. Ocupación diaria (Línea) */}
      <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-brand-deep">
          Ocupación diaria (%)
        </h2>
        <p className="mb-3 text-xs text-text-secondary">
          Porcentaje de habitaciones activas ocupadas o confirmadas cada día.
        </p>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dailyOccupancy}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D6E6F2" />
              <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: "#5B6B7B" }} />
              <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "#5B6B7B" }} />
              <Tooltip
                formatter={(value) => [`${String(value ?? 0)} %`, "Ocupación"]}
              />
              <Line
                type="monotone"
                dataKey="occupancyPct"
                name="Ocupación %"
                stroke="#1E6FA8"
                strokeWidth={2.5}
                dot={{ r: 2.5, fill: "#0F3D5E" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 2. Reservas e ingresos por canal (Barras) */}
      <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-brand-deep">
          Reservas e ingresos por canal
        </h2>
        <p className="mb-3 text-xs text-text-secondary">
          Cantidad de reservas válidas e ingresos acumulados (S/) por origen.
        </p>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byChannel}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D6E6F2" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#5B6B7B" }} />
              <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "#5B6B7B" }} />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: 11, fill: "#5B6B7B" }}
              />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                yAxisId="left"
                dataKey="count"
                name="Reservas"
                fill="#1E6FA8"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                yAxisId="right"
                dataKey="revenue"
                name="Ingresos (S/)"
                fill="#5AB0E6"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 3. Embudo Conversaciones -> Reservas -> Estancias */}
      <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs lg:col-span-2">
        <h2 className="text-base font-bold text-brand-deep">
          Embudo comercial: Conversaciones → Reservas → Estancias
        </h2>
        <p className="mb-3 text-xs text-text-secondary">
          Relación entre conversaciones de WhatsApp, reservas válidas totales y
          estancias concretadas en el periodo.
        </p>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={funnel} layout="vertical" margin={{ left: 30 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D6E6F2" />
              <XAxis type="number" tick={{ fontSize: 11, fill: "#5B6B7B" }} />
              <YAxis
                dataKey="stage"
                type="category"
                width={150}
                tick={{ fontSize: 12, fill: "#1F2A37" }}
              />
              <Tooltip />
              <Bar
                dataKey="count"
                name="Cantidad"
                fill="#0F3D5E"
                radius={[0, 6, 6, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
