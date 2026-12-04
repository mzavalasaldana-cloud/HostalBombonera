import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { getSecretKey } from "@/lib/auth-token";

export const BOOKING_ACCESS_COOKIE_NAME = "bombonera_res_access";
const BOOKING_ACCESS_MAX_AGE_SECONDS = 24 * 60 * 60;

export function normalizePhoneDigits(phone: string | null | undefined): string {
  return (phone ?? "").replace(/\D/g, "");
}

/**
 * Compara los últimos 4 dígitos ingresados contra el celular guardado del huésped.
 */
export function matchesPhoneLast4(
  storedPhone: string | null | undefined,
  inputLast4: string
): boolean {
  const storedDigits = normalizePhoneDigits(storedPhone);
  const inputDigits = normalizePhoneDigits(inputLast4);
  if (storedDigits.length < 4 || inputDigits.length !== 4) {
    return false;
  }
  return storedDigits.slice(-4) === inputDigits;
}

async function readVerifiedCodesFromCookieValue(
  token: string | undefined
): Promise<string[]> {
  if (!token) return [];
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });
    if (!Array.isArray(payload.codes)) return [];
    return payload.codes
      .filter((c): c is string => typeof c === "string")
      .map((c) => c.trim().toUpperCase());
  } catch {
    return [];
  }
}

export async function hasVerifiedBookingAccess(code: string): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(BOOKING_ACCESS_COOKIE_NAME)?.value;
  const codes = await readVerifiedCodesFromCookieValue(token);
  return codes.includes(code.trim().toUpperCase());
}

export async function grantVerifiedBookingAccess(code: string): Promise<void> {
  const normalized = code.trim().toUpperCase();
  const cookieStore = await cookies();
  const existing = await readVerifiedCodesFromCookieValue(
    cookieStore.get(BOOKING_ACCESS_COOKIE_NAME)?.value
  );
  const merged = Array.from(new Set([...existing, normalized])).slice(-10);

  const token = await new SignJWT({ codes: merged })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${BOOKING_ACCESS_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());

  cookieStore.set(BOOKING_ACCESS_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: BOOKING_ACCESS_MAX_AGE_SECONDS,
  });
}
