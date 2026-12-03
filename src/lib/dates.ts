import { format, addDays, differenceInCalendarDays } from "date-fns";
import { toZonedTime, fromZonedTime } from "date-fns-tz";

/**
 * Zona horaria oficial del proyecto según SPEC §1.
 */
export const LIMA_TIMEZONE = "America/Lima";

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_DATE_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

/**
 * Convierte una fecha ISO calendar (`yyyy-MM-dd`) en un objeto Date anclado al
 * mediodía de `America/Lima` para evitar desfases de día por UTC.
 */
export function parseISODateLima(isoDate: string): Date {
  const match = ISO_DATE_RE.exec(isoDate.trim());
  if (!match) {
    throw new Error(`Fecha ISO inválida (esperado yyyy-MM-dd): ${isoDate}`);
  }
  const [, y, m, d] = match;
  const year = Number(y);
  const month = Number(m);
  const day = Number(d);
  const utcDate = fromZonedTime(`${y}-${m}-${d} 12:00:00`, LIMA_TIMEZONE);
  const zoned = toZonedTime(utcDate, LIMA_TIMEZONE);
  if (
    zoned.getFullYear() !== year ||
    zoned.getMonth() + 1 !== month ||
    zoned.getDate() !== day
  ) {
    throw new Error(`Fecha de calendario inexistente: ${isoDate}`);
  }
  return utcDate;
}

/**
 * Devuelve la fecha actual en `America/Lima` en formato ISO (`yyyy-MM-dd`).
 */
export function todayLimaISO(now: Date = new Date()): string {
  const zoned = toZonedTime(now, LIMA_TIMEZONE);
  return format(zoned, "yyyy-MM-dd");
}

/**
 * Convierte un Date (o string ISO) a `yyyy-MM-dd` en zona `America/Lima`.
 */
export function toLimaISO(date: Date | string): string {
  if (typeof date === "string" && ISO_DATE_RE.test(date.trim())) {
    // Validar calendario
    parseISODateLima(date.trim());
    return date.trim();
  }
  const parsed = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Fecha inválida: ${String(date)}`);
  }
  const zoned = toZonedTime(parsed, LIMA_TIMEZONE);
  return format(zoned, "yyyy-MM-dd");
}

/**
 * Formatea una fecha como `dd/MM/yyyy` (ej. `03/12/2026`) en `America/Lima`.
 */
export function formatDateLima(date: Date | string): string {
  if (typeof date === "string" && ISO_DATE_RE.test(date.trim())) {
    const [, y, m, d] = ISO_DATE_RE.exec(date.trim())!;
    parseISODateLima(date.trim());
    return `${d}/${m}/${y}`;
  }
  const parsed = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Fecha inválida: ${String(date)}`);
  }
  const zoned = toZonedTime(parsed, LIMA_TIMEZONE);
  return format(zoned, "dd/MM/yyyy");
}

/**
 * Formatea fecha y hora como `dd/MM/yyyy HH:mm` en `America/Lima`.
 */
export function formatDateTimeLima(date: Date | string): string {
  const parsed = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Fecha inválida: ${String(date)}`);
  }
  const zoned = toZonedTime(parsed, LIMA_TIMEZONE);
  return format(zoned, "dd/MM/yyyy HH:mm");
}

/**
 * Suma días calendario a una fecha ISO (`yyyy-MM-dd`) y devuelve `yyyy-MM-dd`.
 */
export function addDaysISO(isoDate: string, days: number): string {
  const base = parseISODateLima(isoDate);
  const shifted = addDays(toZonedTime(base, LIMA_TIMEZONE), days);
  return format(shifted, "yyyy-MM-dd");
}

/**
 * Calcula la cantidad de noches entre `checkIn` y `checkOut` (`yyyy-MM-dd`).
 */
export function diffNights(checkInISO: string, checkOutISO: string): number {
  const start = toZonedTime(parseISODateLima(checkInISO), LIMA_TIMEZONE);
  const end = toZonedTime(parseISODateLima(checkOutISO), LIMA_TIMEZONE);
  return differenceInCalendarDays(end, start);
}

/**
 * Acepta `dd/mm/aaaa` o `yyyy-mm-dd` y devuelve `yyyy-MM-dd` si es válida, o `null`.
 */
export function parseLimaDateInput(input: string): string | null {
  const trimmed = input.trim();
  if (ISO_DATE_RE.test(trimmed)) {
    try {
      parseISODateLima(trimmed);
      return trimmed;
    } catch {
      return null;
    }
  }
  const dmy = DMY_DATE_RE.exec(trimmed);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    const iso = `${yyyy}-${mm}-${dd}`;
    try {
      parseISODateLima(iso);
      return iso;
    } catch {
      return null;
    }
  }
  return null;
}
