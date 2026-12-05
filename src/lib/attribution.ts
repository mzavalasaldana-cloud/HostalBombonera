import { and, gte, lt } from "drizzle-orm";
import { fromZonedTime } from "date-fns-tz";
import { db, type Database } from "@/lib/db";
import { bookingFunnelEvents, reservations } from "@/db/schema";
import { addDaysISO, LIMA_TIMEZONE } from "@/lib/dates";
import { roundMoney, toNumber } from "@/lib/money";

export type AttributionModel = "last" | "first";

export interface AttributionInputEvent {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  firstSource?: string | null;
  firstMedium?: string | null;
  firstCampaign?: string | null;
  step: string;
}

export interface AttributionInputReservation {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  firstUtmJson?: {
    source?: string | null;
    medium?: string | null;
    campaign?: string | null;
  } | null;
  status: string;
  total: string | number;
}

export interface AcquisitionRow {
  key: string;
  source: string;
  medium: string;
  campaign: string;
  searches: number;
  bookings: number;
  revenue: number;
}

export function aggregateAttributionRows(
  events: readonly AttributionInputEvent[],
  resRows: readonly AttributionInputReservation[],
  model: AttributionModel
): AcquisitionRow[] {
  const map = new Map<string, AcquisitionRow>();

  function getOrCreate(source: string, medium: string, campaign: string) {
    const key = `${source}|${medium}|${campaign}`;
    let row = map.get(key);
    if (!row) {
      row = {
        key,
        source,
        medium,
        campaign,
        searches: 0,
        bookings: 0,
        revenue: 0,
      };
      map.set(key, row);
    }
    return row;
  }

  for (const ev of events) {
    if (ev.step !== "busqueda") continue;
    const s =
      (model === "first" ? ev.firstSource ?? ev.utmSource : ev.utmSource) ||
      "directo";
    const m =
      (model === "first" ? ev.firstMedium ?? ev.utmMedium : ev.utmMedium) ||
      "—";
    const c =
      (model === "first" ? ev.firstCampaign ?? ev.utmCampaign : ev.utmCampaign) ||
      "—";
    getOrCreate(s, m, c).searches += 1;
  }

  for (const r of resRows) {
    if (r.status === "cancelada") continue;
    const s =
      (model === "first"
        ? r.firstUtmJson?.source ?? r.utmSource
        : r.utmSource) || "directo";
    const m =
      (model === "first"
        ? r.firstUtmJson?.medium ?? r.utmMedium
        : r.utmMedium) || "—";
    const c =
      (model === "first"
        ? r.firstUtmJson?.campaign ?? r.utmCampaign
        : r.utmCampaign) || "—";
    const row = getOrCreate(s, m, c);
    row.bookings += 1;
    row.revenue = roundMoney(row.revenue + toNumber(r.total));
  }

  return Array.from(map.values()).sort(
    (a, b) => b.revenue - a.revenue || b.bookings - a.bookings || b.searches - a.searches
  );
}

export async function getAcquisitionAndCesReport(
  fromISO: string,
  toISO: string,
  model: AttributionModel,
  database: Database = db
): Promise<{
  rows: AcquisitionRow[];
  cesAverage: number | null;
  cesCount: number;
}> {
  if (!process.env.DATABASE_URL) {
    return { rows: [], cesAverage: null, cesCount: 0 };
  }

  const start = fromZonedTime(`${fromISO} 00:00:00`, LIMA_TIMEZONE);
  const end = fromZonedTime(`${addDaysISO(toISO, 1)} 00:00:00`, LIMA_TIMEZONE);

  try {
    const [evRows, resRows] = await Promise.all([
      database
        .select({
          utmSource: bookingFunnelEvents.utmSource,
          utmMedium: bookingFunnelEvents.utmMedium,
          utmCampaign: bookingFunnelEvents.utmCampaign,
          firstSource: bookingFunnelEvents.firstSource,
          firstMedium: bookingFunnelEvents.firstMedium,
          firstCampaign: bookingFunnelEvents.firstCampaign,
          step: bookingFunnelEvents.step,
        })
        .from(bookingFunnelEvents)
        .where(
          and(
            gte(bookingFunnelEvents.createdAt, start),
            lt(bookingFunnelEvents.createdAt, end)
          )
        ),
      database
        .select({
          utmSource: reservations.utmSource,
          utmMedium: reservations.utmMedium,
          utmCampaign: reservations.utmCampaign,
          firstUtmJson: reservations.firstUtmJson,
          status: reservations.status,
          total: reservations.total,
          cesScore: reservations.cesScore,
        })
        .from(reservations)
        .where(
          and(
            gte(reservations.createdAt, start),
            lt(reservations.createdAt, end)
          )
        ),
    ]);

    const cesScores = resRows
      .map((r) => r.cesScore)
      .filter((s): s is number => typeof s === "number" && s >= 1 && s <= 5);
    const cesAverage =
      cesScores.length > 0
        ? Math.round(
            (cesScores.reduce((a, b) => a + b, 0) / cesScores.length) * 10
          ) / 10
        : null;

    return {
      rows: aggregateAttributionRows(evRows, resRows, model),
      cesAverage,
      cesCount: cesScores.length,
    };
  } catch {
    return { rows: [], cesAverage: null, cesCount: 0 };
  }
}
