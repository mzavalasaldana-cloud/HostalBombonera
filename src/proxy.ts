import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth-token";
import {
  extractUtmFromSearchParams,
  serializeUtmCookie,
  UTM_COOKIE_NAME,
} from "@/lib/utm";

const OWNER_ONLY_PREFIXES = [
  "/panel/kpi",
  "/panel/ajustes",
  "/panel/huespedes/duplicados",
];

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

      const isOwnerOnly = OWNER_ONLY_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
      );
      if (isOwnerOnly && session.role !== "propietario") {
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

  // En páginas públicas: capturar utm_* de la URL y persistirlos en cookie de sesión
  const utm = extractUtmFromSearchParams(searchParams);
  const response = NextResponse.next();
  if (utm) {
    response.cookies.set(UTM_COOKIE_NAME, serializeUtmCookie(utm), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|fotos|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)",
  ],
};
