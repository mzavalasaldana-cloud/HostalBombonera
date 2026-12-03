import {
  addDaysISO,
  parseISODateLima,
  parseLimaDateInput,
  todayLimaISO,
} from "@/lib/dates";

export function normalizeText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Acepta "hoy", "mañana", "dd/mm", "dd/mm/aaaa" o "yyyy-mm-dd".
 * Exige fecha válida >= hoy (America/Lima).
 */
export function parseSpanishCheckInDate(
  rawInput: string,
  now: Date = new Date()
): string | null {
  const today = todayLimaISO(now);
  const norm = normalizeText(rawInput);

  if (norm === "hoy") {
    return today;
  }
  if (norm === "manana") {
    return addDaysISO(today, 1);
  }

  // Formato corto dd/mm o dd-mm
  const shortMatch = /^(\d{1,2})[/-](\d{1,2})$/.exec(norm);
  if (shortMatch) {
    const dd = shortMatch[1].padStart(2, "0");
    const mm = shortMatch[2].padStart(2, "0");
    const currentYear = Number(today.slice(0, 4));
    const candidateThisYear = `${currentYear}-${mm}-${dd}`;
    try {
      parseISODateLima(candidateThisYear);
      if (candidateThisYear >= today) {
        return candidateThisYear;
      }
      const nextYear = `${currentYear + 1}-${mm}-${dd}`;
      parseISODateLima(nextYear);
      return nextYear;
    } catch {
      return null;
    }
  }

  // Formato dd/mm/yyyy con 1 o 2 dígitos
  const fullDmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(norm);
  if (fullDmy) {
    const dd = fullDmy[1].padStart(2, "0");
    const mm = fullDmy[2].padStart(2, "0");
    const yyyy = fullDmy[3];
    const iso = `${yyyy}-${mm}-${dd}`;
    try {
      parseISODateLima(iso);
      return iso >= today ? iso : null;
    } catch {
      return null;
    }
  }

  const parsed = parseLimaDateInput(norm);
  if (parsed && parsed >= today) {
    return parsed;
  }

  return null;
}

export function parsePositiveIntInRange(
  rawInput: string,
  min: number,
  max: number
): number | null {
  const match = /^(\d{1,2})(?:\s*(?:noches?|personas?|adultos?))?$/i.exec(
    normalizeText(rawInput)
  );
  if (!match) return null;
  const num = Number.parseInt(match[1], 10);
  if (num < min || num > max) return null;
  return num;
}

export function parseYesNo(rawInput: string): boolean | null {
  const norm = normalizeText(rawInput);
  if (
    ["1", "si", "acepto", "ok", "claro", "dale", "yes", "si acepto"].includes(
      norm
    )
  ) {
    return true;
  }
  if (["2", "no", "nop", "no acepto", "rechazo"].includes(norm)) {
    return false;
  }
  return null;
}

export function parseGuestFullName(
  rawInput: string
): { firstName: string; lastName: string } | null {
  const cleaned = rawInput.trim().replace(/\s+/g, " ");
  if (cleaned.length < 2 || /^\d+$/.test(cleaned)) {
    return null;
  }
  const parts = cleaned.split(" ");
  if (parts.length === 1) {
    if (parts[0].length < 2) return null;
    return { firstName: parts[0], lastName: "(WhatsApp)" };
  }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}
