"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog, roomTypes, settings } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";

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

const hostelConfigSchema = z.object({
  name: z.string().trim().min(3),
  slogan: z.string().trim().min(3),
  address: z.string().trim().min(5),
  phone: z.string().trim().min(6),
  checkInTime: z.string().trim().min(4),
  checkOutTime: z.string().trim().min(4),
  freeCancellationHours: z.coerce.number().int().min(0).max(168),
  matPrice: z.coerce.number().positive(),
  dobPrice: z.coerce.number().positive(),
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
      slogan: formData.get("slogan"),
      address: formData.get("address"),
      phone: formData.get("phone"),
      checkInTime: formData.get("checkInTime"),
      checkOutTime: formData.get("checkOutTime"),
      freeCancellationHours: formData.get("freeCancellationHours"),
      matPrice: formData.get("matPrice"),
      dobPrice: formData.get("dobPrice"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: "Revisa los campos del hostal y tarifas.",
      };
    }

    await db.transaction(async (tx) => {
      await tx
        .insert(settings)
        .values({
          key: "hostel_info",
          value: {
            name: parsed.data.name,
            slogan: parsed.data.slogan,
            address: parsed.data.address,
            phone: parsed.data.phone,
            whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "51906849277",
          },
        })
        .onConflictDoUpdate({
          target: settings.key,
          set: {
            value: {
              name: parsed.data.name,
              slogan: parsed.data.slogan,
              address: parsed.data.address,
              phone: parsed.data.phone,
              whatsappNumber:
                process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "51906849277",
            },
          },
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
