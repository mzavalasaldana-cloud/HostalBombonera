export type AppLocale = "es" | "en";

export function formatDateByLocale(
  isoDate: string,
  locale: AppLocale = "es"
): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

export function pickLocalizedField(
  esValue: string,
  enValue: string | null | undefined,
  locale: AppLocale
): { text: string; spanishOnly: boolean } {
  if (locale === "en") {
    if (enValue && enValue.trim().length > 0) {
      return { text: enValue.trim(), spanishOnly: false };
    }
    return { text: esValue, spanishOnly: true };
  }
  return { text: esValue, spanishOnly: false };
}
