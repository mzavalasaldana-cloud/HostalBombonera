import { describe, expect, it, beforeEach } from "vitest";
import { signSessionToken, verifySessionToken } from "@/lib/auth-token";
import {
  checkLoginRateLimit,
  clearLoginAttempts,
  recordFailedLoginAttempt,
  resetAllLoginAttempts,
} from "@/lib/rate-limit";

describe("auth JWT y límite de intentos (SPEC §2 y §11)", () => {
  beforeEach(() => {
    resetAllLoginAttempts();
  });

  it("firma y verifica un token JWT con rol de usuario", async () => {
    const token = await signSessionToken({
      userId: "00000000-0000-4000-8000-000000000001",
      email: "propietario@bombonera.test",
      name: "Carlos Mendoza",
      role: "propietario",
    });

    const decoded = await verifySessionToken(token);
    expect(decoded).toEqual({
      userId: "00000000-0000-4000-8000-000000000001",
      email: "propietario@bombonera.test",
      name: "Carlos Mendoza",
      role: "propietario",
    });

    const mktToken = await signSessionToken({
      userId: "00000000-0000-4000-8000-000000000003",
      email: "marketing@bombonera.test",
      name: "Sofía Vargas",
      role: "marketing",
    });
    expect(await verifySessionToken(mktToken)).toEqual({
      userId: "00000000-0000-4000-8000-000000000003",
      email: "marketing@bombonera.test",
      name: "Sofía Vargas",
      role: "marketing",
    });
  });

  it("rechaza tokens alterados o vacíos", async () => {
    expect(await verifySessionToken(undefined)).toBeNull();
    expect(await verifySessionToken("token.invalido.firma")).toBeNull();
  });

  it("bloquea después de 5 intentos fallidos y se restablece al limpiar", () => {
    const key = "127.0.0.1:recepcion@bombonera.test";
    const t0 = 1_700_000_000_000;

    for (let i = 0; i < 4; i++) {
      const res = recordFailedLoginAttempt(key, t0 + i * 1000);
      expect(res.allowed).toBe(true);
    }

    const fifth = recordFailedLoginAttempt(key, t0 + 5000);
    expect(fifth.allowed).toBe(false);
    expect(checkLoginRateLimit(key, t0 + 6000).allowed).toBe(false);

    clearLoginAttempts(key);
    expect(checkLoginRateLimit(key, t0 + 7000).allowed).toBe(true);
  });
});
