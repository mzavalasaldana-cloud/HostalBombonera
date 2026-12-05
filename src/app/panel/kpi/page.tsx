import { Suspense } from "react";
import Link from "next/link";
import { Download, HelpCircle, Settings } from "lucide-react";
import { requireRole } from "@/lib/auth";
import {
  addDaysISO,
  formatDateLima,
  parseLimaDateInput,
  todayLimaISO,
} from "@/lib/dates";
import {
  evaluateTrafficLight,
  getDefaultMonthRange,
  getKpiDashboardData,
  type TrafficLightColor,
} from "@/lib/kpi";
import {
  getAcquisitionAndCesReport,
  type AttributionModel,
} from "@/lib/attribution";
import { formatMoney, formatPercentPe } from "@/lib/money";
import { KpiCharts } from "@/components/panel/kpi-charts";

const SEMAPHORE_STYLES: Record<
  TrafficLightColor,
  { border: string; badge: string; dot: string; label: string }
> = {
  green: {
    border: "border-emerald-300",
    badge: "bg-emerald-100 text-emerald-900",
    dot: "bg-emerald-600",
    label: "Meta cumplida",
  },
  amber: {
    border: "border-amber-300",
    badge: "bg-amber-100 text-amber-900",
    dot: "bg-amber-500",
    label: "Cerca de meta",
  },
  red: {
    border: "border-red-300",
    badge: "bg-red-100 text-red-900",
    dot: "bg-red-600",
    label: "Bajo meta",
  },
};

function formatDelta(
  current: number,
  previous: number,
  unit: "%" | "S/" | ""
): string {
  const diff = Math.round((current - previous) * 10) / 10;
  const sign = diff > 0 ? "+" : diff < 0 ? "−" : "";
  const abs = Math.abs(diff);
  if (unit === "S/") {
    return `${sign}${formatMoney(abs)} vs periodo ant.`;
  }
  if (unit === "%") {
    return `${sign}${abs.toFixed(1)} pp vs periodo ant.`;
  }
  return `${sign}${abs} vs periodo ant.`;
}

function KpiCard({
  title,
  valueText,
  formula,
  deltaText,
  goalText,
  light,
}: {
  title: string;
  valueText: string;
  formula: string;
  deltaText?: string;
  goalText?: string;
  light?: TrafficLightColor;
}) {
  const style = light ? SEMAPHORE_STYLES[light] : null;

  return (
    <article
      className={`rounded-xl border bg-white p-4 shadow-xs ${
        style ? style.border : "border-border-subtle"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-wide text-text-secondary">
          {title}
        </h2>
        <span
          title={formula}
          aria-label={`Fórmula: ${formula}`}
          className="group relative cursor-help text-brand-action/70 hover:text-brand-action"
        >
          <HelpCircle className="h-4 w-4" />
          <span className="pointer-events-none absolute right-0 top-5 z-20 hidden w-56 rounded-lg bg-brand-deep p-2.5 text-[11px] font-normal normal-case leading-snug text-white shadow-lg group-hover:block">
            {formula}
          </span>
        </span>
      </div>

      <p className="mt-2 text-2xl font-bold text-brand-action">{valueText}</p>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
        {deltaText ? (
          <span className="font-medium text-text-secondary">{deltaText}</span>
        ) : (
          <span className="text-text-secondary">Indicador acumulado</span>
        )}

        {style && goalText ? (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-semibold ${style.badge}`}
          >
            <span className={`h-2 w-2 rounded-full ${style.dot}`} />
            {goalText}
          </span>
        ) : null}
      </div>
    </article>
  );
}

async function KpiDashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; attr?: string }>;
}) {
  await requireRole(["propietario"]);

  const params = await searchParams;
  const defaults = getDefaultMonthRange();
  const today = todayLimaISO();

  const from =
    (params.from ? parseLimaDateInput(params.from) : null) ?? defaults.from;
  const parsedTo = params.to ? parseLimaDateInput(params.to) : null;
  const to = parsedTo && parsedTo >= from ? parsedTo : defaults.to >= from ? defaults.to : from;
  const attrModel: AttributionModel = params.attr === "first" ? "first" : "last";

  const [data, acquisition] = await Promise.all([
    getKpiDashboardData({ from, to }),
    getAcquisitionAndCesReport(from, to, attrModel),
  ]);
  const { current, previous, goals, crm } = data;

  const last30From = addDaysISO(today, -29);
  const last90From = addDaysISO(today, -89);

  return (
    <div className="space-y-6">
      {/* Cabecera + Filtros + CSV */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-deep">
            Dashboard de KPI (Propietario)
          </h1>
          <p className="text-sm text-text-secondary">
            Periodo: <strong>{formatDateLima(current.from)}</strong> al{" "}
            <strong>{formatDateLima(current.to)}</strong> ({current.days} días) ·
            Comparado contra {formatDateLima(previous.from)} al{" "}
            {formatDateLima(previous.to)}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/panel/ajustes"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-border-subtle bg-white px-3.5 py-2 text-xs font-semibold text-brand-action hover:bg-surface"
          >
            <Settings className="h-4 w-4" />
            Editar metas
          </Link>
          <a
            href={`/api/kpi/reservas/csv?from=${current.from}&to=${current.to}`}
            download
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white hover:bg-brand-action-hover"
          >
            <Download className="h-4 w-4" />
            Exportar CSV (con UTM)
          </a>
        </div>
      </div>

      {/* Filtro de fechas y accesos rápidos */}
      <form
        method="GET"
        action="/panel/kpi"
        className="flex flex-wrap items-end gap-3 rounded-xl border border-border-subtle bg-white p-4 shadow-xs"
      >
        <div>
          <label
            htmlFor="kpi-from"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Desde
          </label>
          <input
            id="kpi-from"
            name="from"
            type="date"
            defaultValue={from}
            className="min-h-[40px] rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="kpi-to"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Hasta
          </label>
          <input
            id="kpi-to"
            name="to"
            type="date"
            defaultValue={to}
            className="min-h-[40px] rounded-lg border border-border-subtle px-3 text-sm"
          />
        </div>

        <button
          type="submit"
          className="min-h-[40px] rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white hover:bg-brand-action-hover"
        >
          Actualizar periodo
        </button>

        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Link
            href={`/panel/kpi?from=${defaults.from}&to=${defaults.to}`}
            className="rounded-lg border border-border-subtle px-3 py-2 text-xs font-medium text-brand-action hover:bg-surface"
          >
            Mes actual
          </Link>
          <Link
            href={`/panel/kpi?from=${last30From}&to=${today}`}
            className="rounded-lg border border-border-subtle px-3 py-2 text-xs font-medium text-brand-action hover:bg-surface"
          >
            Últimos 30 días
          </Link>
          <Link
            href={`/panel/kpi?from=${last90From}&to=${today}`}
            className="rounded-lg border border-border-subtle px-3 py-2 text-xs font-medium text-brand-action hover:bg-surface"
          >
            Últimos 90 días
          </Link>
        </div>
      </form>

      {/* Tarjetas de KPI con semáforo */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Ocupación %"
          valueText={formatPercentPe(current.occupancyPct)}
          formula={`Noches vendidas (${current.nightsSold}) ÷ noches disponibles (${current.nightsAvailable}) × 100`}
          deltaText={formatDelta(current.occupancyPct, previous.occupancyPct, "%")}
          goalText={`Meta ${goals.occupancyPct}%`}
          light={evaluateTrafficLight(current.occupancyPct, goals.occupancyPct)}
        />

        <KpiCard
          title="ADR (Tarifa promedio)"
          valueText={formatMoney(current.adr)}
          formula={`Ingreso de estancias (${formatMoney(current.stayRevenue)}) ÷ noches vendidas (${current.nightsSold})`}
          deltaText={formatDelta(current.adr, previous.adr, "S/")}
        />

        <KpiCard
          title="RevPAR"
          valueText={formatMoney(current.revPar)}
          formula={`Ingreso de estancias (${formatMoney(current.stayRevenue)}) ÷ noches disponibles (${current.nightsAvailable})`}
          deltaText={formatDelta(current.revPar, previous.revPar, "S/")}
        />

        <KpiCard
          title="Reservas válidas"
          valueText={String(current.validReservationsCount)}
          formula="Total de reservas no anuladas con fecha de ingreso dentro del rango seleccionado."
          deltaText={formatDelta(
            current.validReservationsCount,
            previous.validReservationsCount,
            ""
          )}
        />

        <KpiCard
          title="% Reservas digitales"
          valueText={formatPercentPe(current.digitalReservationsPct)}
          formula={`Reservas por Web, WhatsApp y redes (${current.digitalReservationsCount}) ÷ reservas válidas (${current.validReservationsCount}) × 100`}
          deltaText={formatDelta(
            current.digitalReservationsPct,
            previous.digitalReservationsPct,
            "%"
          )}
          goalText={`Meta ${goals.digitalReservationsPct}%`}
          light={evaluateTrafficLight(
            current.digitalReservationsPct,
            goals.digitalReservationsPct
          )}
        />

        <KpiCard
          title="Conversaciones WhatsApp"
          valueText={String(current.waConversationsCount)}
          formula="Conversaciones de WhatsApp con actividad registrada durante el periodo."
          deltaText={formatDelta(
            current.waConversationsCount,
            previous.waConversationsCount,
            ""
          )}
        />

        <KpiCard
          title="Conversión WA → Reserva"
          valueText={formatPercentPe(current.waConversionPct)}
          formula={`Reservas con canal WhatsApp (${current.waBookingCount}) ÷ conversaciones WhatsApp (${current.waConversationsCount}) × 100`}
          deltaText={formatDelta(
            current.waConversionPct,
            previous.waConversionPct,
            "%"
          )}
          goalText={`Meta ${goals.waConversionPct}%`}
          light={evaluateTrafficLight(
            current.waConversionPct,
            goals.waConversionPct
          )}
        />

        <KpiCard
          title="% Resueltas por el bot"
          valueText={formatPercentPe(current.waBotResolvedPct)}
          formula={`Conversaciones resueltas sin derivar (${current.waBotResolvedCount}) ÷ conversaciones totales (${current.waConversationsCount}) × 100`}
          deltaText={formatDelta(
            current.waBotResolvedPct,
            previous.waBotResolvedPct,
            "%"
          )}
          goalText={`Meta ${goals.botResolvedPct}%`}
          light={evaluateTrafficLight(
            current.waBotResolvedPct,
            goals.botResolvedPct
          )}
        />

        <KpiCard
          title="Cancelaciones y No Show"
          valueText={formatPercentPe(current.cancelAndNoShowPct)}
          formula={`Canceladas + No Show (${current.cancelAndNoShowCount}) ÷ total reservas registradas (${current.totalReservationsCount}) × 100. Menor es mejor.`}
          deltaText={formatDelta(
            current.cancelAndNoShowPct,
            previous.cancelAndNoShowPct,
            "%"
          )}
          goalText={`Máx. ${goals.cancelNoShowMaxPct}%`}
          light={evaluateTrafficLight(
            current.cancelAndNoShowPct,
            goals.cancelNoShowMaxPct,
            "lower_better"
          )}
        />

        <KpiCard
          title="Tasa de recompra"
          valueText={formatPercentPe(crm.repeatRatePct)}
          formula={`Huéspedes con 2+ estancias (${crm.repeatGuestsCount}) ÷ huéspedes con al menos 1 estancia (${crm.guestsWithStays}) × 100`}
          goalText={`Meta ${goals.repeatRatePct}%`}
          light={evaluateTrafficLight(crm.repeatRatePct, goals.repeatRatePct)}
        />

        <KpiCard
          title="Contactos con opt-in"
          valueText={String(crm.optInContactsCount)}
          formula="Huéspedes únicos con consentimiento de promociones vigente y no revocado."
          goalText={`Meta ${goals.optInContacts}`}
          light={evaluateTrafficLight(
            crm.optInContactsCount,
            goals.optInContacts
          )}
        />

        <KpiCard
          title="Huéspedes frecuentes"
          valueText={String(crm.frequentGuestsCount)}
          formula="Cantidad total de huéspedes con categoría frecuente (5 o más estancias finalizadas)."
        />
      </div>

      {/* Gráficos Recharts */}
      <KpiCharts
        dailyOccupancy={data.dailyOccupancy}
        byChannel={data.byChannel}
        funnel={data.funnel}
      />

      {/* KPIs de Bar y Tienda (A.6) */}
      <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-brand-deep">
          Bar y Tienda (mostrador y habitación)
        </h2>
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-xl bg-surface p-4">
            <p className="text-xs font-semibold text-text-secondary">Ingresos totales</p>
            <p className="mt-1 text-xl font-bold text-brand-action">
              {formatMoney(data.store.revenue)}
            </p>
          </div>
          <div className="rounded-xl bg-surface p-4">
            <p className="text-xs font-semibold text-text-secondary">Pedidos</p>
            <p className="mt-1 text-xl font-bold text-brand-deep">
              {data.store.ordersCount}
            </p>
          </div>
          <div className="rounded-xl bg-surface p-4">
            <p className="text-xs font-semibold text-text-secondary">Ticket promedio</p>
            <p className="mt-1 text-xl font-bold text-brand-action">
              {formatMoney(data.store.avgTicket)}
            </p>
          </div>
          <div className="rounded-xl bg-surface p-4">
            <p className="text-xs font-semibold text-text-secondary">
              Ingreso por hab. ocupada
            </p>
            <p className="mt-1 text-xl font-bold text-brand-action">
              {formatMoney(data.store.revPerOccupiedRoom)}
            </p>
          </div>
        </div>

        {data.store.topProducts.length > 0 ? (
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-text-secondary">
              Top 5 productos más vendidos
            </h3>
            <ul className="mt-2 divide-y divide-border-subtle text-xs">
              {data.store.topProducts.map((p) => (
                <li key={p.productName} className="flex justify-between py-2">
                  <span className="font-semibold text-text-primary">
                    {p.productName} ({p.quantity} und.)
                  </span>
                  <span className="font-bold text-brand-action">
                    {formatMoney(p.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-xs text-text-secondary">
            Aún no hay ventas de Bar y tienda en el periodo seleccionado.
          </p>
        )}
      </section>

      {/* Embudo propio de reserva web (D.1) */}
      <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-brand-deep">
          Embudo propio de reserva web (conversión y caída por paso)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle uppercase text-text-secondary">
                <th className="py-2 pr-4">Paso</th>
                <th className="py-2 pr-4">Sesiones</th>
                <th className="py-2 pr-4">Conversión del paso</th>
                <th className="py-2">Caída</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {data.webFunnel.steps.map((s) => (
                <tr key={s.step}>
                  <td className="py-2 pr-4 font-semibold text-brand-deep">
                    {s.label}
                  </td>
                  <td className="py-2 pr-4">{s.count}</td>
                  <td className="py-2 pr-4 font-semibold text-brand-action">
                    {formatPercentPe(s.conversionPct)}
                  </td>
                  <td className="py-2 text-text-secondary">
                    {formatPercentPe(s.dropOffPct)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {data.webFunnel.byChannel.length > 0 ? (
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-text-secondary">
              Por canal / campaña UTM
            </h3>
            <ul className="mt-2 divide-y divide-border-subtle text-xs">
              {data.webFunnel.byChannel.map((c) => (
                <li key={c.channel} className="flex justify-between py-1.5">
                  <span className="font-medium text-text-primary">{c.channel}</span>
                  <span>
                    {c.searches} búsquedas → {c.confirmed} confirmadas (
                    <strong>{formatPercentPe(c.conversionPct)}</strong>)
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {/* Adquisición (Atribución primer vs último contacto) y CES */}
      <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-brand-deep">
              Adquisición (Fuente / Medio / Campaña)
            </h2>
            <p className="text-xs text-text-secondary">
              Facilidad de reserva promedio (CES):{" "}
              <strong>
                {acquisition.cesAverage !== null
                  ? `${acquisition.cesAverage.toFixed(1)} / 5 (${acquisition.cesCount} resp.)`
                  : "Sin respuestas aún"}
              </strong>
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-border-subtle bg-surface p-0.5 text-xs font-semibold">
            <Link
              href={`/panel/kpi?from=${from}&to=${to}&attr=last`}
              className={`rounded-md px-3 py-1.5 ${
                attrModel === "last"
                  ? "bg-brand-action text-white"
                  : "text-text-secondary hover:text-brand-deep"
              }`}
            >
              Último contacto
            </Link>
            <Link
              href={`/panel/kpi?from=${from}&to=${to}&attr=first`}
              className={`rounded-md px-3 py-1.5 ${
                attrModel === "first"
                  ? "bg-brand-action text-white"
                  : "text-text-secondary hover:text-brand-deep"
              }`}
            >
              Primer contacto (30d)
            </Link>
          </div>
        </div>

        {acquisition.rows.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">
            Sin eventos UTM en este periodo.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle uppercase text-text-secondary">
                  <th className="py-2 pr-3">Fuente</th>
                  <th className="py-2 pr-3">Medio</th>
                  <th className="py-2 pr-3">Campaña</th>
                  <th className="py-2 pr-3">Búsquedas</th>
                  <th className="py-2 pr-3">Reservas</th>
                  <th className="py-2 text-right">Ingresos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {acquisition.rows.map((r) => (
                  <tr key={r.key}>
                    <td className="py-2 pr-3 font-semibold">{r.source}</td>
                    <td className="py-2 pr-3">{r.medium}</td>
                    <td className="py-2 pr-3 font-mono">{r.campaign}</td>
                    <td className="py-2 pr-3">{r.searches}</td>
                    <td className="py-2 pr-3 font-semibold">{r.bookings}</td>
                    <td className="py-2 text-right font-semibold text-brand-action">
                      {formatMoney(r.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Tabla de desglose por canal */}
      <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-brand-deep">
          Detalle por canal de origen
        </h2>
        {data.byChannel.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">
            Sin reservas registradas en el rango seleccionado.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-xs uppercase text-text-secondary">
                  <th className="py-2 pr-4">Canal</th>
                  <th className="py-2 pr-4">Categoría</th>
                  <th className="py-2 pr-4">Reservas</th>
                  <th className="py-2 text-right">Ingresos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {data.byChannel.map((row) => (
                  <tr key={row.channel}>
                    <td className="py-2.5 pr-4 font-semibold text-text-primary">
                      {row.label}
                    </td>
                    <td className="py-2.5 pr-4 text-xs">
                      {row.isDigital ? "Digital" : "Tradicional"}
                    </td>
                    <td className="py-2.5 pr-4">{row.count}</td>
                    <td className="py-2.5 text-right font-semibold text-brand-action">
                      {formatMoney(row.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function KpiPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; attr?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Calculando indicadores KPI...
        </div>
      }
    >
      <KpiDashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
