import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { db, type Database } from "@/lib/db";
import {
  auditLog,
  benefits,
  consents,
  guests,
  payments,
  reservations,
  rooms,
  roomTypes,
  type Channel,
  type DocType,
  type GuestSegment,
  type PaymentMethod,
  type ReservationStatus,
  type RoomStatus,
} from "@/db/schema";
import {
  AvailabilityError,
  createReservationWithAssignment,
  isExclusionConstraintError,
} from "@/lib/availability";
import { formatMoney, roundMoney, toNumber } from "@/lib/money";
import { applyNightDiscountBenefit, normalizePhoneE164 } from "@/lib/guests";
import {
  issueSimulatedInvoiceForPayment,
  validateRucWithCheckDigit,
} from "@/lib/billing";

export class ReservationRuleError extends Error {
  readonly code:
    | "NOT_FOUND"
    | "INVALID_STATUS"
    | "BALANCE_PENDING"
    | "INVALID_DOCUMENT"
    | "ROOM_OCCUPIED"
    | "ROOM_MAINTENANCE"
    | "VALIDATION_ERROR";

  constructor(
    code: ReservationRuleError["code"],
    message: string
  ) {
    super(message);
    this.name = "ReservationRuleError";
    this.code = code;
  }
}

export function computeReservationBalance(
  total: number | string,
  paid: number | string
): number {
  const diff = roundMoney(toNumber(total) - toNumber(paid));
  return diff > 0 ? diff : 0;
}

export function validateDocumentNumber(
  docType: DocType,
  docNumber: string
): boolean {
  const trimmed = docNumber.trim();
  if (docType === "DNI") {
    return /^\d{8}$/.test(trimmed);
  }
  return /^[A-Za-z0-9-]{6,15}$/.test(trimmed);
}

export function validateRuc(ruc: string): boolean {
  return validateRucWithCheckDigit(ruc);
}

/**
 * Regla 7 (SPEC §6): Evalúa si procede el check-out con el saldo actual y un pago opcional en el acto.
 */
export function evaluateCheckOutSettlement(params: {
  status: ReservationStatus;
  total: number | string;
  paid: number | string;
  inlinePaymentAmount?: number;
}): {
  balanceBefore: number;
  paymentApplied: number;
  newPaid: number;
  balanceAfter: number;
} {
  if (params.status !== "en_casa") {
    throw new ReservationRuleError(
      "INVALID_STATUS",
      "Solo se puede hacer check-out a reservas que están en casa."
    );
  }

  const totalNum = roundMoney(toNumber(params.total));
  const paidNum = roundMoney(toNumber(params.paid));
  const balanceBefore = computeReservationBalance(totalNum, paidNum);

  if (balanceBefore === 0) {
    return {
      balanceBefore: 0,
      paymentApplied: 0,
      newPaid: paidNum,
      balanceAfter: 0,
    };
  }

  const inlineAmt = roundMoney(params.inlinePaymentAmount ?? 0);
  if (inlineAmt <= 0) {
    throw new ReservationRuleError(
      "BALANCE_PENDING",
      `No se puede hacer check-out con saldo pendiente (${formatMoney(balanceBefore)}). Registra el pago para completar el check-out.`
    );
  }

  if (inlineAmt < balanceBefore) {
    const remaining = roundMoney(balanceBefore - inlineAmt);
    throw new ReservationRuleError(
      "BALANCE_PENDING",
      `El pago (${formatMoney(inlineAmt)}) no cubre el saldo pendiente (${formatMoney(balanceBefore)}). Faltan ${formatMoney(remaining)}.`
    );
  }

  const newPaid = roundMoney(paidNum + inlineAmt);
  return {
    balanceBefore,
    paymentApplied: inlineAmt,
    newPaid,
    balanceAfter: computeReservationBalance(totalNum, newPaid),
  };
}

/**
 * Regla 7 (SPEC §6): Al llegar a 5 estancias, pasa a frecuente y gana 1 beneficio noche_descuento.
 */
export function computeNextLoyaltyState(currentStaysCount: number): {
  newStaysCount: number;
  isFrequent: boolean;
  shouldGrantDiscountBenefit: boolean;
} {
  const newStaysCount = currentStaysCount + 1;
  const isFrequent = newStaysCount >= 5;
  const shouldGrantDiscountBenefit = currentStaysCount < 5 && newStaysCount >= 5;
  return { newStaysCount, isFrequent, shouldGrantDiscountBenefit };
}

export interface CreatePanelReservationInput {
  existingGuestId?: string | null;
  applyBenefitId?: string | null;
  firstName: string;
  lastName: string;
  phone?: string | null;
  email?: string | null;
  docType?: DocType | null;
  docNumber?: string | null;
  segment?: GuestSegment;
  roomTypeId: string;
  preferredRoomId?: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  channel: Channel;
  invoiceType: "boleta" | "factura";
  ruc?: string | null;
  arrivalTime?: string | null;
  notes?: string | null;
  initialPayment?: {
    amount: number;
    method: PaymentMethod;
    reference?: string | null;
  } | null;
  userId: string;
}

export async function createPanelReservation(
  input: CreatePanelReservationInput,
  database: Database = db
) {
  if (input.invoiceType === "factura") {
    if (!input.ruc || !validateRuc(input.ruc)) {
      throw new ReservationRuleError(
        "VALIDATION_ERROR",
        "Para factura debes ingresar un RUC válido de 11 dígitos (inicia con 10 o 20)."
      );
    }
  }

  const normalizedPhone = normalizePhoneE164(input.phone);

  return database.transaction(async (tx) => {
    const txDb = tx as unknown as Database;

    let guestId: string;
    if (input.existingGuestId) {
      const [existingById] = await tx
        .select()
        .from(guests)
        .where(eq(guests.id, input.existingGuestId))
        .limit(1);

      if (!existingById) {
        throw new ReservationRuleError("NOT_FOUND", "El huésped seleccionado no existe.");
      }
      guestId = existingById.id;
    } else if (normalizedPhone) {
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
            docType: input.docType ?? existingGuest.docType,
            docNumber: input.docNumber?.trim() || existingGuest.docNumber,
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
            docType: input.docType ?? null,
            docNumber: input.docNumber?.trim() || null,
            segment: input.segment ?? "otro",
            sourceChannel: input.channel,
          })
          .returning();
        guestId = createdGuest.id;
      }
    } else {
      const [createdGuest] = await tx
        .insert(guests)
        .values({
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          phone: null,
          email: input.email?.trim() || null,
          docType: input.docType ?? null,
          docNumber: input.docNumber?.trim() || null,
          segment: input.segment ?? "otro",
          sourceChannel: input.channel,
        })
        .returning();
      guestId = createdGuest.id;
    }

    // Validar beneficio disponible antes de crear reserva si fue solicitado
    let validBenefitId: string | null = null;
    if (input.applyBenefitId) {
      const [benefitRow] = await tx
        .select()
        .from(benefits)
        .where(
          and(
            eq(benefits.id, input.applyBenefitId),
            eq(benefits.guestId, guestId),
            isNull(benefits.usedAt)
          )
        )
        .limit(1);

      if (!benefitRow) {
        throw new ReservationRuleError(
          "VALIDATION_ERROR",
          "El beneficio seleccionado no está disponible o ya fue utilizado."
        );
      }
      validBenefitId = benefitRow.id;
    }

    await tx.insert(consents).values({
      guestId,
      purpose: "reserva",
      granted: true,
      medium: "recepcion",
    });

    const hasInitialPayment =
      input.initialPayment && input.initialPayment.amount > 0;

    // Si especificaron habitación, verificar existencia y estado de mantenimiento para dar mensaje claro
    if (input.preferredRoomId) {
      const [targetRoom] = await tx
        .select()
        .from(rooms)
        .where(eq(rooms.id, input.preferredRoomId))
        .limit(1);
      if (!targetRoom) {
        throw new ReservationRuleError(
          "NOT_FOUND",
          "La habitación seleccionada no existe."
        );
      }
      if (targetRoom.status === "mantenimiento") {
        throw new ReservationRuleError(
          "ROOM_MAINTENANCE",
          `La habitación ${targetRoom.number} se encuentra en mantenimiento.`
        );
      }
    }

    let createdResult;
    try {
      createdResult = await createReservationWithAssignment(
        {
          guestId,
          roomTypeId: input.roomTypeId,
          preferredRoomId: input.preferredRoomId,
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          adults: input.adults,
          children: input.children,
          channel: input.channel,
          status: hasInitialPayment ? "confirmada" : "pendiente_pago",
          holdMinutes: hasInitialPayment ? null : 120,
          arrivalTime: input.arrivalTime ?? null,
          notes: input.notes ?? null,
          createdBy: input.userId,
        },
        txDb
      );
    } catch (err) {
      if (err instanceof AvailabilityError && err.code === "NO_AVAILABILITY") {
        throw new ReservationRuleError(
          "ROOM_OCCUPIED",
          input.preferredRoomId
            ? "La habitación seleccionada ya está ocupada o reservada en esas fechas."
            : err.message
        );
      }
      throw err;
    }

    let reservation = createdResult.reservation;

    if (validBenefitId) {
      const discountResult = applyNightDiscountBenefit({
        total: createdResult.quote.total,
        nightlyRate: createdResult.quote.nightlyRate,
      });
      const adjustedDeposit = Math.min(
        createdResult.quote.nightlyRate,
        discountResult.finalTotal
      );
      const benefitNote = `[Beneficio aplicado: noche de descuento (-${formatMoney(discountResult.discount)})]`;
      const nextNotes = reservation.notes
        ? `${reservation.notes}\n${benefitNote}`
        : benefitNote;

      const [discountedRes] = await tx
        .update(reservations)
        .set({
          total: discountResult.finalTotal.toFixed(2),
          deposit: adjustedDeposit.toFixed(2),
          notes: nextNotes,
        })
        .where(eq(reservations.id, reservation.id))
        .returning();
      reservation = discountedRes;

      await tx
        .update(benefits)
        .set({
          usedAt: new Date(),
          reservationId: reservation.id,
        })
        .where(eq(benefits.id, validBenefitId));

      await tx.insert(auditLog).values({
        userId: input.userId,
        action: "aplicar_beneficio",
        entity: "benefits",
        entityId: validBenefitId,
        detail: {
          reservationId: reservation.id,
          code: reservation.code,
          discount: discountResult.discount,
          finalTotal: discountResult.finalTotal,
        },
      });
    }

    if (input.invoiceType === "factura" || input.ruc) {
      await tx
        .update(reservations)
        .set({
          invoiceType: input.invoiceType,
          ruc: input.ruc?.trim() || null,
        })
        .where(eq(reservations.id, reservation.id));
    }

    if (hasInitialPayment && input.initialPayment) {
      const amt = roundMoney(input.initialPayment.amount);
      await tx.insert(payments).values({
        reservationId: reservation.id,
        amount: amt.toFixed(2),
        method: input.initialPayment.method,
        reference: input.initialPayment.reference?.trim() || null,
        verifiedBy: input.userId,
      });

      await tx
        .update(reservations)
        .set({
          paid: amt.toFixed(2),
          status: "confirmada",
          holdExpiresAt: null,
        })
        .where(eq(reservations.id, reservation.id));
    }

    await tx.insert(auditLog).values({
      userId: input.userId,
      action: "crear_reserva_panel",
      entity: "reservations",
      entityId: reservation.id,
      detail: {
        code: reservation.code,
        roomNumber: createdResult.room.number,
        channel: input.channel,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
      },
    });

    return {
      reservation,
      room: createdResult.room,
      quote: createdResult.quote,
    };
  });
}

/**
 * Regla 4 (SPEC §6): Verificar o registrar pago en caja y confirmar reserva si estaba pendiente.
 */
export async function recordPayment(
  params: {
    reservationId: string;
    amount: number;
    method: PaymentMethod;
    reference?: string | null;
    confirmIfPending?: boolean;
    confirmedByOwner?: boolean;
    posBrand?: string | null;
    posLast4?: string | null;
    posVoucher?: string | null;
    cashReceived?: number | null;
    cashChange?: number | null;
    userId: string;
  },
  database: Database = db
) {
  const amt = roundMoney(params.amount);
  if (amt <= 0) {
    throw new ReservationRuleError(
      "VALIDATION_ERROR",
      "El monto del pago debe ser mayor a S/ 0,00."
    );
  }

  return database.transaction(async (tx) => {
    const txDb = tx as unknown as Database;
    const [res] = await tx
      .select()
      .from(reservations)
      .where(eq(reservations.id, params.reservationId))
      .limit(1);

    if (!res) {
      throw new ReservationRuleError("NOT_FOUND", "Reserva no encontrada.");
    }

    if (res.status === "cancelada" || res.status === "no_show") {
      throw new ReservationRuleError(
        "INVALID_STATUS",
        "No se puede registrar un pago en una reserva cancelada o no show."
      );
    }

    const [payment] = await tx
      .insert(payments)
      .values({
        reservationId: res.id,
        amount: amt.toFixed(2),
        method: params.method,
        reference: params.reference?.trim() || null,
        confirmedByOwner: Boolean(params.confirmedByOwner),
        posBrand: params.posBrand?.trim() || null,
        posLast4: params.posLast4?.trim() || null,
        posVoucher: params.posVoucher?.trim() || null,
        cashReceived:
          params.cashReceived !== null && params.cashReceived !== undefined
            ? roundMoney(params.cashReceived).toFixed(2)
            : null,
        cashChange:
          params.cashChange !== null && params.cashChange !== undefined
            ? roundMoney(params.cashChange).toFixed(2)
            : null,
        verifiedBy: params.userId,
      })
      .returning();

    const newPaid = roundMoney(toNumber(res.paid) + amt);
    const shouldConfirm =
      (res.status === "pendiente_pago" || res.status === "pago_observado") &&
      (params.confirmIfPending ?? true);

    const [updatedRes] = await tx
      .update(reservations)
      .set({
        paid: newPaid.toFixed(2),
        status: shouldConfirm ? "confirmada" : res.status,
        holdExpiresAt: shouldConfirm ? null : res.holdExpiresAt,
        paymentObservation: shouldConfirm ? null : res.paymentObservation,
      })
      .where(eq(reservations.id, res.id))
      .returning();

    const invoice = await issueSimulatedInvoiceForPayment(
      {
        reservationId: res.id,
        paymentId: payment.id,
        amount: amt,
        paymentMethod: params.method,
      },
      txDb
    );

    await tx.insert(auditLog).values({
      userId: params.userId,
      action: shouldConfirm ? "verificar_pago" : "registrar_pago",
      entity: "payments",
      entityId: payment.id,
      detail: {
        reservationId: res.id,
        code: res.code,
        amount: amt,
        method: params.method,
        reference: params.reference?.trim() || null,
        invoiceNumber: invoice.fullNumber,
      },
    });

    return { payment, reservation: updatedRes, invoice };
  });
}

/**
 * Regla 6 (SPEC §6): Check-in exige tipo y número de documento, cambia habitación a `ocupada` y reserva a `en_casa`.
 */
export async function performCheckIn(
  params: {
    reservationId: string;
    docType: DocType;
    docNumber: string;
    userId: string;
  },
  database: Database = db
) {
  const cleanDoc = params.docNumber.trim().toUpperCase();
  if (!validateDocumentNumber(params.docType, cleanDoc)) {
    throw new ReservationRuleError(
      "INVALID_DOCUMENT",
      params.docType === "DNI"
        ? "El DNI debe tener exactamente 8 dígitos numéricos."
        : "El número de documento debe tener entre 6 y 15 caracteres alfanuméricos."
    );
  }

  return database.transaction(async (tx) => {
    const [res] = await tx
      .select()
      .from(reservations)
      .where(eq(reservations.id, params.reservationId))
      .limit(1);

    if (!res) {
      throw new ReservationRuleError("NOT_FOUND", "Reserva no encontrada.");
    }

    if (res.status !== "confirmada" && res.status !== "pendiente_pago") {
      throw new ReservationRuleError(
        "INVALID_STATUS",
        "Solo se puede hacer check-in a reservas confirmadas o pendientes."
      );
    }

    const [room] = await tx
      .select()
      .from(rooms)
      .where(eq(rooms.id, res.roomId))
      .limit(1);

    if (room && room.status === "ocupada") {
      throw new ReservationRuleError(
        "ROOM_OCCUPIED",
        `La habitación ${room.number} sigue marcada como ocupada. Realiza primero la salida anterior.`
      );
    }

    await tx
      .update(guests)
      .set({
        docType: params.docType,
        docNumber: cleanDoc,
      })
      .where(eq(guests.id, res.guestId));

    const now = new Date();
    const [updatedRes] = await tx
      .update(reservations)
      .set({
        status: "en_casa",
        checkedInAt: now,
        holdExpiresAt: null,
      })
      .where(eq(reservations.id, res.id))
      .returning();

    await tx
      .update(rooms)
      .set({ status: "ocupada" })
      .where(eq(rooms.id, res.roomId));

    await tx.insert(auditLog).values({
      userId: params.userId,
      action: "check_in",
      entity: "reservations",
      entityId: res.id,
      detail: {
        code: res.code,
        docType: params.docType,
        docNumber: cleanDoc,
        roomId: res.roomId,
      },
    });

    return updatedRes;
  });
}

/**
 * Regla 7 (SPEC §6): Check-out exige saldo 0 (o registra el pago final), reserva `finalizada`,
 * habitación a `limpieza`, `guests.stays_count += 1` y beneficio al llegar a 5 estancias.
 */
export async function performCheckOut(
  params: {
    reservationId: string;
    payment?: {
      amount: number;
      method: PaymentMethod;
      reference?: string | null;
    } | null;
    userId: string;
  },
  database: Database = db
) {
  return database.transaction(async (tx) => {
    const [res] = await tx
      .select()
      .from(reservations)
      .where(eq(reservations.id, params.reservationId))
      .limit(1);

    if (!res) {
      throw new ReservationRuleError("NOT_FOUND", "Reserva no encontrada.");
    }

    const settlement = evaluateCheckOutSettlement({
      status: res.status,
      total: res.total,
      paid: res.paid,
      inlinePaymentAmount: params.payment?.amount,
    });

    const now = new Date();

    if (settlement.paymentApplied > 0 && params.payment) {
      await tx.insert(payments).values({
        reservationId: res.id,
        amount: settlement.paymentApplied.toFixed(2),
        method: params.payment.method,
        reference: params.payment.reference?.trim() || null,
        verifiedBy: params.userId,
        paidAt: now,
      });
    }

    const [updatedRes] = await tx
      .update(reservations)
      .set({
        paid: settlement.newPaid.toFixed(2),
        status: "finalizada",
        checkedOutAt: now,
      })
      .where(eq(reservations.id, res.id))
      .returning();

    await tx
      .update(rooms)
      .set({ status: "limpieza" })
      .where(eq(rooms.id, res.roomId));

    const [guest] = await tx
      .select()
      .from(guests)
      .where(eq(guests.id, res.guestId))
      .limit(1);

    if (guest) {
      const loyalty = computeNextLoyaltyState(guest.staysCount);
      await tx
        .update(guests)
        .set({
          staysCount: loyalty.newStaysCount,
          isFrequent: loyalty.isFrequent,
        })
        .where(eq(guests.id, guest.id));

      if (loyalty.shouldGrantDiscountBenefit) {
        await tx.insert(benefits).values({
          guestId: guest.id,
          type: "noche_descuento",
          grantedAt: now,
        });
      }
    }

    await tx.insert(auditLog).values({
      userId: params.userId,
      action: "check_out",
      entity: "reservations",
      entityId: res.id,
      detail: {
        code: res.code,
        roomId: res.roomId,
        paymentApplied: settlement.paymentApplied,
        newPaid: settlement.newPaid,
      },
    });

    return updatedRes;
  });
}

/**
 * Regla 2 (SPEC §6): Reasignar habitación; la restricción EXCLUDE de BD impide cualquier cruce.
 */
export async function changeReservationRoom(
  params: {
    reservationId: string;
    newRoomId: string;
    userId: string;
  },
  database: Database = db
) {
  return database.transaction(async (tx) => {
    const [res] = await tx
      .select()
      .from(reservations)
      .where(eq(reservations.id, params.reservationId))
      .limit(1);

    if (!res) {
      throw new ReservationRuleError("NOT_FOUND", "Reserva no encontrada.");
    }

    if (
      res.status !== "pendiente_pago" &&
      res.status !== "confirmada" &&
      res.status !== "en_casa"
    ) {
      throw new ReservationRuleError(
        "INVALID_STATUS",
        "No se puede cambiar la habitación de una reserva cerrada o anulada."
      );
    }

    if (res.roomId === params.newRoomId) {
      throw new ReservationRuleError(
        "VALIDATION_ERROR",
        "La reserva ya tiene asignada esa habitación."
      );
    }

    const [targetRoom] = await tx
      .select()
      .from(rooms)
      .where(eq(rooms.id, params.newRoomId))
      .limit(1);

    if (!targetRoom) {
      throw new ReservationRuleError(
        "NOT_FOUND",
        "La habitación destino no existe."
      );
    }

    if (targetRoom.status === "mantenimiento") {
      throw new ReservationRuleError(
        "ROOM_MAINTENANCE",
        `La habitación ${targetRoom.number} está en mantenimiento.`
      );
    }

    // Liberar holds expirados que pudieran bloquear en EXCLUDE
    await tx
      .update(reservations)
      .set({ status: "cancelada", cancelledAt: new Date() })
      .where(
        and(
          eq(reservations.roomId, params.newRoomId),
          eq(reservations.status, "pendiente_pago"),
          sql`${reservations.holdExpiresAt} IS NOT NULL AND ${reservations.holdExpiresAt} <= now()`
        )
      );

    try {
      const [updatedRes] = await tx
        .update(reservations)
        .set({
          roomId: targetRoom.id,
          roomTypeId: targetRoom.roomTypeId,
        })
        .where(eq(reservations.id, res.id))
        .returning();

      if (res.status === "en_casa") {
        await tx
          .update(rooms)
          .set({ status: "limpieza" })
          .where(eq(rooms.id, res.roomId));
        await tx
          .update(rooms)
          .set({ status: "ocupada" })
          .where(eq(rooms.id, targetRoom.id));
      }

      await tx.insert(auditLog).values({
        userId: params.userId,
        action: "cambiar_habitacion",
        entity: "reservations",
        entityId: res.id,
        detail: {
          code: res.code,
          previousRoomId: res.roomId,
          newRoomId: targetRoom.id,
          newRoomNumber: targetRoom.number,
        },
      });

      return { reservation: updatedRes, room: targetRoom };
    } catch (err) {
      if (isExclusionConstraintError(err)) {
        throw new ReservationRuleError(
          "ROOM_OCCUPIED",
          `La habitación ${targetRoom.number} ya está ocupada o reservada en esas fechas.`
        );
      }
      throw err;
    }
  });
}

/**
 * Regla 10 (SPEC §6): Cancelar o marcar No Show con motivo obligatorio (sin borrar registros).
 */
export async function cancelReservationWithReason(
  params: {
    reservationId: string;
    targetStatus: "cancelada" | "no_show";
    reason: string;
    userId: string;
  },
  database: Database = db
) {
  const cleanReason = params.reason.trim();
  if (cleanReason.length < 3) {
    throw new ReservationRuleError(
      "VALIDATION_ERROR",
      "Debes indicar un motivo de al menos 3 caracteres."
    );
  }

  return database.transaction(async (tx) => {
    const [res] = await tx
      .select()
      .from(reservations)
      .where(eq(reservations.id, params.reservationId))
      .limit(1);

    if (!res) {
      throw new ReservationRuleError("NOT_FOUND", "Reserva no encontrada.");
    }

    if (res.status !== "pendiente_pago" && res.status !== "confirmada") {
      throw new ReservationRuleError(
        "INVALID_STATUS",
        "Solo se pueden cancelar o marcar como no show reservas pendientes o confirmadas."
      );
    }

    const now = new Date();
    const noteEntry = `[${params.targetStatus === "no_show" ? "No show" : "Cancelación"}]: ${cleanReason}`;
    const updatedNotes = res.notes ? `${res.notes}\n${noteEntry}` : noteEntry;

    const [updatedRes] = await tx
      .update(reservations)
      .set({
        status: params.targetStatus,
        cancelledAt: now,
        notes: updatedNotes,
      })
      .where(eq(reservations.id, res.id))
      .returning();

    await tx.insert(auditLog).values({
      userId: params.userId,
      action:
        params.targetStatus === "no_show"
          ? "marcar_no_show"
          : "cancelar_reserva",
      entity: "reservations",
      entityId: res.id,
      detail: {
        code: res.code,
        previousStatus: res.status,
        reason: cleanReason,
      },
    });

    return updatedRes;
  });
}

/**
 * Cambio rápido de estado de habitación en el módulo Habitaciones.
 */
export async function updateRoomStatus(
  params: {
    roomId: string;
    newStatus: RoomStatus;
    notes?: string | null;
    userId: string;
  },
  database: Database = db
) {
  return database.transaction(async (tx) => {
    const [room] = await tx
      .select()
      .from(rooms)
      .where(eq(rooms.id, params.roomId))
      .limit(1);

    if (!room) {
      throw new ReservationRuleError("NOT_FOUND", "Habitación no encontrada.");
    }

    if (room.status === "ocupada" && params.newStatus !== "ocupada") {
      const [inHouse] = await tx
        .select({ id: reservations.id, code: reservations.code })
        .from(reservations)
        .where(
          and(
            eq(reservations.roomId, room.id),
            eq(reservations.status, "en_casa")
          )
        )
        .limit(1);

      if (inHouse) {
        throw new ReservationRuleError(
          "ROOM_OCCUPIED",
          `La habitación ${room.number} tiene la reserva ${inHouse.code} en casa. Realiza primero el check-out.`
        );
      }
    }

    const [updatedRoom] = await tx
      .update(rooms)
      .set({
        status: params.newStatus,
        notes:
          params.notes !== undefined ? params.notes?.trim() || null : room.notes,
      })
      .where(eq(rooms.id, room.id))
      .returning();

    await tx.insert(auditLog).values({
      userId: params.userId,
      action: "cambiar_estado_habitacion",
      entity: "rooms",
      entityId: room.id,
      detail: {
        number: room.number,
        previousStatus: room.status,
        newStatus: params.newStatus,
      },
    });

    return updatedRoom;
  });
}

/**
 * Obtiene habitaciones disponibles y habitaciones bloqueadas para ayudar en UI y asignación.
 */
export async function getRoomTypesForPanel(database: Database = db) {
  return database.select().from(roomTypes);
}

export async function getRoomsForPanel(database: Database = db) {
  return database
    .select({
      id: rooms.id,
      number: rooms.number,
      floor: rooms.floor,
      status: rooms.status,
      notes: rooms.notes,
      roomTypeId: rooms.roomTypeId,
      typeCode: roomTypes.code,
      typeName: roomTypes.name,
      capacity: roomTypes.capacity,
      basePrice: roomTypes.basePrice,
    })
    .from(rooms)
    .innerJoin(roomTypes, eq(rooms.roomTypeId, roomTypes.id))
    .where(ne(rooms.number, ""))
    .orderBy(rooms.floor, rooms.number);
}
