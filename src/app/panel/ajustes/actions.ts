"use server";

import { revalidatePath, updateTag } from "next/cache";
import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog, roomTypes, settings, userRoleEnum, users } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";
import { DEFAULT_HOSTEL_INFO } from "@/lib/public-constants";
import { PUBLIC_HOSTEL_CACHE_TAG } from "@/lib/public-data";

export interface AjustesFeedback {
  ok: boolean;
  message: string | null;
}

const kpiGoalsSchema = z.object({
  occupancyPct: z.coerce.number().min(1).max(100),
  digitalReservationsPct: z.coerce.number().min(1).max(100),
  waConversionPct: z.coerce.number().min(1).max(100),
  botResolvedPct: z.coerce.number().min(1).max(100),
  cancelNoShowMaxPct: z.coerce.number().min(1).max(100),
  repeatRatePct: z.coerce.number().min(1).max(100),
  optInContacts: z.coerce.number().int().min(1).max(10000),
});

export async function updateKpiGoalsAction(
  _prev: AjustesFeedback,
  formData: FormData
): Promise<AjustesFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);

    const parsed = kpiGoalsSchema.safeParse({
      occupancyPct: formData.get("occupancyPct"),
      digitalReservationsPct: formData.get("digitalReservationsPct"),
      waConversionPct: formData.get("waConversionPct"),
      botResolvedPct: formData.get("botResolvedPct"),
      cancelNoShowMaxPct: formData.get("cancelNoShowMaxPct"),
      repeatRatePct: formData.get("repeatRatePct"),
      optInContacts: formData.get("optInContacts"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: "Revisa que todas las metas tengan valores numéricos válidos.",
      };
    }

    await db
      .insert(settings)
      .values({ key: "kpi_goals", value: parsed.data })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value: parsed.data },
      });

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "actualizar_metas_kpi",
      entity: "settings",
      entityId: "kpi_goals",
      detail: parsed.data,
    });

    revalidatePath("/panel/ajustes");
    revalidatePath("/panel/kpi");
    return {
      ok: true,
      message: "Metas de KPI actualizadas. El semáforo de /panel/kpi ya refleja los nuevos valores.",
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    console.error("Error al actualizar metas KPI:", err);
    return { ok: false, message: "No se pudieron guardar las metas." };
  }
}

const hostelConfigSchema = z
  .object({
    name: z.string().trim().min(3),
    legalName: z.string().trim().max(160).optional().default(""),
    slogan: z.string().trim().min(3),
    address: z.string().trim().min(5),
    fiscalAddress: z.string().trim().max(200).optional().default(""),
    phone: z.string().trim().min(6),
    email: z.string().trim().max(120).optional().default(""),
    ruc: z.string().trim().max(20).optional().default(""),
    lat: z.string().trim().optional().default(""),
    lng: z.string().trim().optional().default(""),
    checkInTime: z.string().trim().max(20).optional().default(""),
    checkOutTime: z.string().trim().max(20).optional().default(""),
    freeCancellationHours: z.coerce.number().int().min(0).max(168),
    matPrice: z.coerce.number().positive(),
    dobPrice: z.coerce.number().positive(),
    depositRuleType: z
      .enum(["first_night", "fixed", "percent"])
      .optional()
      .default("first_night"),
    depositRuleValue: z.coerce.number().min(0).max(10000).optional().default(0),
    loyaltyEnabled: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    const hasLat = data.lat.length > 0;
    const hasLng = data.lng.length > 0;
    if (hasLat !== hasLng) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lat"],
        message: "Ingresa tanto latitud como longitud, o deja ambos vacíos.",
      });
      return;
    }
    if (hasLat && hasLng) {
      const latNum = Number(data.lat);
      const lngNum = Number(data.lng);
      if (!Number.isFinite(latNum) || latNum < -19 || latNum > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["lat"],
          message: "Latitud fuera de rango para Perú (-19 a 0).",
        });
      }
      if (!Number.isFinite(lngNum) || lngNum < -82 || lngNum > -68) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["lng"],
          message: "Longitud fuera de rango para Perú (-82 a -68).",
        });
      }
    }
  });

export async function updateHostelConfigAction(
  _prev: AjustesFeedback,
  formData: FormData
): Promise<AjustesFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);

    const parsed = hostelConfigSchema.safeParse({
      name: formData.get("name"),
      legalName: formData.get("legalName") ?? "",
      slogan: formData.get("slogan"),
      address: formData.get("address"),
      fiscalAddress: formData.get("fiscalAddress") ?? "",
      phone: formData.get("phone"),
      email: formData.get("email") ?? "",
      ruc: formData.get("ruc") ?? "",
      lat: formData.get("lat") ?? "",
      lng: formData.get("lng") ?? "",
      checkInTime: formData.get("checkInTime") ?? "",
      checkOutTime: formData.get("checkOutTime") ?? "",
      freeCancellationHours: formData.get("freeCancellationHours"),
      matPrice: formData.get("matPrice"),
      dobPrice: formData.get("dobPrice"),
      depositRuleType: formData.get("depositRuleType") ?? "first_night",
      depositRuleValue: formData.get("depositRuleValue") ?? 0,
      loyaltyEnabled: formData.get("loyaltyEnabled") === "on",
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: "Revisa los campos del hostal y tarifas.",
      };
    }

    await db.transaction(async (tx) => {
      const [existingInfoRow] = await tx
        .select()
        .from(settings)
        .where(eq(settings.key, "hostel_info"))
        .limit(1);

      const prevInfo =
        existingInfoRow &&
        typeof existingInfoRow.value === "object" &&
        existingInfoRow.value !== null
          ? (existingInfoRow.value as Record<string, unknown>)
          : {};

      const nextHostelInfo = {
        ...prevInfo,
        name: parsed.data.name,
        legalName: parsed.data.legalName,
        slogan: parsed.data.slogan,
        address: parsed.data.address,
        fiscalAddress: parsed.data.fiscalAddress,
        phone: parsed.data.phone,
        whatsappNumber:
          process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ??
          (typeof prevInfo.whatsappNumber === "string"
            ? prevInfo.whatsappNumber
            : DEFAULT_HOSTEL_INFO.whatsappNumber),
        email: parsed.data.email,
        ruc: parsed.data.ruc,
        lat: parsed.data.lat ? Number(parsed.data.lat) : null,
        lng: parsed.data.lng ? Number(parsed.data.lng) : null,
        referenceLandmark:
          typeof prevInfo.referenceLandmark === "string"
            ? prevInfo.referenceLandmark
            : DEFAULT_HOSTEL_INFO.reference,
      };

      await tx
        .insert(settings)
        .values({
          key: "hostel_info",
          value: nextHostelInfo,
        })
        .onConflictDoUpdate({
          target: settings.key,
          set: { value: nextHostelInfo },
        });

      await tx
        .insert(settings)
        .values({
          key: "policies",
          value: {
            checkInTime: parsed.data.checkInTime,
            checkOutTime: parsed.data.checkOutTime,
            freeCancellationHours: parsed.data.freeCancellationHours,
            depositNights: 1,
            holdMinutes: 15,
            receptionPayHoldHours: 2,
            depositRule: {
              type: parsed.data.depositRuleType,
              value: parsed.data.depositRuleValue,
            },
            loyaltyEnabled: parsed.data.loyaltyEnabled,
          },
        })
        .onConflictDoUpdate({
          target: settings.key,
          set: {
            value: {
              checkInTime: parsed.data.checkInTime,
              checkOutTime: parsed.data.checkOutTime,
              freeCancellationHours: parsed.data.freeCancellationHours,
              depositNights: 1,
              holdMinutes: 15,
              receptionPayHoldHours: 2,
              depositRule: {
                type: parsed.data.depositRuleType,
                value: parsed.data.depositRuleValue,
              },
              loyaltyEnabled: parsed.data.loyaltyEnabled,
            },
          },
        });

      await tx
        .update(roomTypes)
        .set({ basePrice: parsed.data.matPrice.toFixed(2) })
        .where(eq(roomTypes.code, "MAT"));

      await tx
        .update(roomTypes)
        .set({ basePrice: parsed.data.dobPrice.toFixed(2) })
        .where(eq(roomTypes.code, "DOB"));

      await tx.insert(auditLog).values({
        userId: session.userId,
        action: "actualizar_ajustes_hostal",
        entity: "settings",
        entityId: "hostel_info",
        detail: parsed.data,
      });
    });

    updateTag(PUBLIC_HOSTEL_CACHE_TAG);
    revalidatePath("/");
    revalidatePath("/habitaciones");
    revalidatePath("/ubicacion");
    revalidatePath("/legal/terminos");
    revalidatePath("/panel/ajustes");
    revalidatePath("/reservar");
    revalidatePath("/panel/reservas/nueva");
    return {
      ok: true,
      message: "Datos del hostal, horarios y tarifas actualizados.",
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    console.error("Error al guardar ajustes:", err);
    return { ok: false, message: "No se pudieron guardar los ajustes." };
  }
}

const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Ingresa el nombre completo (mínimo 2 caracteres).")
    .max(100),
  email: z
    .string()
    .trim()
    .email("Ingresa un correo electrónico válido.")
    .transform((v) => v.toLowerCase()),
  role: z.enum(userRoleEnum.enumValues),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres.")
    .max(100),
});

export async function createUserAction(
  _prev: AjustesFeedback,
  formData: FormData
): Promise<AjustesFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);

    const parsed = createUserSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      role: formData.get("role"),
      password: formData.get("password"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message:
          parsed.error.issues[0]?.message ?? "Revisa los datos del usuario.",
      };
    }

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, parsed.data.email))
      .limit(1);

    if (existing) {
      return {
        ok: false,
        message: "Ya existe un usuario registrado con ese correo.",
      };
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    const [created] = await db
      .insert(users)
      .values({
        name: parsed.data.name,
        email: parsed.data.email,
        role: parsed.data.role,
        passwordHash,
        active: true,
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
      });

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "crear_usuario",
      entity: "users",
      entityId: created.id,
      detail: {
        name: created.name,
        email: created.email,
        role: created.role,
      },
    });

    revalidatePath("/panel/ajustes");
    return {
      ok: true,
      message: `Usuario ${created.name} (${created.role}) creado correctamente.`,
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    console.error("Error al crear usuario:", err);
    return { ok: false, message: "No se pudo crear el usuario." };
  }
}

const toggleUserSchema = z.object({
  userId: z.string().uuid("Usuario inválido."),
  nextActive: z.enum(["true", "false"]).transform((v) => v === "true"),
});

export async function toggleUserActiveAction(
  _prev: AjustesFeedback,
  formData: FormData
): Promise<AjustesFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);

    const parsed = toggleUserSchema.safeParse({
      userId: formData.get("userId"),
      nextActive: formData.get("nextActive"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Solicitud inválida.",
      };
    }

    if (parsed.data.userId === session.userId && !parsed.data.nextActive) {
      return {
        ok: false,
        message: "No puedes desactivar tu propia cuenta mientras tienes sesión iniciada.",
      };
    }

    const [target] = await db
      .select({
        id: users.id,
        email: users.email,
        role: users.role,
        active: users.active,
      })
      .from(users)
      .where(eq(users.id, parsed.data.userId))
      .limit(1);

    if (!target) {
      return { ok: false, message: "Usuario no encontrado." };
    }

    if (target.role === "propietario" && !parsed.data.nextActive) {
      const activeOwners = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.role, "propietario"), eq(users.active, true)));

      if (activeOwners.length <= 1) {
        return {
          ok: false,
          message: "Debe quedar al menos un propietario activo en el sistema.",
        };
      }
    }

    await db
      .update(users)
      .set({ active: parsed.data.nextActive })
      .where(eq(users.id, target.id));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: parsed.data.nextActive ? "activar_usuario" : "desactivar_usuario",
      entity: "users",
      entityId: target.id,
      detail: {
        email: target.email,
        active: parsed.data.nextActive,
      },
    });

    revalidatePath("/panel/ajustes");
    return {
      ok: true,
      message: parsed.data.nextActive
        ? `Usuario ${target.email} activado.`
        : `Usuario ${target.email} desactivado.`,
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    console.error("Error al actualizar estado de usuario:", err);
    return {
      ok: false,
      message: "No se pudo actualizar el estado del usuario.",
    };
  }
}

const changePasswordSchema = z.object({
  userId: z.string().uuid("Usuario inválido."),
  newPassword: z
    .string()
    .min(8, "La nueva contraseña debe tener al menos 8 caracteres.")
    .max(100),
});

export async function changeUserPasswordAction(
  _prev: AjustesFeedback,
  formData: FormData
): Promise<AjustesFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);

    const parsed = changePasswordSchema.safeParse({
      userId: formData.get("userId"),
      newPassword: formData.get("newPassword"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message:
          parsed.error.issues[0]?.message ?? "Revisa la nueva contraseña.",
      };
    }

    const [target] = await db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(eq(users.id, parsed.data.userId))
      .limit(1);

    if (!target) {
      return { ok: false, message: "Usuario no encontrado." };
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);

    await db
      .update(users)
      .set({ passwordHash })
      .where(eq(users.id, target.id));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "cambiar_contrasena_usuario",
      entity: "users",
      entityId: target.id,
      detail: { email: target.email },
    });

    revalidatePath("/panel/ajustes");
    return {
      ok: true,
      message: `Contraseña actualizada para ${target.email}.`,
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    console.error("Error al cambiar contraseña:", err);
    return { ok: false, message: "No se pudo cambiar la contraseña." };
  }
}
