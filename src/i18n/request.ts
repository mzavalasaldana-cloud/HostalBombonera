import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";

export type AppLocale = "es" | "en";

export default getRequestConfig(async () => {
  const hdrs = await headers();
  const cookieStore = await cookies();
  const fromHeader = hdrs.get("x-hb-locale");
  const fromCookie = cookieStore.get("hb_locale")?.value;

  const locale: AppLocale =
    fromHeader === "en" || (fromHeader !== "es" && fromCookie === "en")
      ? "en"
      : "es";

  const messages = (await import(`../../messages/${locale}.json`)).default;

  return {
    locale,
    messages,
  };
});
