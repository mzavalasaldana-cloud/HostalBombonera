import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  complaints,
  settings,
  type ComplaintResponseMedium,
  type ComplaintStatus,
  type ComplaintType,
} from "@/db/schema";
import { addDaysISO, todayLimaISO } from "@/lib/dates";

export const LEGAL_BUSINESS_DAYS_LIMIT = 15;

export const DEFAULT_NATIONAL_HOLIDAYS: readonly string[] = [
  "2026-01-01",
  "2026-04-02",
  "2026-04-03",
  "2026-05-01",
  "2026-06-07",
  "2026-06-29",
  "2026-07-23",
  "2026-07-28",
  "2026-07-29",
  "2026-08-06",
  "2026-08-30",
  "2026-10-08",
  "2026-11-01",
  "2026-12-08",
  "2026-12-09",
  "2026-12-25",
];

export type ComplaintDeadlineSemaphore = "green" | "amber" | "red";

export function isBusinessDay(
  isoDate: string,
  holidaySet: ReadonlySet<string>
): boolean {
  const [y, m, d] = isoDate.split("-").map(Number);
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  if (utcDay === 0 || utcDay === 6) return false; // Domingo (0) o sábado (6)
  if (holidaySet.has(isoDate)) return false;
  return true;
}

/**
 * Calcula la fecha límite (15 días hábiles según DS 101-2022-PCM),
 * los días hábiles restantes y el semáforo (verde > 5, ámbar 1–5, rojo <= 0).
 */
export function calculateComplaintDeadlineStatus(params: {
  createdAtISO: string; // YYYY-MM-DD (Lima)
  status: ComplaintStatus;
  holidays?: readonly string[];
  nowISO?: string; // YYYY-MM-DD (Lima)
}): {
  dueDateISO: string;
  remainingBusinessDays: number;
  semaphore: ComplaintDeadlineSemaphore;
} {
  const holidaySet = new Set(params.holidays ?? DEFAULT_NATIONAL_HOLIDAYS);
  const todayISO = params.nowISO ?? todayLimaISO();

  let cursor = params.createdAtISO;
  let counted = 0;
  while (counted < LEGAL_BUSINESS_DAYS_LIMIT) {
    cursor = addDaysISO(cursor, 1);
    if (isBusinessDay(cursor, holidaySet)) {
      counted++;
    }
  }
  const dueDateISO = cursor;

  if (params.status === "respondido") {
    return {
      dueDateISO,
      remainingBusinessDays: LEGAL_BUSINESS_DAYS_LIMIT,
      semaphore: "green",
    };
  }

  let remainingBusinessDays = 0;
  if (todayISO < dueDateISO) {
    let check = todayISO;
    while (check < dueDateISO) {
      check = addDaysISO(check, 1);
      if (isBusinessDay(check, holidaySet)) {
        remainingBusinessDays++;
      }
    }
  } else if (todayISO > dueDateISO) {
    let check = dueDateISO;
    while (check < todayISO) {
      check = addDaysISO(check, 1);
      if (isBusinessDay(check, holidaySet)) {
        remainingBusinessDays--;
      }
    }
  }

  const semaphore: ComplaintDeadlineSemaphore =
    remainingBusinessDays > 5
      ? "green"
      : remainingBusinessDays >= 1
        ? "amber"
        : "red";

  return {
    dueDateISO,
    remainingBusinessDays,
    semaphore,
  };
}

export interface PanelComplaintRow {
  id: string;
  code: string;
  type: ComplaintType;
  consumerName: string;
  docType: string;
  docNumber: string;
  phone: string;
  email: string | null;
  address: string | null;
  incidentDate: string;
  serviceDetail: string;
  description: string;
  request: string;
  status: ComplaintStatus;
  responseText: string | null;
  respondedAt: string | null;
  responseMedium: ComplaintResponseMedium | null;
  createdAt: string;
  createdDateLima: string;
  dueDateISO: string;
  remainingBusinessDays: number;
  semaphore: ComplaintDeadlineSemaphore;
}

export async function getConfiguredHolidays(): Promise<string[]> {
  try {
    const [row] = await db
      .select()
      .from(settings)
      .where(eq(settings.key, "national_holidays"))
      .limit(1);

    if (row && Array.isArray(row.value)) {
      return row.value.filter(
        (v): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)
      );
    }
  } catch {
    // fallback
  }
  return [...DEFAULT_NATIONAL_HOLIDAYS];
}

export async function getComplaintsForPanel(): Promise<PanelComplaintRow[]> {
  const [rows, holidays] = await Promise.all([
    db.select().from(complaints).orderBy(desc(complaints.createdAt)),
    getConfiguredHolidays(),
  ]);

  const nowISO = todayLimaISO();

  return rows.map((r) => {
    const createdDateLima = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Lima",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(r.createdAt);

    const deadline = calculateComplaintDeadlineStatus({
      createdAtISO: createdDateLima,
      status: r.status,
      holidays,
      nowISO,
    });

    return {
      id: r.id,
      code: r.code,
      type: r.type,
      consumerName: r.consumerName,
      docType: r.docType,
      docNumber: r.docNumber,
      phone: r.phone,
      email: r.email,
      address: r.address,
      incidentDate: r.incidentDate,
      serviceDetail: r.serviceDetail,
      description: r.description,
      request: r.request,
      status: r.status,
      responseText: r.responseText,
      respondedAt: r.respondedAt ? r.respondedAt.toISOString() : null,
      responseMedium: r.responseMedium,
      createdAt: r.createdAt.toISOString(),
      createdDateLima,
      dueDateISO: deadline.dueDateISO,
      remainingBusinessDays: deadline.remainingBusinessDays,
      semaphore: deadline.semaphore,
    };
  });
}
