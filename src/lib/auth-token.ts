import { SignJWT, jwtVerify } from "jose";
import { userRoleEnum, type UserRole } from "@/db/schema";

export const SESSION_COOKIE_NAME = "bombonera_session";
export const SESSION_MAX_AGE_SECONDS = 12 * 60 * 60; // 12 horas (SPEC §2)

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
}

export function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.trim().length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "SESSION_SECRET debe configurarse con al menos 16 caracteres en producción."
      );
    }
    return new TextEncoder().encode(
      "bombonera-dev-only-secret-no-usar-en-produccion"
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });
    const userId = payload.sub;
    const email = payload.email;
    const name = payload.name;
    const role = payload.role;

    if (
      typeof userId !== "string" ||
      typeof email !== "string" ||
      typeof name !== "string" ||
      typeof role !== "string" ||
      !(userRoleEnum.enumValues as readonly string[]).includes(role)
    ) {
      return null;
    }

    return { userId, email, name, role: role as UserRole };
  } catch {
    return null;
  }
}
