export const ALLOWED_UTM_SOURCES = [
  "facebook",
  "instagram",
  "tiktok",
  "google",
  "whatsapp",
  "flyer",
  "qr_habitacion",
] as const;

export const ALLOWED_UTM_MEDIUMS = [
  "social",
  "paid_social",
  "cpc",
  "referral",
  "print",
] as const;

export function sanitizeUtmToken(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 60);
}

export function buildUtmUrl(params: {
  baseUrl: string;
  basePath: string;
  source: string;
  medium: string;
  campaign: string;
  content?: string | null;
}): string {
  const path = params.basePath.startsWith("/")
    ? params.basePath
    : `/${params.basePath}`;
  const url = new URL(path, params.baseUrl);
  url.searchParams.set("utm_source", sanitizeUtmToken(params.source));
  url.searchParams.set("utm_medium", sanitizeUtmToken(params.medium));
  url.searchParams.set("utm_campaign", sanitizeUtmToken(params.campaign));
  if (params.content && params.content.trim()) {
    url.searchParams.set("utm_content", sanitizeUtmToken(params.content));
  }
  return url.toString();
}
