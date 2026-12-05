export const UTM_COOKIE_NAME = "bombonera_utm";
export const FIRST_UTM_COOKIE_NAME = "hb_first_utm";
export const AB_VARIANT_COOKIE_NAME = "hb_ab_variant";
export type AbVariant = "A" | "B";

export function normalizeAbVariant(raw: string | undefined | null): AbVariant | null {
  if (raw === "A" || raw === "B") return raw;
  return null;
}

export function pickRandomAbVariant(rand: number = Math.random()): AbVariant {
  return rand < 0.5 ? "A" : "B";
}

export interface UtmParams {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
}

function cleanUtmValue(val: string | null | undefined): string | null {
  if (!val) return null;
  const trimmed = val.trim().slice(0, 80);
  return trimmed.length > 0 ? trimmed : null;
}

export function extractUtmFromSearchParams(
  searchParams: URLSearchParams
): UtmParams | null {
  const utmSource = cleanUtmValue(searchParams.get("utm_source"));
  const utmMedium = cleanUtmValue(searchParams.get("utm_medium"));
  const utmCampaign = cleanUtmValue(searchParams.get("utm_campaign"));

  if (!utmSource && !utmMedium && !utmCampaign) {
    return null;
  }

  return { utmSource, utmMedium, utmCampaign };
}

export function serializeUtmCookie(utm: UtmParams): string {
  return JSON.stringify(utm);
}

export function parseUtmCookie(raw: string | undefined | null): UtmParams {
  if (!raw) {
    return { utmSource: null, utmMedium: null, utmCampaign: null };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<UtmParams>;
    return {
      utmSource: cleanUtmValue(parsed.utmSource),
      utmMedium: cleanUtmValue(parsed.utmMedium),
      utmCampaign: cleanUtmValue(parsed.utmCampaign),
    };
  } catch {
    return { utmSource: null, utmMedium: null, utmCampaign: null };
  }
}
