import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth-token";
import { canAccessPanelRoute } from "@/lib/permissions";
import {
  AB_VARIANT_COOKIE_NAME,
  extractUtmFromSearchParams,
  FIRST_UTM_COOKIE_NAME,
  normalizeAbVariant,
  pickRandomAbVariant,
  serializeUtmCookie,
  UTM_COOKIE_NAME,
} from "@/lib/utm";

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (pathname.startsWith("/panel") || pathname === "/login") {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = await verifySessionToken(token);

    if (pathname.startsWith("/panel")) {
      if (!session) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("next", pathname);
        return NextResponse.redirect(loginUrl);
      }

      if (!canAccessPanelRoute(session.role, pathname)) {
        const panelUrl = new URL("/panel", request.url);
        panelUrl.searchParams.set("error", "sin_permiso");
        return NextResponse.redirect(panelUrl);
      }

      return NextResponse.next();
    }

    if (pathname === "/login" && session) {
      return NextResponse.redirect(new URL("/panel", request.url));
    }

    return NextResponse.next();
  }

  // En páginas públicas: detectar prefijo /es o /en, reescribir ruta interna y capturar utm_*
  const isEn = pathname === "/en" || pathname.startsWith("/en/");
  const isEs = pathname === "/es" || pathname.startsWith("/es/");
  const requestHeaders = new Headers(request.headers);

  let response: NextResponse;
  if (isEn || isEs) {
    const locale = isEn ? "en" : "es";
    const stripped = pathname.slice(3) || "/";
    requestHeaders.set("x-hb-locale", locale);
    const rewriteUrl = new URL(stripped + request.nextUrl.search, request.url);
    response = NextResponse.rewrite(rewriteUrl, {
      request: { headers: requestHeaders },
    });
    response.cookies.set("hb_locale", locale, {
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  } else {
    const cookieLocale = request.cookies.get("hb_locale")?.value;
    if (cookieLocale === "en" || cookieLocale === "es") {
      requestHeaders.set("x-hb-locale", cookieLocale);
    }
    response = NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  const utm = extractUtmFromSearchParams(searchParams);
  if (utm) {
    const serializedUtm = serializeUtmCookie(utm);
    response.cookies.set(UTM_COOKIE_NAME, serializedUtm, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
    if (!request.cookies.get(FIRST_UTM_COOKIE_NAME)?.value) {
      response.cookies.set(FIRST_UTM_COOKIE_NAME, serializedUtm, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    }
  }

  const existingAb = normalizeAbVariant(
    request.cookies.get(AB_VARIANT_COOKIE_NAME)?.value
  );
  if (!existingAb) {
    response.cookies.set(AB_VARIANT_COOKIE_NAME, pickRandomAbVariant(), {
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|fotos|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)",
  ],
};
