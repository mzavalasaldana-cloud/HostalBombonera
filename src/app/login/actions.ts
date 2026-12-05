"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog, users } from "@/db/schema";
import { clearSessionCookie, setSessionCookie } from "@/lib/auth";
import { verifyTotpCode } from "@/lib/totp";
import {
  checkLoginRateLimit,
  clearLoginAttempts,
  recordFailedLoginAttempt,
} from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().trim().email("Ingresa un correo electrónico válido."),
  password: z.string().min(1, "Ingresa tu contraseña."),
  expectedAccess: z.enum(["recepcion", "administracion", "marketing"]).optional(),
  totpCode: z.string().optional(),
  next: z.string().optional(),
});

export interface LoginState {
  error: string | null;
  requiresTotp?: boolean;
}

function getSafeNextPath(nextPath: string | undefined): string {
  if (!nextPath) return "/panel";
  if (nextPath.startsWith("/panel")) return nextPath;
  return "/panel";
}

async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return hdrs.get("x-real-ip") ?? "local";
}

export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    expectedAccess: formData.get("expectedAccess") || undefined,
    totpCode: formData.get("totpCode") ?? undefined,
    next: formData.get("next") ?? undefined,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Datos de acceso inválidos.",
    };
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const clientIp = await getClientIp();
  const rateKey = `${clientIp}:${normalizedEmail}`;

  const limitCheck = checkLoginRateLimit(rateKey);
  if (!limitCheck.allowed) {
    const minutes = Math.max(1, Math.ceil(limitCheck.retryAfterSeconds / 60));
    return {
      error: `Demasiados intentos fallidos. Intenta nuevamente en ${minutes} minuto(s).`,
    };
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (!user || !user.active) {
    recordFailedLoginAttempt(rateKey);
    return { error: "Correo o contraseña incorrectos." };
  }

  const validPassword = await bcrypt.compare(
    parsed.data.password,
    user.passwordHash
  );
  if (!validPassword) {
    const afterFail = recordFailedLoginAttempt(rateKey);
    if (!afterFail.allowed) {
      return {
        error:
          "Has superado el límite de intentos. Espera 15 minutos antes de volver a intentar.",
      };
    }
    return { error: "Correo o contraseña incorrectos." };
  }

  if (parsed.data.expectedAccess === "recepcion" && user.role !== "recepcion") {
    return {
      error: `Esta cuenta es de ${user.role === "marketing" ? "Marketing" : "Administración"}. Elige la opción correcta.`,
    };
  }
  if (parsed.data.expectedAccess === "marketing" && user.role !== "marketing") {
    return {
      error: `Esta cuenta es de ${user.role === "recepcion" ? "Recepción" : "Administración"}. Elige la opción correcta.`,
    };
  }
  if (
    parsed.data.expectedAccess === "administracion" &&
    user.role !== "propietario"
  ) {
    return {
      error: `Esta cuenta es de ${user.role === "marketing" ? "Marketing" : "Recepción"}. Elige la opción correcta.`,
    };
  }

  if (user.role === "propietario" && user.totpEnabled && user.totpSecret) {
    const code = parsed.data.totpCode?.trim() ?? "";
    if (!code) {
      return { error: null, requiresTotp: true };
    }
    if (!verifyTotpCode(code, user.totpSecret)) {
      const afterFail = recordFailedLoginAttempt(rateKey);
      if (!afterFail.allowed) {
        return {
          error:
            "Has superado el límite de intentos. Espera 15 minutos antes de volver a intentar.",
          requiresTotp: true,
        };
      }
      return {
        error: "Código 2FA inválido. Verifica tu app autenticadora.",
        requiresTotp: true,
      };
    }
  }

  clearLoginAttempts(rateKey);

  await setSessionCookie({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  await db.insert(auditLog).values({
    userId: user.id,
    action: "login",
    entity: "users",
    entityId: user.id,
    detail: { role: user.role },
  });

  redirect(getSafeNextPath(parsed.data.next));
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}
