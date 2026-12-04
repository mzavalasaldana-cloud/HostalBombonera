"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { auditLog, users } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";
import {
  buildTotpUri,
  generateTotpQrDataUrl,
  generateTotpSecret,
  verifyTotpCode,
} from "@/lib/totp";

export interface TotpSetupPayload {
  ok: boolean;
  message: string | null;
  secret?: string;
  qrDataUrl?: string;
}

export async function startTotpSetupAction(): Promise<TotpSetupPayload> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);

    const secret = generateTotpSecret();
    const uri = buildTotpUri(session.email, secret);
    const qrDataUrl = await generateTotpQrDataUrl(uri);

    await db
      .update(users)
      .set({ totpSecret: secret, totpEnabled: false })
      .where(eq(users.id, session.userId));

    return {
      ok: true,
      message:
        "Escanea el código QR con tu app autenticadora y confirma con un código de 6 dígitos.",
      secret,
      qrDataUrl,
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return {
      ok: false,
      message: "No se pudo iniciar la configuración de 2FA.",
    };
  }
}

export async function enableTotpAction(
  code: string
): Promise<{ ok: boolean; message: string }> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);

    if (!user || !user.totpSecret) {
      return {
        ok: false,
        message: "Primero genera el código QR de configuración.",
      };
    }

    if (!verifyTotpCode(code, user.totpSecret)) {
      return {
        ok: false,
        message: "Código inválido. Verifica la hora de tu dispositivo e intenta de nuevo.",
      };
    }

    await db
      .update(users)
      .set({ totpEnabled: true })
      .where(eq(users.id, session.userId));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "activar_2fa_totp",
      entity: "users",
      entityId: session.userId,
      detail: { email: session.email },
    });

    revalidatePath("/panel/ajustes");
    return {
      ok: true,
      message: "Autenticación de dos factores (2FA) activada correctamente.",
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo activar el 2FA." };
  }
}

export async function disableTotpAction(
  code: string
): Promise<{ ok: boolean; message: string }> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);

    if (!user || !user.totpEnabled || !user.totpSecret) {
      return { ok: false, message: "El 2FA ya está desactivado." };
    }

    if (!verifyTotpCode(code, user.totpSecret)) {
      return {
        ok: false,
        message: "Ingresa un código 2FA válido para desactivar la protección.",
      };
    }

    await db
      .update(users)
      .set({ totpEnabled: false, totpSecret: null })
      .where(eq(users.id, session.userId));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "desactivar_2fa_totp",
      entity: "users",
      entityId: session.userId,
      detail: { email: session.email },
    });

    revalidatePath("/panel/ajustes");
    return { ok: true, message: "2FA desactivado correctamente." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo desactivar el 2FA." };
  }
}
