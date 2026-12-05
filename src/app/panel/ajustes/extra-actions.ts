"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog, settings } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";
import { PUBLIC_HOSTEL_CACHE_TAG } from "@/lib/public-data";
import { PUBLIC_STORE_CACHE_TAG } from "@/lib/store";

export interface ExtraSettingsResult {
  ok: boolean;
  message: string | null;
}

const barScheduleSchema = z.object({
  openTime: z.string().regex(/^\d{2}:\d{2}$/, "Formato HH:MM inválido."),
  closeTime: z.string().regex(/^\d{2}:\d{2}$/, "Formato HH:MM inválido."),
  enabled: z.boolean(),
});

export async function updateBarScheduleAction(
  _prev: ExtraSettingsResult,
  formData: FormData
): Promise<ExtraSettingsResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);
    const parsed = barScheduleSchema.safeParse({
      openTime: formData.get("openTime"),
      closeTime: formData.get("closeTime"),
      enabled: formData.get("enabled") === "on",
    });
    if (!parsed.success) {
      return { ok: false, message: "Horario de bar inválido." };
    }

    await db
      .insert(settings)
      .values({ key: "bar_schedule", value: parsed.data })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value: parsed.data },
      });

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "actualizar_horario_bar",
      entity: "settings",
      entityId: "bar_schedule",
      detail: parsed.data,
    });

    updateTag(PUBLIC_STORE_CACHE_TAG);
    revalidatePath("/bar-y-tienda");
    revalidatePath("/panel/ajustes");
    return { ok: true, message: "Horario de Bar y tienda actualizado." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo guardar el horario del bar." };
  }
}

export async function updateHolidaysAction(
  _prev: ExtraSettingsResult,
  formData: FormData
): Promise<ExtraSettingsResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);
    const raw = String(formData.get("holidays") ?? "");
    const list = raw
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));

    await db
      .insert(settings)
      .values({ key: "national_holidays", value: list })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value: list },
      });

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "actualizar_feriados",
      entity: "settings",
      entityId: "national_holidays",
      detail: { count: list.length },
    });

    revalidatePath("/panel/reclamaciones");
    revalidatePath("/panel/ajustes");
    return {
      ok: true,
      message: `Feriados actualizados (${list.length} fecha(s) válida(s)).`,
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo guardar los feriados." };
  }
}

export async function updateCampaignVariantsAction(
  _prev: ExtraSettingsResult,
  formData: FormData
): Promise<ExtraSettingsResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);
    const keys = ["cochera", "fiestas", "parejas"] as const;
    const payload: Record<string, { title: string; subtitle: string; image: string }> = {};
    for (const k of keys) {
      const title = String(formData.get(`${k}_title`) ?? "").trim();
      const subtitle = String(formData.get(`${k}_subtitle`) ?? "").trim();
      const image = String(formData.get(`${k}_image`) ?? "/fotos/hero-hostal.jpg").trim();
      if (title && subtitle) {
        payload[k] = { title, subtitle, image };
      }
    }

    await db
      .insert(settings)
      .values({ key: "campaign_variants", value: payload })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value: payload },
      });

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "actualizar_campanas",
      entity: "settings",
      entityId: "campaign_variants",
      detail: { keys: Object.keys(payload) },
    });

    updateTag(PUBLIC_HOSTEL_CACHE_TAG);
    revalidatePath("/");
    revalidatePath("/panel/ajustes");
    return { ok: true, message: "Variantes de campaña actualizadas." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudieron guardar las campañas." };
  }
}

export async function updatePaymentSettingsAction(
  _prev: ExtraSettingsResult,
  formData: FormData
): Promise<ExtraSettingsResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);

    const cancellationPolicy = String(
      formData.get("cancellationPolicy") ?? ""
    ).trim();
    const unpaidCutoffTime = String(
      formData.get("unpaidCutoffTime") ?? "18:00"
    ).trim();
    const ownerWhatsapp = String(formData.get("ownerWhatsapp") ?? "").trim();
    const depositNights = Math.max(
      1,
      Number.parseInt(String(formData.get("depositNights") ?? "1"), 10) || 1
    );

    if (cancellationPolicy.length < 5) {
      return {
        ok: false,
        message: "Ingresa el texto de política de cancelación.",
      };
    }

    const payload = {
      cancellationPolicy,
      unpaidCutoffTime,
      ownerWhatsapp,
      depositNights,
    };

    await db
      .insert(settings)
      .values({ key: "payment_settings", value: payload })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value: payload },
      });

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "actualizar_ajustes_pagos",
      entity: "settings",
      entityId: "payment_settings",
      detail: { unpaidCutoffTime, depositNights, hasOwnerWa: Boolean(ownerWhatsapp) },
    });

    revalidatePath("/reservar");
    revalidatePath("/panel/pagos-por-verificar");
    revalidatePath("/panel/ajustes");
    return { ok: true, message: "Ajustes de pagos actualizados." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudieron guardar los ajustes de pagos." };
  }
}
