import { cookies, headers } from "next/headers";
import type { AppLocale } from "@/lib/i18n-shared";

export {
  formatDateByLocale,
  pickLocalizedField,
  type AppLocale,
} from "@/lib/i18n-shared";

export async function getCurrentLocale(): Promise<AppLocale> {
  try {
    const hdrs = await headers();
    const h = hdrs.get("x-hb-locale");
    if (h === "en") return "en";
    if (h === "es") return "es";
    const cookieStore = await cookies();
    if (cookieStore.get("hb_locale")?.value === "en") return "en";
  } catch {
    // Fallback for static / non-request contexts
  }
  return "es";
}
