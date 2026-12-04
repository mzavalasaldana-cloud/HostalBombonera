import { and, desc, eq, gte, inArray, isNull, lt, lte, ne } from "drizzle-orm";
import { fromZonedTime } from "date-fns-tz";
import { db, type Database } from "@/lib/db";
import {
  bookingFunnelEvents,
  consents,
  guests,
  orderItems,
  orders,
  reservations,
  rooms,
  settings,
  waConversations,
  type Channel,
  type ReservationStatus,
} from "@/db/schema";
import {
  addDaysISO,
  diffNights,
  formatDateLima,
  LIMA_TIMEZONE,
  todayLimaISO,
} from "@/lib/dates";
import { roundMoney, toNumber } from "@/lib/money";
import { CHANNEL_LABELS } from "@/lib/ui-labels";

export type TrafficLightColor = "green" | "amber" | "red";

export interface KpiGoals {
  occupancyPct: number;
  digitalReservationsPct: number;
  waConversionPct: number;
  botResolvedPct: number;
  cancelNoShowMaxPct: number;
  repeatRatePct: number;
  optInContacts: number;
}

export const DEFAULT_KPI_GOALS: KpiGoals = {
  occupancyPct: 65,
  digitalReservationsPct: 15,
  waConversionPct: 25,
  botResolvedPct: 60,
  cancelNoShowMaxPct: 10,
  repeatRatePct: 20,
  optInContacts: 120,
};

export const DIGITAL_CHANNELS: readonly Channel[] = [
  "web",
  "whatsapp",
  "facebook",
  "instagram",
  "tiktok",
];

const SOLD_STATUSES: readonly ReservationStatus[] = [
  "confirmada",
  "en_casa",
  "finalizada",
];

/**
 * Regla de semáforo (SPEC §9):
 * - Para indicadores donde más es mejor: verde >= meta, ámbar >= 80% meta, rojo < 80% meta.
 * - Para indicadores donde menos es mejor (ej. cancelaciones %):
 *   verde <= meta, ámbar <= meta / 0.8 (ej. 125% de meta), rojo > meta / 0.8.
 */
export function evaluateTrafficLight(
  value: number,
  goal: number,
  mode: "higher_better" | "lower_better" = "higher_better"
): TrafficLightColor {
  if (mode === "lower_better") {
    if (goal <= 0) {
      return value <= 0 ? "green" : "red";
    }
    const amberCeiling = goal / 0.8;
    if (value <= goal) return "green";
    if (value <= amberCeiling) return "amber";
    return "red";
  }

  if (goal <= 0) return "green";
  if (value >= goal) return "green";
  if (value >= goal * 0.8) return "amber";
  return "red";
}

export function getDefaultMonthRange(now: Date = new Date()): {
  from: string;
  to: string;
} {
  const today = todayLimaISO(now);
  const [yearStr, monthStr] = today.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    from: `${yearStr}-${monthStr}-01`,
    to: `${yearStr}-${monthStr}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function getPreviousPeriodRange(
  from: string,
  to: string
): { prevFrom: string; prevTo: string; days: number } {
  const days = Math.max(1, diffNights(from, to) + 1);
  const prevTo = addDaysISO(from, -1);
  const prevFrom = addDaysISO(prevTo, -(days - 1));
  return { prevFrom, prevTo, days };
}

export interface PeriodKpiMetrics {
  from: string;
  to: string;
  days: number;
  activeRoomsCount: number;
  nightsAvailable: number;
  nightsSold: number;
  stayRevenue: number;
  occupancyPct: number;
  adr: number;
  revPar: number;
  totalReservationsCount: number;
  validReservationsCount: number;
  digitalReservationsCount: number;
  digitalReservationsPct: number;
  cancelAndNoShowCount: number;
  cancelAndNoShowPct: number;
  waConversationsCount: number;
  waBotResolvedCount: number;
  waBotResolvedPct: number;
  waBookingCount: number;
  waConversionPct: number;
  completedStaysCount: number;
}

export interface ChannelMetricRow {
  channel: Channel;
  label: string;
  count: number;
  revenue: number;
  isDigital: boolean;
}

export interface DailyOccupancyPoint {
  isoDate: string;
  dateLabel: string;
  soldNights: number;
  occupancyPct: number;
}

export interface KpiDashboardData {
  current: PeriodKpiMetrics;
  previous: PeriodKpiMetrics;
  goals: KpiGoals;
  crm: {
    guestsWithStays: number;
    repeatGuestsCount: number;
    repeatRatePct: number;
    optInContactsCount: number;
    frequentGuestsCount: number;
  };
  store: {
    revenue: number;
    ordersCount: number;
    avgTicket: number;
    revPerOccupiedRoom: number;
    topProducts: Array<{
      productName: string;
      quantity: number;
      revenue: number;
    }>;
  };
  webFunnel: {
    steps: Array<{
      step: string;
      label: string;
      count: number;
      conversionPct: number;
      dropOffPct: number;
    }>;
    byChannel: Array<{
      channel: string;
      searches: number;
      confirmed: number;
      conversionPct: number;
    }>;
  };
  byChannel: ChannelMetricRow[];
  dailyOccupancy: DailyOccupancyPoint[];
  funnel: Array<{ stage: string; count: number }>;
}

/**
 * Calcula los indicadores de un periodo [from, to] de forma determinista sobre los registros del periodo.
 */
export function computePeriodMetrics(params: {
  from: string;
  to: string;
  activeRoomsCount: number;
  reservationsInPeriod: Array<{
    checkIn: string;
    checkOut: string;
    total: number | string;
    status: ReservationStatus;
    channel: Channel;
  }>;
  conversationsInPeriod: Array<{
    handoff: boolean;
  }>;
}): {
  metrics: PeriodKpiMetrics;
  byChannel: ChannelMetricRow[];
  dailyOccupancy: DailyOccupancyPoint[];
} {
  const days = Math.max(1, diffNights(params.from, params.to) + 1);
  const periodEndExclusive = addDaysISO(params.to, 1);
  const nightsAvailable = params.activeRoomsCount * days;

  // Mapa diario para ocupación
  const dailyMap = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    dailyMap.set(addDaysISO(params.from, i), 0);
  }

  let nightsSold = 0;
  let stayRevenue = 0;
  let validReservationsCount = 0;
  let digitalReservationsCount = 0;
  let cancelAndNoShowCount = 0;
  let waBookingCount = 0;
  let completedStaysCount = 0;

  const channelAcc = new Map<Channel, { count: number; revenue: number }>();

  for (const res of params.reservationsInPeriod) {
    const isSold = SOLD_STATUSES.includes(res.status);
    const isCancelledOrNoShow =
      res.status === "cancelada" || res.status === "no_show";

    if (isCancelledOrNoShow) {
      cancelAndNoShowCount++;
    }

    // Reservas cuyo ingreso ocurre dentro del rango [from, to]
    const startsInRange = res.checkIn >= params.from && res.checkIn <= params.to;
    if (startsInRange && !isCancelledOrNoShow) {
      validReservationsCount++;
      const isDigital = DIGITAL_CHANNELS.includes(res.channel);
      if (isDigital) digitalReservationsCount++;
      if (res.channel === "whatsapp") waBookingCount++;
      if (res.status === "en_casa" || res.status === "finalizada") {
        completedStaysCount++;
      }

      const prevCh = channelAcc.get(res.channel) ?? { count: 0, revenue: 0 };
      channelAcc.set(res.channel, {
        count: prevCh.count + 1,
        revenue: roundMoney(prevCh.revenue + toNumber(res.total)),
      });
    }

    // Noches e ingreso prorrateado dentro de [from, to] para estados vendidos
    if (isSold) {
      const totalStayNights = Math.max(1, diffNights(res.checkIn, res.checkOut));
      const nightlyRate = toNumber(res.total) / totalStayNights;

      const overlapStart =
        res.checkIn > params.from ? res.checkIn : params.from;
      const overlapEnd =
        res.checkOut < periodEndExclusive ? res.checkOut : periodEndExclusive;

      if (overlapEnd > overlapStart) {
        const overlapNights = diffNights(overlapStart, overlapEnd);
        nightsSold += overlapNights;
        stayRevenue = roundMoney(stayRevenue + overlapNights * nightlyRate);

        for (let d = 0; d < overlapNights; d++) {
          const dayIso = addDaysISO(overlapStart, d);
          dailyMap.set(dayIso, (dailyMap.get(dayIso) ?? 0) + 1);
        }
      }
    }
  }

  const totalCreatedInRange = params.reservationsInPeriod.filter(
    (r) => r.checkIn >= params.from && r.checkIn <= params.to
  ).length;

  const occupancyPct =
    nightsAvailable > 0
      ? roundMoney((nightsSold / nightsAvailable) * 100)
      : 0;
  const adr = nightsSold > 0 ? roundMoney(stayRevenue / nightsSold) : 0;
  const revPar =
    nightsAvailable > 0 ? roundMoney(stayRevenue / nightsAvailable) : 0;

  const digitalReservationsPct =
    validReservationsCount > 0
      ? roundMoney((digitalReservationsCount / validReservationsCount) * 100)
      : 0;

  const cancelAndNoShowPct =
    totalCreatedInRange > 0
      ? roundMoney((cancelAndNoShowCount / totalCreatedInRange) * 100)
      : 0;

  const waConversationsCount = params.conversationsInPeriod.length;
  const waBotResolvedCount = params.conversationsInPeriod.filter(
    (c) => !c.handoff
  ).length;
  const waBotResolvedPct =
    waConversationsCount > 0
      ? roundMoney((waBotResolvedCount / waConversationsCount) * 100)
      : 0;
  const waConversionPct =
    waConversationsCount > 0
      ? roundMoney((waBookingCount / waConversationsCount) * 100)
      : 0;

  const byChannel: ChannelMetricRow[] = Array.from(channelAcc.entries())
    .map(([channel, stats]) => ({
      channel,
      label: CHANNEL_LABELS[channel],
      count: stats.count,
      revenue: stats.revenue,
      isDigital: DIGITAL_CHANNELS.includes(channel),
    }))
    .sort((a, b) => b.revenue - a.revenue || b.count - a.count);

  const dailyOccupancy: DailyOccupancyPoint[] = Array.from(
    dailyMap.entries()
  ).map(([isoDate, sold]) => ({
    isoDate,
    dateLabel: formatDateLima(isoDate).slice(0, 5),
    soldNights: sold,
    occupancyPct:
      params.activeRoomsCount > 0
        ? roundMoney((sold / params.activeRoomsCount) * 100)
        : 0,
  }));

  return {
    metrics: {
      from: params.from,
      to: params.to,
      days,
      activeRoomsCount: params.activeRoomsCount,
      nightsAvailable,
      nightsSold,
      stayRevenue,
      occupancyPct,
      adr,
      revPar,
      totalReservationsCount: totalCreatedInRange,
      validReservationsCount,
      digitalReservationsCount,
      digitalReservationsPct,
      cancelAndNoShowCount,
      cancelAndNoShowPct,
      waConversationsCount,
      waBotResolvedCount,
      waBotResolvedPct,
      waBookingCount,
      waConversionPct,
      completedStaysCount,
    },
    byChannel,
    dailyOccupancy,
  };
}

export async function getKpiGoals(database: Database = db): Promise<KpiGoals> {
  const [row] = await database
    .select()
    .from(settings)
    .where(eq(settings.key, "kpi_goals"))
    .limit(1);

  const raw = (row?.value ?? {}) as Partial<KpiGoals>;
  return {
    occupancyPct: Number(raw.occupancyPct ?? DEFAULT_KPI_GOALS.occupancyPct),
    digitalReservationsPct: Number(
      raw.digitalReservationsPct ?? DEFAULT_KPI_GOALS.digitalReservationsPct
    ),
    waConversionPct: Number(
      raw.waConversionPct ?? DEFAULT_KPI_GOALS.waConversionPct
    ),
    botResolvedPct: Number(
      raw.botResolvedPct ?? DEFAULT_KPI_GOALS.botResolvedPct
    ),
    cancelNoShowMaxPct: Number(
      raw.cancelNoShowMaxPct ?? DEFAULT_KPI_GOALS.cancelNoShowMaxPct
    ),
    repeatRatePct: Number(raw.repeatRatePct ?? DEFAULT_KPI_GOALS.repeatRatePct),
    optInContacts: Number(raw.optInContacts ?? DEFAULT_KPI_GOALS.optInContacts),
  };
}

export async function getKpiDashboardData(
  params: { from: string; to: string },
  database: Database = db
): Promise<KpiDashboardData> {
  const { prevFrom, prevTo } = getPreviousPeriodRange(params.from, params.to);
  const currentEndExcl = addDaysISO(params.to, 1);

  const curStartTs = fromZonedTime(`${params.from} 00:00:00`, LIMA_TIMEZONE);
  const curEndTs = fromZonedTime(`${currentEndExcl} 00:00:00`, LIMA_TIMEZONE);
  const prevStartTs = fromZonedTime(`${prevFrom} 00:00:00`, LIMA_TIMEZONE);

  const [
    goals,
    activeRooms,
    allReservations,
    allConvs,
    allGuests,
    activeOptInRows,
    periodOrders,
    funnelRows,
  ] = await Promise.all([
    getKpiGoals(database),
    database
      .select({ id: rooms.id })
      .from(rooms)
      .where(ne(rooms.status, "mantenimiento")),
    database
      .select({
        checkIn: reservations.checkIn,
        checkOut: reservations.checkOut,
        total: reservations.total,
        status: reservations.status,
        channel: reservations.channel,
      })
      .from(reservations)
      .where(
        and(
          lte(reservations.checkIn, params.to),
          gte(reservations.checkOut, prevFrom)
        )
      ),
    database
      .select({
        handoff: waConversations.handoff,
        createdAt: waConversations.createdAt,
        lastMessageAt: waConversations.lastMessageAt,
      })
      .from(waConversations)
      .where(gte(waConversations.createdAt, prevStartTs)),
    database
      .select({
        staysCount: guests.staysCount,
        isFrequent: guests.isFrequent,
      })
      .from(guests),
    database
      .select({ guestId: consents.guestId })
      .from(consents)
      .where(
        and(
          eq(consents.purpose, "promociones"),
          eq(consents.granted, true),
          isNull(consents.revokedAt)
        )
      ),
    database
      .select({
        id: orders.id,
        totalCents: orders.totalCents,
      })
      .from(orders)
      .where(
        and(
          ne(orders.status, "cancelado"),
          gte(orders.createdAt, curStartTs),
          lt(orders.createdAt, curEndTs)
        )
      ),
    database
      .select({
        sessionId: bookingFunnelEvents.sessionId,
        step: bookingFunnelEvents.step,
        channel: bookingFunnelEvents.channel,
        utmCampaign: bookingFunnelEvents.utmCampaign,
      })
      .from(bookingFunnelEvents)
      .where(
        and(
          gte(bookingFunnelEvents.createdAt, curStartTs),
          lt(bookingFunnelEvents.createdAt, curEndTs)
        )
      ),
  ]);

  const orderIds = periodOrders.map((o) => o.id);
  const periodOrderItems =
    orderIds.length > 0
      ? await database
          .select({
            productName: orderItems.productName,
            quantity: orderItems.quantity,
            subtotalCents: orderItems.subtotalCents,
          })
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderIds))
      : [];

  const productAgg = new Map<
    string,
    { productName: string; quantity: number; revenue: number }
  >();
  for (const item of periodOrderItems) {
    const cur = productAgg.get(item.productName) ?? {
      productName: item.productName,
      quantity: 0,
      revenue: 0,
    };
    cur.quantity += item.quantity;
    cur.revenue = roundMoney(cur.revenue + item.subtotalCents / 100);
    productAgg.set(item.productName, cur);
  }
  const topProducts = Array.from(productAgg.values())
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 5);

  const storeRevenue = roundMoney(
    periodOrders.reduce((sum, o) => sum + o.totalCents / 100, 0)
  );
  const storeOrdersCount = periodOrders.length;
  const storeAvgTicket =
    storeOrdersCount > 0 ? roundMoney(storeRevenue / storeOrdersCount) : 0;

  const FUNNEL_STEPS = [
    { key: "busqueda", label: "1. Búsqueda" },
    { key: "habitacion", label: "2. Elegir habitación" },
    { key: "datos", label: "3. Datos" },
    { key: "pago", label: "4. Pago" },
    { key: "confirmada", label: "5. Confirmada" },
  ] as const;

  const sessionsByStep = new Map<string, Set<string>>();
  for (const s of FUNNEL_STEPS) sessionsByStep.set(s.key, new Set());
  const funnelByChannel = new Map<
    string,
    { channel: string; busqueda: Set<string>; confirmada: Set<string> }
  >();

  for (const ev of funnelRows) {
    sessionsByStep.get(ev.step)?.add(ev.sessionId);
    const key = ev.utmCampaign ? `${ev.channel} (${ev.utmCampaign})` : ev.channel;
    const ch = funnelByChannel.get(key) ?? {
      channel: key,
      busqueda: new Set<string>(),
      confirmada: new Set<string>(),
    };
    if (ev.step === "busqueda") ch.busqueda.add(ev.sessionId);
    if (ev.step === "confirmada") ch.confirmada.add(ev.sessionId);
    funnelByChannel.set(key, ch);
  }

  const webFunnelSteps = FUNNEL_STEPS.map((s, idx) => {
    const count = sessionsByStep.get(s.key)?.size ?? 0;
    const prevCount =
      idx === 0 ? count : (sessionsByStep.get(FUNNEL_STEPS[idx - 1].key)?.size ?? 0);
    const conversionPct =
      prevCount > 0 ? roundMoney((count / prevCount) * 100) : 0;
    const dropOffPct =
      prevCount > 0 ? roundMoney(Math.max(0, 100 - conversionPct)) : 0;
    return {
      step: s.key,
      label: s.label,
      count,
      conversionPct,
      dropOffPct,
    };
  });

  const webFunnelChannels = Array.from(funnelByChannel.values()).map((c) => ({
    channel: c.channel,
    searches: c.busqueda.size,
    confirmed: c.confirmada.size,
    conversionPct:
      c.busqueda.size > 0
        ? roundMoney((c.confirmada.size / c.busqueda.size) * 100)
        : 0,
  }));

  const activeRoomsCount = activeRooms.length;

  const curConvs = allConvs.filter((c) => {
    const dt = c.lastMessageAt ?? c.createdAt;
    return dt >= curStartTs && dt < curEndTs;
  });
  const prevConvs = allConvs.filter((c) => {
    const dt = c.lastMessageAt ?? c.createdAt;
    return dt >= prevStartTs && dt < curStartTs;
  });

  const curComputed = computePeriodMetrics({
    from: params.from,
    to: params.to,
    activeRoomsCount,
    reservationsInPeriod: allReservations,
    conversationsInPeriod: curConvs,
  });

  const prevComputed = computePeriodMetrics({
    from: prevFrom,
    to: prevTo,
    activeRoomsCount,
    reservationsInPeriod: allReservations,
    conversationsInPeriod: prevConvs,
  });

  const guestsWithStays = allGuests.filter((g) => g.staysCount >= 1).length;
  const repeatGuestsCount = allGuests.filter((g) => g.staysCount >= 2).length;
  const frequentGuestsCount = allGuests.filter((g) => g.isFrequent).length;
  const repeatRatePct =
    guestsWithStays > 0
      ? roundMoney((repeatGuestsCount / guestsWithStays) * 100)
      : 0;
  const optInContactsCount = new Set(activeOptInRows.map((r) => r.guestId))
    .size;

  const storeRevPerOccupiedRoom =
    curComputed.metrics.nightsSold > 0
      ? roundMoney(storeRevenue / curComputed.metrics.nightsSold)
      : 0;

  return {
    current: curComputed.metrics,
    previous: prevComputed.metrics,
    goals,
    crm: {
      guestsWithStays,
      repeatGuestsCount,
      repeatRatePct,
      optInContactsCount,
      frequentGuestsCount,
    },
    store: {
      revenue: storeRevenue,
      ordersCount: storeOrdersCount,
      avgTicket: storeAvgTicket,
      revPerOccupiedRoom: storeRevPerOccupiedRoom,
      topProducts,
    },
    webFunnel: {
      steps: webFunnelSteps,
      byChannel: webFunnelChannels,
    },
    byChannel: curComputed.byChannel,
    dailyOccupancy: curComputed.dailyOccupancy,
    funnel: [
      {
        stage: "Conversaciones WA",
        count: curComputed.metrics.waConversationsCount,
      },
      {
        stage: "Reservas válidas",
        count: curComputed.metrics.validReservationsCount,
      },
      {
        stage: "Estancias concretadas",
        count: curComputed.metrics.completedStaysCount,
      },
    ],
  };
}

export async function getReservationsForKpiCsv(
  params: { from: string; to: string },
  database: Database = db
) {
  return database
    .select({
      code: reservations.code,
      checkIn: reservations.checkIn,
      checkOut: reservations.checkOut,
      nights: reservations.nights,
      status: reservations.status,
      channel: reservations.channel,
      utmSource: reservations.utmSource,
      utmMedium: reservations.utmMedium,
      utmCampaign: reservations.utmCampaign,
      total: reservations.total,
      paid: reservations.paid,
      firstName: guests.firstName,
      lastName: guests.lastName,
    })
    .from(reservations)
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .where(
      and(
        gte(reservations.checkIn, params.from),
        lte(reservations.checkIn, params.to)
      )
    )
    .orderBy(desc(reservations.checkIn));
}
