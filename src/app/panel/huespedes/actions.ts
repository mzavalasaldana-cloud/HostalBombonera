"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import {
  createGuestProfile,
  grantPromotionalConsent,
  GuestRuleError,
  mergeDuplicateGuests,
  revokePromotionalConsent,
  updateGuestProfile,
} from "@/lib/guests";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";

export interface GuestActionFeedback {
  ok: boolean;
  message: string | null;
  existingGuestId?: string;
}

function mapGuestActionError(err: unknown): GuestActionFeedback {
  if (err instanceof GuestRuleError) {
    return {
      ok: false,
      message: err.message,
      existingGuestId: err.existingGuestId,
    };
  }
  if (err instanceof PermissionError) {
    return { ok: false, message: err.message };
  }
  console.error("Error en acción de huéspedes:", err);
  return {
    ok: false,
    message: "Ocurrió un error inesperado al procesar el huésped.",
  };
}

function revalidateGuestPaths(guestId?: string): void {
  revalidatePath("/panel/huespedes");
  revalidatePath("/panel/huespedes/difusion");
  revalidatePath("/panel/huespedes/duplicados");
  revalidatePath("/panel/reservas/nueva");
  if (guestId) {
    revalidatePath(`/panel/huespedes/${guestId}`);
  }
}

const guestProfileSchema = z.object({
  firstName: z.string().trim().min(2, "Ingresa el nombre del huésped."),
  lastName: z.string().trim().min(2, "Ingresa el apellido del huésped."),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  email: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      "El correo electrónico no es válido."
    )
    .transform((v) => (v && v.length > 0 ? v : null)),
  docType: z
    .enum(["DNI", "CE", "PAS"])
    .optional()
    .or(z.literal("").transform(() => undefined)),
  docNumber: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  segment: z.enum(["pareja", "trabajo", "familia", "turismo", "otro"]),
  sourceChannel: z.enum([
    "web",
    "whatsapp",
    "recepcion",
    "telefono",
    "facebook",
    "instagram",
    "tiktok",
    "google",
    "booking",
    "otro",
  ]),
  promoOptIn: z.boolean().optional(),
});

export async function createGuestAction(
  _prev: GuestActionFeedback,
  formData: FormData
): Promise<GuestActionFeedback> {
  let createdId: string | null = null;
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const parsed = guestProfileSchema.safeParse({
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      phone: formData.get("phone") ?? undefined,
      email: formData.get("email") ?? undefined,
      docType: formData.get("docType") || undefined,
      docNumber: formData.get("docNumber") ?? undefined,
      segment: formData.get("segment") || "otro",
      sourceChannel: formData.get("sourceChannel") || "recepcion",
      promoOptIn: formData.get("promoOptIn") === "on",
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Revisa los datos ingresados.",
      };
    }

    const created = await createGuestProfile({
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      phone: parsed.data.phone,
      email: parsed.data.email,
      docType: parsed.data.docType ?? null,
      docNumber: parsed.data.docNumber,
      segment: parsed.data.segment,
      sourceChannel: parsed.data.sourceChannel,
      promoOptIn: parsed.data.promoOptIn,
      userId: session.userId,
    });

    createdId = created.id;
    revalidateGuestPaths(createdId);
  } catch (err) {
    return mapGuestActionError(err);
  }

  redirect(`/panel/huespedes/${createdId}?creado=1`);
}

export async function updateGuestAction(
  _prev: GuestActionFeedback,
  formData: FormData
): Promise<GuestActionFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const guestId = String(formData.get("guestId") ?? "");
    if (!z.string().uuid().safeParse(guestId).success) {
      return { ok: false, message: "Huésped inválido." };
    }

    const parsed = guestProfileSchema.safeParse({
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      phone: formData.get("phone") ?? undefined,
      email: formData.get("email") ?? undefined,
      docType: formData.get("docType") || undefined,
      docNumber: formData.get("docNumber") ?? undefined,
      segment: formData.get("segment") || "otro",
      sourceChannel: formData.get("sourceChannel") || "recepcion",
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Revisa los datos ingresados.",
      };
    }

    await updateGuestProfile({
      guestId,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      phone: parsed.data.phone,
      email: parsed.data.email,
      docType: parsed.data.docType ?? null,
      docNumber: parsed.data.docNumber,
      segment: parsed.data.segment,
      sourceChannel: parsed.data.sourceChannel,
      userId: session.userId,
    });

    revalidateGuestPaths(guestId);
    return {
      ok: true,
      message: "Datos del huésped actualizados correctamente.",
    };
  } catch (err) {
    return mapGuestActionError(err);
  }
}

export async function grantPromoConsentAction(
  _prev: GuestActionFeedback,
  formData: FormData
): Promise<GuestActionFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const guestId = String(formData.get("guestId") ?? "");
    if (!z.string().uuid().safeParse(guestId).success) {
      return { ok: false, message: "Huésped inválido." };
    }

    await grantPromotionalConsent({
      guestId,
      medium: "recepcion",
      userId: session.userId,
    });

    revalidateGuestPaths(guestId);
    return {
      ok: true,
      message: "Consentimiento de promociones registrado (Ley N.° 29733).",
    };
  } catch (err) {
    return mapGuestActionError(err);
  }
}

export async function revokePromoConsentAction(
  _prev: GuestActionFeedback,
  formData: FormData
): Promise<GuestActionFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const guestId = String(formData.get("guestId") ?? "");
    if (!z.string().uuid().safeParse(guestId).success) {
      return { ok: false, message: "Huésped inválido." };
    }

    const revokedCount = await revokePromotionalConsent({
      guestId,
      userId: session.userId,
      reason: "revocado_en_ficha",
    });

    revalidateGuestPaths(guestId);
    return {
      ok: true,
      message:
        revokedCount > 0
          ? "Consentimiento de promociones revocado. El huésped salió de la lista de difusión."
          : "El huésped no tenía consentimiento de promociones activo.",
    };
  } catch (err) {
    return mapGuestActionError(err);
  }
}

const mergeSchema = z.object({
  primaryGuestId: z.string().uuid("Selecciona el huésped principal."),
  duplicateGuestId: z.string().uuid("Selecciona el huésped duplicado."),
});

export async function mergeGuestsAction(
  _prev: GuestActionFeedback,
  formData: FormData
): Promise<GuestActionFeedback> {
  let primaryId = "";
  try {
    // Exclusivo propietario (Prompt 3 y SPEC §4)
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);

    const parsed = mergeSchema.safeParse({
      primaryGuestId: formData.get("primaryGuestId"),
      duplicateGuestId: formData.get("duplicateGuestId"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Selección inválida.",
      };
    }

    await mergeDuplicateGuests({
      primaryGuestId: parsed.data.primaryGuestId,
      duplicateGuestId: parsed.data.duplicateGuestId,
      userId: session.userId,
    });

    primaryId = parsed.data.primaryGuestId;
    revalidateGuestPaths(primaryId);
  } catch (err) {
    return mapGuestActionError(err);
  }

  redirect(`/panel/huespedes/${primaryId}?fusionado=1`);
}
