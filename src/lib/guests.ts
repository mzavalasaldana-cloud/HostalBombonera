import { and, desc, eq, isNull, ne } from "drizzle-orm";
import { db, type Database } from "@/lib/db";
import {
  auditLog,
  benefits,
  consents,
  guests,
  reservations,
  waConversations,
  type Channel,
  type DocType,
  type GuestSegment,
} from "@/db/schema";
import { roundMoney, toNumber } from "@/lib/money";
import { validateDocumentNumber } from "@/lib/reservations";

export class GuestRuleError extends Error {
  readonly code:
    | "NOT_FOUND"
    | "DUPLICATE_PHONE"
    | "INVALID_DOCUMENT"
    | "INVALID_PHONE"
    | "MERGE_CONFLICT";
  readonly existingGuestId?: string;

  constructor(
    code: GuestRuleError["code"],
    message: string,
    existingGuestId?: string
  ) {
    super(message);
    this.name = "GuestRuleError";
    this.code = code;
    this.existingGuestId = existingGuestId;
  }
}

/**
 * Normaliza un celular peruano o internacional a formato E.164 (ej. +51906849277).
 */
export function normalizePhoneE164(
  rawPhone: string | null | undefined
): string | null {
  if (!rawPhone) return null;
  const trimmed = rawPhone.trim();
  if (!trimmed) return null;

  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 0) return null;

  // Celular peruano de 9 dígitos (empieza con 9)
  if (!hasPlus && digits.length === 9 && digits.startsWith("9")) {
    return `+51${digits}`;
  }
  // Número peruano con código 51 sin +
  if (!hasPlus && digits.length === 11 && digits.startsWith("51")) {
    return `+${digits}`;
  }
  return `+${digits}`;
}

export function isValidPhoneE164(phone: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(phone);
}

/**
 * Construye enlace wa.me con mensaje prellenado en español peruano.
 */
export function buildWhatsAppChatUrl(
  phone: string | null | undefined,
  guestFirstName?: string
): string | null {
  const normalized = normalizePhoneE164(phone);
  if (!normalized) return null;
  const digits = normalized.replace(/\D/g, "");
  const greetingName = guestFirstName ? ` ${guestFirstName}` : "";
  const message = `Hola${greetingName}, te saludamos del Hostal La Bombonera (Chepén). ¿En qué podemos ayudarte?`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export interface ConsentRecordLike {
  purpose: "reserva" | "promociones";
  granted: boolean;
  revokedAt: Date | null;
}

/**
 * Determina si un huésped tiene consentimiento vigente para promociones (Ley N.° 29733).
 */
export function hasActivePromoConsent(
  guestConsents: readonly ConsentRecordLike[]
): boolean {
  return guestConsents.some(
    (c) =>
      c.purpose === "promociones" && c.granted === true && c.revokedAt === null
  );
}

/**
 * Regla 7 (SPEC §6): Descuento de 1 noche por beneficio `noche_descuento`.
 */
export function applyNightDiscountBenefit(params: {
  total: number | string;
  nightlyRate: number | string;
}): {
  discount: number;
  finalTotal: number;
} {
  const totalNum = roundMoney(toNumber(params.total));
  const rateNum = roundMoney(toNumber(params.nightlyRate));
  const discount = roundMoney(Math.min(totalNum, Math.max(0, rateNum)));
  const finalTotal = roundMoney(Math.max(0, totalNum - discount));
  return { discount, finalTotal };
}

/**
 * Escapa un campo para exportación CSV segura.
 */
export function escapeCsvField(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function createGuestProfile(
  input: {
    firstName: string;
    lastName: string;
    phone?: string | null;
    email?: string | null;
    docType?: DocType | null;
    docNumber?: string | null;
    segment: GuestSegment;
    sourceChannel: Channel;
    promoOptIn?: boolean;
    userId: string;
  },
  database: Database = db
) {
  const normalizedPhone = normalizePhoneE164(input.phone);
  if (input.phone?.trim() && (!normalizedPhone || !isValidPhoneE164(normalizedPhone))) {
    throw new GuestRuleError(
      "INVALID_PHONE",
      "El número de celular debe tener formato válido (ej. 906849277 o +51906849277)."
    );
  }

  if (input.docType && input.docNumber?.trim()) {
    if (!validateDocumentNumber(input.docType, input.docNumber)) {
      throw new GuestRuleError(
        "INVALID_DOCUMENT",
        input.docType === "DNI"
          ? "El DNI debe tener exactamente 8 dígitos numéricos."
          : "El documento debe tener entre 6 y 15 caracteres alfanuméricos."
      );
    }
  }

  return database.transaction(async (tx) => {
    if (normalizedPhone) {
      const [existing] = await tx
        .select({
          id: guests.id,
          firstName: guests.firstName,
          lastName: guests.lastName,
        })
        .from(guests)
        .where(eq(guests.phone, normalizedPhone))
        .limit(1);

      if (existing) {
        throw new GuestRuleError(
          "DUPLICATE_PHONE",
          `Ya existe un huésped registrado con el celular ${normalizedPhone}: ${existing.firstName} ${existing.lastName}.`,
          existing.id
        );
      }
    }

    const [created] = await tx
      .insert(guests)
      .values({
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        phone: normalizedPhone,
        email: input.email?.trim() || null,
        docType: input.docType ?? null,
        docNumber: input.docNumber?.trim().toUpperCase() || null,
        segment: input.segment,
        sourceChannel: input.sourceChannel,
      })
      .returning();

    if (input.promoOptIn) {
      await tx.insert(consents).values({
        guestId: created.id,
        purpose: "promociones",
        granted: true,
        medium: "recepcion",
      });
    }

    await tx.insert(auditLog).values({
      userId: input.userId,
      action: "crear_huesped",
      entity: "guests",
      entityId: created.id,
      detail: {
        phone: normalizedPhone,
        promoOptIn: Boolean(input.promoOptIn),
      },
    });

    return created;
  });
}

export async function updateGuestProfile(
  input: {
    guestId: string;
    firstName: string;
    lastName: string;
    phone?: string | null;
    email?: string | null;
    docType?: DocType | null;
    docNumber?: string | null;
    segment: GuestSegment;
    sourceChannel: Channel;
    userId: string;
  },
  database: Database = db
) {
  const normalizedPhone = normalizePhoneE164(input.phone);
  if (input.phone?.trim() && (!normalizedPhone || !isValidPhoneE164(normalizedPhone))) {
    throw new GuestRuleError(
      "INVALID_PHONE",
      "El número de celular debe tener formato válido (ej. 906849277 o +51906849277)."
    );
  }

  if (input.docType && input.docNumber?.trim()) {
    if (!validateDocumentNumber(input.docType, input.docNumber)) {
      throw new GuestRuleError(
        "INVALID_DOCUMENT",
        input.docType === "DNI"
          ? "El DNI debe tener exactamente 8 dígitos numéricos."
          : "El documento debe tener entre 6 y 15 caracteres alfanuméricos."
      );
    }
  }

  return database.transaction(async (tx) => {
    const [existingGuest] = await tx
      .select()
      .from(guests)
      .where(eq(guests.id, input.guestId))
      .limit(1);

    if (!existingGuest) {
      throw new GuestRuleError("NOT_FOUND", "Huésped no encontrado.");
    }

    if (normalizedPhone) {
      const [conflict] = await tx
        .select({
          id: guests.id,
          firstName: guests.firstName,
          lastName: guests.lastName,
        })
        .from(guests)
        .where(
          and(
            eq(guests.phone, normalizedPhone),
            ne(guests.id, input.guestId)
          )
        )
        .limit(1);

      if (conflict) {
        throw new GuestRuleError(
          "DUPLICATE_PHONE",
          `El celular ${normalizedPhone} ya pertenece a ${conflict.firstName} ${conflict.lastName}.`,
          conflict.id
        );
      }
    }

    const [updated] = await tx
      .update(guests)
      .set({
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        phone: normalizedPhone,
        email: input.email?.trim() || null,
        docType: input.docType ?? null,
        docNumber: input.docNumber?.trim().toUpperCase() || null,
        segment: input.segment,
        sourceChannel: input.sourceChannel,
      })
      .where(eq(guests.id, input.guestId))
      .returning();

    await tx.insert(auditLog).values({
      userId: input.userId,
      action: "editar_huesped",
      entity: "guests",
      entityId: input.guestId,
      detail: {
        phone: normalizedPhone,
        segment: input.segment,
      },
    });

    return updated;
  });
}

export async function grantPromotionalConsent(
  params: {
    guestId: string;
    medium?: "web" | "whatsapp" | "recepcion";
    userId: string;
  },
  database: Database = db
) {
  return database.transaction(async (tx) => {
    const [guest] = await tx
      .select({ id: guests.id })
      .from(guests)
      .where(eq(guests.id, params.guestId))
      .limit(1);

    if (!guest) {
      throw new GuestRuleError("NOT_FOUND", "Huésped no encontrado.");
    }

    const activeExisting = await tx
      .select({ id: consents.id })
      .from(consents)
      .where(
        and(
          eq(consents.guestId, params.guestId),
          eq(consents.purpose, "promociones"),
          eq(consents.granted, true),
          isNull(consents.revokedAt)
        )
      );

    if (activeExisting.length > 0) {
      return activeExisting[0];
    }

    const [created] = await tx
      .insert(consents)
      .values({
        guestId: params.guestId,
        purpose: "promociones",
        granted: true,
        medium: params.medium ?? "recepcion",
      })
      .returning();

    await tx.insert(auditLog).values({
      userId: params.userId,
      action: "otorgar_consentimiento_promociones",
      entity: "consents",
      entityId: created.id,
      detail: {
        guestId: params.guestId,
        medium: params.medium ?? "recepcion",
      },
    });

    return created;
  });
}

export async function revokePromotionalConsent(
  params: {
    guestId: string;
    userId: string | null;
    reason?: string;
  },
  database: Database = db
): Promise<number> {
  return database.transaction(async (tx) => {
    const now = new Date();
    const updated = await tx
      .update(consents)
      .set({
        granted: false,
        revokedAt: now,
      })
      .where(
        and(
          eq(consents.guestId, params.guestId),
          eq(consents.purpose, "promociones"),
          eq(consents.granted, true),
          isNull(consents.revokedAt)
        )
      )
      .returning({ id: consents.id });

    if (updated.length > 0) {
      await tx.insert(auditLog).values({
        userId: params.userId,
        action: "revocar_consentimiento_promociones",
        entity: "guests",
        entityId: params.guestId,
        detail: {
          revokedCount: updated.length,
          reason: params.reason ?? "solicitud_huesped",
        },
      });
    }

    return updated.length;
  });
}

/**
 * Fusiona un huésped duplicado dentro de un huésped principal (exclusivo propietario).
 */
export async function mergeDuplicateGuests(
  params: {
    primaryGuestId: string;
    duplicateGuestId: string;
    userId: string;
  },
  database: Database = db
) {
  if (params.primaryGuestId === params.duplicateGuestId) {
    throw new GuestRuleError(
      "MERGE_CONFLICT",
      "Debes seleccionar dos huéspedes distintos para fusionar."
    );
  }

  return database.transaction(async (tx) => {
    const [primary] = await tx
      .select()
      .from(guests)
      .where(eq(guests.id, params.primaryGuestId))
      .limit(1);

    const [duplicate] = await tx
      .select()
      .from(guests)
      .where(eq(guests.id, params.duplicateGuestId))
      .limit(1);

    if (!primary || !duplicate) {
      throw new GuestRuleError(
        "NOT_FOUND",
        "Uno de los huéspedes seleccionados no existe."
      );
    }

    // Mover historial relacionado al huésped principal
    await tx
      .update(reservations)
      .set({ guestId: primary.id })
      .where(eq(reservations.guestId, duplicate.id));

    await tx
      .update(consents)
      .set({ guestId: primary.id })
      .where(eq(consents.guestId, duplicate.id));

    await tx
      .update(benefits)
      .set({ guestId: primary.id })
      .where(eq(benefits.guestId, duplicate.id));

    await tx
      .update(waConversations)
      .set({ guestId: primary.id })
      .where(eq(waConversations.guestId, duplicate.id));

    const mergedPhone = primary.phone ?? duplicate.phone;
    const mergedEmail = primary.email ?? duplicate.email;
    const mergedDocType = primary.docType ?? duplicate.docType;
    const mergedDocNumber = primary.docNumber ?? duplicate.docNumber;
    const combinedStays = primary.staysCount + duplicate.staysCount;
    const becomesFrequent = combinedStays >= 5;

    // Liberar el teléfono en el registro duplicado antes de actualizar el principal
    if (duplicate.phone) {
      await tx
        .update(guests)
        .set({ phone: null })
        .where(eq(guests.id, duplicate.id));
    }

    const [updatedPrimary] = await tx
      .update(guests)
      .set({
        phone: mergedPhone,
        email: mergedEmail,
        docType: mergedDocType,
        docNumber: mergedDocNumber,
        staysCount: combinedStays,
        isFrequent: becomesFrequent,
      })
      .where(eq(guests.id, primary.id))
      .returning();

    // Si cruzó a 5 estancias tras fusionar y no tenía beneficio, otorgar uno
    if (
      primary.staysCount < 5 &&
      duplicate.staysCount < 5 &&
      combinedStays >= 5
    ) {
      const existingBenefits = await tx
        .select({ id: benefits.id })
        .from(benefits)
        .where(eq(benefits.guestId, primary.id))
        .limit(1);

      if (existingBenefits.length === 0) {
        await tx.insert(benefits).values({
          guestId: primary.id,
          type: "noche_descuento",
        });
      }
    }

    await tx.delete(guests).where(eq(guests.id, duplicate.id));

    await tx.insert(auditLog).values({
      userId: params.userId,
      action: "fusionar_huespedes",
      entity: "guests",
      entityId: primary.id,
      detail: {
        primaryGuestId: primary.id,
        deletedDuplicateId: duplicate.id,
        duplicateName: `${duplicate.firstName} ${duplicate.lastName}`,
        combinedStays,
      },
    });

    return updatedPrimary;
  });
}

/**
 * Obtiene huéspedes con consentimiento de promociones vigente para Lista de Difusión y CSV.
 */
export async function getBroadcastEligibleGuests(database: Database = db) {
  const rows = await database
    .select({
      guestId: guests.id,
      firstName: guests.firstName,
      lastName: guests.lastName,
      phone: guests.phone,
      segment: guests.segment,
      sourceChannel: guests.sourceChannel,
      isFrequent: guests.isFrequent,
      staysCount: guests.staysCount,
      grantedAt: consents.grantedAt,
      medium: consents.medium,
    })
    .from(consents)
    .innerJoin(guests, eq(consents.guestId, guests.id))
    .where(
      and(
        eq(consents.purpose, "promociones"),
        eq(consents.granted, true),
        isNull(consents.revokedAt)
      )
    )
    .orderBy(desc(consents.grantedAt));

  // Deduplicar en caso de múltiples registros históricos vigentes por el mismo huésped
  const seen = new Set<string>();
  return rows.filter((row) => {
    if (seen.has(row.guestId)) return false;
    seen.add(row.guestId);
    return true;
  });
}
