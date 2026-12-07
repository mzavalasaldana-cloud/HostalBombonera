import { and, eq, sql } from "drizzle-orm";
import { fromZonedTime } from "date-fns-tz";
import { db, type Database } from "@/lib/db";
import {
  auditLog,
  consents,
  giftVouchers,
  guests,
  packages,
  promoCodes,
  reservations,
  rooms,
  roomTypes,
} from "@/db/schema";
import {
  AvailabilityError,
  createReservationWithAssignment,
  getAvailabilityByRoomType,
} from "@/lib/availability";
import { addDaysISO, diffNights, LIMA_TIMEZONE, todayLimaISO } from "@/lib/dates";
import { isValidPhoneE164, normalizePhoneE164 } from "@/lib/guests";
import { matchesPhoneLast4 } from "@/lib/booking-access";
import { validatePromoCodeFromDb } from "@/lib/marketing";
import { roundMoney, toNumber } from "@/lib/money";
import { ReservationRuleError, validateRuc } from "@/lib/reservations";
import type { AbVariant, UtmParams } from "@/lib/utm";

export interface DateSuggestion {
  checkIn: string;
  checkOut: string;
  availableTypesCount: number;
}

/**
 * Sugiere fechas alternativas cercanas cuando no hay disponibilidad en las fechas solicitadas.
 */
export async function findAlternativeAvailableDates(
  params: {
    checkIn: string;
    checkOut: string;
    guestsCount: number;
  },
  database: Database = db
): Promise<DateSuggestion[]> {
  const nights = Math.max(1, diffNights(params.checkIn, params.checkOut));
  const offsets = [1, 2, 3, 5, 7];
  const suggestions: DateSuggestion[] = [];

  for (const offset of offsets) {
    if (suggestions.length >= 3) break;
    const altCheckIn = addDaysISO(params.checkIn, offset);
    const altCheckOut = addDaysISO(altCheckIn, nights);

    const availability = await getAvailabilityByRoomType(
      {
        checkIn: altCheckIn,
        checkOut: altCheckOut,
        guestsCount: params.guestsCount,
      },
      database
    );

    const openTypes = availability.filter((t) => t.availableCount > 0);
    if (openTypes.length > 0) {
      suggestions.push({
        checkIn: altCheckIn,
        checkOut: altCheckOut,
        availableTypesCount: openTypes.length,
      });
    }
  }

  return suggestions;
}

export interface CreateWebHoldInput {
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null;
  arrivalTime?: string | null;
  invoiceType: "boleta" | "factura";
  invoiceDni?: string | null;
  ruc?: string | null;
  invoiceBusinessName?: string | null;
  invoiceAddress?: string | null;
  acceptPrivacy: boolean;
  acceptPromotions: boolean;
  utm: UtmParams;
  firstUtm?: UtmParams | null;
  abVariant?: AbVariant | null;
  promoCode?: string | null;
  packageId?: string | null;
  giftVoucherCode?: string | null;
  depositRule?: { type?: string; value?: number };
}

/**
 * Reglas 1, 2, 3, 5, 8 y 9:
 * Crea una reserva web en `pendiente_pago` con bloqueo temporal de 15 min,
 * registra consentimientos Ley N.° 29733 y guarda canal `web` + UTM.
 */
export async function createWebReservationHold(
  input: CreateWebHoldInput,
  database: Database = db
) {
  if (!input.acceptPrivacy) {
    throw new ReservationRuleError(
      "VALIDATION_ERROR",
      "Debes aceptar la Política de Privacidad para continuar con tu reserva."
    );
  }

  const normalizedPhone = normalizePhoneE164(input.phone);
  if (!normalizedPhone || !isValidPhoneE164(normalizedPhone)) {
    throw new ReservationRuleError(
      "VALIDATION_ERROR",
      "Ingresa un número de celular válido (ej. 906849277 o +51906849277)."
    );
  }

  if (input.invoiceType === "factura") {
    if (!input.ruc || !validateRuc(input.ruc)) {
      throw new ReservationRuleError(
        "VALIDATION_ERROR",
        "Para factura electrónica debes ingresar un RUC válido de 11 dígitos (con dígito verificador)."
      );
    }
    if (!input.invoiceBusinessName?.trim()) {
      throw new ReservationRuleError(
        "VALIDATION_ERROR",
        "Ingresa la razón social para emitir la factura."
      );
    }
    if (!input.invoiceAddress?.trim()) {
      throw new ReservationRuleError(
        "VALIDATION_ERROR",
        "Ingresa la dirección fiscal para emitir la factura."
      );
    }
  } else if (input.invoiceDni?.trim() && !/^\d{8}$/.test(input.invoiceDni.trim())) {
    throw new ReservationRuleError(
      "VALIDATION_ERROR",
      "El DNI para boleta debe tener exactamente 8 dígitos."
    );
  }

  return database.transaction(async (tx) => {
    const txDb = tx as unknown as Database;

    let guestId: string;
    const [existingGuest] = await tx
      .select()
      .from(guests)
      .where(eq(guests.phone, normalizedPhone))
      .limit(1);

    if (existingGuest) {
      guestId = existingGuest.id;
      await tx
        .update(guests)
        .set({
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          email: input.email?.trim() || existingGuest.email,
        })
        .where(eq(guests.id, existingGuest.id));
    } else {
      const [createdGuest] = await tx
        .insert(guests)
        .values({
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          phone: normalizedPhone,
          email: input.email?.trim() || null,
          segment: "otro",
          sourceChannel: "web",
        })
        .returning();
      guestId = createdGuest.id;
    }

    // Consentimiento de reserva obligatorio y promociones opcional separado (SPEC §6.8)
    await tx.insert(consents).values({
      guestId,
      purpose: "reserva",
      granted: true,
      medium: "web",
    });

    if (input.acceptPromotions) {
      await tx.insert(consents).values({
        guestId,
        purpose: "promociones",
        granted: true,
        medium: "web",
      });
    }

    let createdResult;
    try {
      createdResult = await createReservationWithAssignment(
        {
          guestId,
          roomTypeId: input.roomTypeId,
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          adults: input.adults,
          children: input.children,
          channel: "web",
          status: "pendiente_pago",
          holdMinutes: 15,
          arrivalTime: input.arrivalTime?.trim() || null,
        },
        txDb
      );
    } catch (err) {
      if (err instanceof AvailabilityError && err.code === "NO_AVAILABILITY") {
        throw new ReservationRuleError(
          "ROOM_OCCUPIED",
          "Lo sentimos, la última habitación disponible acaba de ser reservada en este instante. Prueba con otra fecha o tipo de habitación."
        );
      }
      throw err;
    }

    let finalTotal = toNumber(createdResult.reservation.total);
    let appliedPromoId: string | null = null;
    let appliedPromoCode: string | null = null;
    let discountAmount = 0;
    let appliedPackageId: string | null = null;
    let appliedVoucherId: string | null = null;

    if (input.packageId) {
      const [pkg] = await tx
        .select()
        .from(packages)
        .where(
          and(
            eq(packages.id, input.packageId),
            eq(packages.active, true)
          )
        )
        .limit(1);
      if (pkg && pkg.roomTypeId === input.roomTypeId) {
        finalTotal = roundMoney(toNumber(pkg.packagePrice));
        appliedPackageId = pkg.id;
      }
    }

    if (input.promoCode && input.promoCode.trim()) {
      const promoCheck = await validatePromoCodeFromDb(
        input.promoCode,
        finalTotal,
        txDb
      );
      if (!promoCheck.ok) {
        throw new ReservationRuleError("VALIDATION_ERROR", promoCheck.reason);
      }
      appliedPromoId = promoCheck.promoCodeId;
      appliedPromoCode = promoCheck.code;
      discountAmount = promoCheck.discount;
      finalTotal = promoCheck.finalAmount;

      await tx
        .update(promoCodes)
        .set({ usesCount: sql`${promoCodes.usesCount} + 1` })
        .where(eq(promoCodes.id, promoCheck.promoCodeId));
    }

    if (input.giftVoucherCode && input.giftVoucherCode.trim()) {
      const vCode = input.giftVoucherCode.trim().toUpperCase();
      const today = todayLimaISO();
      const [voucher] = await tx
        .select()
        .from(giftVouchers)
        .where(eq(giftVouchers.code, vCode))
        .limit(1);
      if (!voucher || voucher.status !== "activo" || voucher.expiresAt < today) {
        throw new ReservationRuleError(
          "VALIDATION_ERROR",
          "El vale de regalo no es válido, está vencido o ya fue canjeado."
        );
      }
      const voucherCredit = Math.min(finalTotal, roundMoney(toNumber(voucher.amount)));
      discountAmount = roundMoney(discountAmount + voucherCredit);
      finalTotal = roundMoney(Math.max(0, finalTotal - voucherCredit));
      appliedVoucherId = voucher.id;

      await tx
        .update(giftVouchers)
        .set({
          status: "canjeado",
          redeemedReservationId: createdResult.reservation.id,
          redeemedAt: new Date(),
        })
        .where(eq(giftVouchers.id, voucher.id));
    }

    const computedDeposit = computeDepositAmount({
      rule: input.depositRule,
      nightlyRate: toNumber(createdResult.reservation.deposit),
      totalAmount: finalTotal,
    });
    const updatedDeposit = Math.min(finalTotal, computedDeposit);

    const [updatedReservation] = await tx
      .update(reservations)
      .set({
        total: finalTotal.toFixed(2),
        deposit: updatedDeposit.toFixed(2),
        utmSource: input.utm.utmSource,
        utmMedium: input.utm.utmMedium,
        utmCampaign: input.utm.utmCampaign,
        firstUtmJson: input.firstUtm
          ? {
              source: input.firstUtm.utmSource,
              medium: input.firstUtm.utmMedium,
              campaign: input.firstUtm.utmCampaign,
            }
          : null,
        abVariant: input.abVariant ?? null,
        promoCodeId: appliedPromoId,
        promoCode: appliedPromoCode,
        discountAmount: discountAmount.toFixed(2),
        packageId: appliedPackageId,
        giftVoucherId: appliedVoucherId,
        invoiceType: input.invoiceType,
        invoiceDni:
          input.invoiceType === "boleta" ? input.invoiceDni?.trim() || null : null,
        ruc: input.invoiceType === "factura" ? input.ruc?.trim() || null : null,
        invoiceBusinessName:
          input.invoiceType === "factura"
            ? input.invoiceBusinessName?.trim() || null
            : null,
        invoiceAddress:
          input.invoiceType === "factura"
            ? input.invoiceAddress?.trim() || null
            : null,
      })
      .where(eq(reservations.id, createdResult.reservation.id))
      .returning();

    await tx.insert(auditLog).values({
      userId: null,
      action: "crear_reserva_web",
      entity: "reservations",
      entityId: updatedReservation.id,
      detail: {
        code: updatedReservation.code,
        channel: "web",
        utm: input.utm,
        roomNumber: createdResult.room.number,
      },
    });

    return {
      reservation: updatedReservation,
      room: createdResult.room,
      quote: createdResult.quote,
    };
  });
}

/**
 * Regla 4 (SPEC §6): Calcula el vencimiento para "Pagar en recepción" = hora de llegada + 2 horas (America/Lima).
 */
export function computeReceptionHoldExpiry(
  checkInISO: string,
  arrivalTime: string,
  now: Date = new Date()
): Date {
  const match = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i.exec(arrivalTime.trim());
  let hour = 14;
  let minute = 0;
  if (match) {
    hour = Number.parseInt(match[1], 10);
    minute = match[2] ? Number.parseInt(match[2], 10) : 0;
    const meridiem = match[3]?.toLowerCase();
    if (meridiem === "pm" && hour < 12) hour += 12;
    if (meridiem === "am" && hour === 12) hour = 0;
    if (hour < 0 || hour > 23) hour = 14;
    if (minute < 0 || minute > 59) minute = 0;
  }
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  const arrivalUtc = fromZonedTime(
    `${checkInISO} ${hh}:${mm}:00`,
    LIMA_TIMEZONE
  );
  const twoHoursLater = new Date(arrivalUtc.getTime() + 2 * 60 * 60 * 1000);
  const minFuture = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  return twoHoursLater.getTime() > minFuture.getTime()
    ? twoHoursLater
    : minFuture;
}

/**
 * Al reportar pago Yape/Plin, extiende el hold a 24 h (o hasta el check-in si es antes).
 */
export function computeReportedPaymentHoldExpiry(
  checkInISO: string,
  now: Date = new Date(),
  checkInTime: string = "13:00"
): Date {
  const twentyFourHours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const match = /^(\d{1,2}):(\d{2})/.exec(checkInTime.trim());
  const hh = match ? match[1].padStart(2, "0") : "13";
  const mm = match ? match[2] : "00";

  const checkInStart = fromZonedTime(
    `${checkInISO} ${hh}:${mm}:00`,
    LIMA_TIMEZONE
  );

  if (checkInStart.getTime() > now.getTime()) {
    return checkInStart.getTime() < twentyFourHours.getTime()
      ? checkInStart
      : twentyFourHours;
  }

  const endOfCheckInDay = fromZonedTime(
    `${checkInISO} 23:59:59`,
    LIMA_TIMEZONE
  );
  if (endOfCheckInDay.getTime() > now.getTime()) {
    return endOfCheckInDay.getTime() < twentyFourHours.getTime()
      ? endOfCheckInDay
      : twentyFourHours;
  }

  return twentyFourHours;
}

/**
 * Verifica que los últimos 4 dígitos del celular coincidan con el huésped de la reserva.
 */
export async function verifyWebBookingPhoneLast4(
  code: string,
  phoneLast4: string,
  database: Database = db
): Promise<boolean> {
  const [row] = await database
    .select({ phone: guests.phone })
    .from(reservations)
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .where(eq(reservations.code, code.trim()))
    .limit(1);

  if (!row) return false;
  return matchesPhoneLast4(row.phone, phoneLast4);
}

/**
 * Paso 4 (SPEC §6.4):
 * - Yape/Plin simulado: botón "Ya pagué" extiende hold a 24 h (o check-in si es antes),
 *   marca `paymentReported = true` y deja la reserva en `pendiente_pago` para verificación.
 * - Pagar en recepción: exige hora de llegada y libera 2 h después de la hora indicada.
 */
export async function submitWebPaymentChoice(
  params: {
    code: string;
    mode: "yape_plin" | "recepcion";
    operationRef?: string | null;
    arrivalTime?: string | null;
    checkInTime?: string;
    now?: Date;
  },
  database: Database = db
) {
  const now = params.now ?? new Date();

  return database.transaction(async (tx) => {
    const [res] = await tx
      .select()
      .from(reservations)
      .where(and(eq(reservations.code, params.code)))
      .limit(1);

    if (!res) {
      throw new ReservationRuleError(
        "NOT_FOUND",
        "No encontramos esa reserva. Verifica el código e intenta de nuevo."
      );
    }

    if (res.status !== "pendiente_pago") {
      return res;
    }

    if (
      !res.paymentReported &&
      res.holdExpiresAt &&
      res.holdExpiresAt.getTime() <= now.getTime()
    ) {
      await tx
        .update(reservations)
        .set({ status: "cancelada", cancelledAt: now })
        .where(eq(reservations.id, res.id));
      throw new ReservationRuleError(
        "INVALID_STATUS",
        "El bloqueo temporal de 15 minutos venció. Inicia una nueva reserva para verificar disponibilidad."
      );
    }

    if (params.mode === "recepcion") {
      const arrival = params.arrivalTime?.trim() || res.arrivalTime?.trim() || "";
      if (arrival.length < 3) {
        throw new ReservationRuleError(
          "VALIDATION_ERROR",
          "Indica tu hora estimada de llegada para reservar con pago en recepción."
        );
      }

      const receptionHoldExpiry = computeReceptionHoldExpiry(
        res.checkIn,
        arrival,
        now
      );
      const note = `[Web: pago en recepción — llegada ${arrival}. Se libera si no llega 2 h después]`;
      const [updated] = await tx
        .update(reservations)
        .set({
          arrivalTime: arrival,
          holdExpiresAt: receptionHoldExpiry,
          notes: res.notes ? `${res.notes}\n${note}` : note,
        })
        .where(eq(reservations.id, res.id))
        .returning();

      await tx.insert(auditLog).values({
        userId: null,
        action: "web_pago_en_recepcion",
        entity: "reservations",
        entityId: res.id,
        detail: {
          code: res.code,
          arrivalTime: arrival,
          holdExpiresAt: receptionHoldExpiry.toISOString(),
        },
      });

      return updated;
    }

    const ref = params.operationRef?.trim() || "sin referencia";
    const reportedHoldExpiry = computeReportedPaymentHoldExpiry(
      res.checkIn,
      now,
      params.checkInTime ?? "13:00"
    );
    const note = `[Web: cliente reportó abono Yape/Plin (${ref}) — pendiente de verificar por recepción]`;
    const [updated] = await tx
      .update(reservations)
      .set({
        paymentReported: true,
        holdExpiresAt: reportedHoldExpiry,
        notes: res.notes ? `${res.notes}\n${note}` : note,
      })
      .where(eq(reservations.id, res.id))
      .returning();

    await tx.insert(auditLog).values({
      userId: null,
      action: "web_reporto_pago_yape_plin",
      entity: "reservations",
      entityId: res.id,
      detail: {
        code: res.code,
        reference: ref,
        holdExpiresAt: reportedHoldExpiry.toISOString(),
      },
    });

    return updated;
  });
}

export async function getHoldSummaryByCode(
  code: string,
  database: Database = db
) {
  const [row] = await database
    .select({
      code: reservations.code,
      status: reservations.status,
      paymentReported: reservations.paymentReported,
      paymentObservation: reservations.paymentObservation,
      checkIn: reservations.checkIn,
      checkOut: reservations.checkOut,
      nights: reservations.nights,
      adults: reservations.adults,
      children: reservations.children,
      total: reservations.total,
      deposit: reservations.deposit,
      arrivalTime: reservations.arrivalTime,
      holdExpiresAt: reservations.holdExpiresAt,
      roomNumber: rooms.number,
      roomTypeName: roomTypes.name,
      roomTypeCode: roomTypes.code,
      nightlyRate: roomTypes.basePrice,
    })
    .from(reservations)
    .innerJoin(rooms, eq(reservations.roomId, rooms.id))
    .innerJoin(roomTypes, eq(reservations.roomTypeId, roomTypes.id))
    .where(eq(reservations.code, code.trim()))
    .limit(1);

  if (!row) return null;

  const initialSecondsLeft = row.holdExpiresAt
    ? Math.max(
        0,
        Math.floor((row.holdExpiresAt.getTime() - Date.now()) / 1000)
      )
    : 0;

  return {
    code: row.code,
    status: row.status,
    paymentReported: row.paymentReported,
    paymentObservation: row.paymentObservation,
    checkIn: row.checkIn,
    checkOut: row.checkOut,
    nights: row.nights,
    adults: row.adults,
    children: row.children,
    nightlyRate: Number(row.nightlyRate),
    total: Number(row.total),
    deposit: Number(row.deposit),
    roomNumber: row.roomNumber,
    roomTypeName: row.roomTypeName,
    roomTypePhoto:
      row.roomTypeCode === "DOB"
        ? "/fotos/doble-1.jpg"
        : "/fotos/matrimonial-1.jpg",
    arrivalTime: row.arrivalTime,
    holdExpiresAtIso: row.holdExpiresAt
      ? row.holdExpiresAt.toISOString()
      : null,
    initialSecondsLeft,
  };
}

export function computeDepositAmount(params: {
  rule?: { type?: string; value?: number };
  nightlyRate: number;
  totalAmount: number;
}): number {
  const total = Math.max(0, Number(params.totalAmount.toFixed(2)));
  const nightly = Math.max(0, Number(params.nightlyRate.toFixed(2)));
  const type = params.rule?.type ?? "first_night";
  const val = Number(params.rule?.value ?? 0);

  if (type === "fixed" && Number.isFinite(val) && val > 0) {
    return Math.min(total, Number(val.toFixed(2)));
  }
  if (type === "percent" && Number.isFinite(val) && val > 0) {
    const pct = Math.min(100, val);
    return Math.min(total, Number(((total * pct) / 100).toFixed(2)));
  }
  return Math.min(total, nightly);
}
