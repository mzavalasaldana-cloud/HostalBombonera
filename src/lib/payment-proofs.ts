import { and, desc, eq, isNotNull, lt } from "drizzle-orm";
import { db, type Database } from "@/lib/db";
import {
  auditLog,
  guests,
  paymentProofs,
  payments,
  reservations,
  rooms,
  users,
  type PaymentMethod,
} from "@/db/schema";
import { issueSimulatedInvoiceForPayment } from "@/lib/billing";
import { roundMoney, toNumber } from "@/lib/money";
import { ReservationRuleError } from "@/lib/reservations";

export const MAX_PROOF_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export type AllowedProofMime =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "application/pdf";

/**
 * Valida el tipo real del archivo por firma binaria (magic bytes), no por extensión.
 */
export function detectRealProofMimeType(buf: Buffer): AllowedProofMime | null {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }

  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  // PDF: %PDF-
  if (buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }

  return null;
}

export function validateProofInput(params: {
  payerName: string;
  declaredAmount: number;
  method: PaymentMethod;
  paymentTime: string;
  fileBuffer: Buffer | null;
}): {
  payerName: string;
  declaredAmount: number;
  method: PaymentMethod;
  paymentTime: string;
  mimeType: AllowedProofMime;
  fileSizeBytes: number;
} {
  const payerName = params.payerName.trim();
  if (payerName.length < 2) {
    throw new ReservationRuleError(
      "VALIDATION_ERROR",
      "El nombre que aparece en tu Yape, Plin o transferencia es obligatorio."
    );
  }

  if (
    params.method !== "yape" &&
    params.method !== "plin" &&
    params.method !== "transferencia"
  ) {
    throw new ReservationRuleError(
      "VALIDATION_ERROR",
      "Selecciona un método válido: Yape, Plin o transferencia."
    );
  }

  if (!Number.isFinite(params.declaredAmount) || params.declaredAmount <= 0) {
    throw new ReservationRuleError(
      "VALIDATION_ERROR",
      "El monto declarado debe ser mayor a 0."
    );
  }

  if (!params.fileBuffer || params.fileBuffer.length === 0) {
    throw new ReservationRuleError(
      "VALIDATION_ERROR",
      "Adjunta la captura o constancia de tu pago (JPG, PNG, WEBP o PDF)."
    );
  }

  if (params.fileBuffer.length > MAX_PROOF_FILE_BYTES) {
    throw new ReservationRuleError(
      "VALIDATION_ERROR",
      "El archivo supera el límite máximo de 5 MB."
    );
  }

  const mimeType = detectRealProofMimeType(params.fileBuffer);
  if (!mimeType) {
    throw new ReservationRuleError(
      "VALIDATION_ERROR",
      "Formato no permitido. Sube una imagen JPG, PNG, WEBP o un PDF válido."
    );
  }

  const paymentTime = params.paymentTime.trim() || "12:00";

  return {
    payerName,
    declaredAmount: roundMoney(params.declaredAmount),
    method: params.method,
    paymentTime,
    mimeType,
    fileSizeBytes: params.fileBuffer.length,
  };
}

export async function submitPaymentProof(
  params: {
    code: string;
    declaredAmount: number;
    method: PaymentMethod;
    payerName: string;
    operationNumber?: string | null;
    paymentTime: string;
    fileBuffer: Buffer | null;
  },
  database: Database = db
) {
  const validated = validateProofInput({
    payerName: params.payerName,
    declaredAmount: params.declaredAmount,
    method: params.method,
    paymentTime: params.paymentTime,
    fileBuffer: params.fileBuffer,
  });

  const [res] = await database
    .select()
    .from(reservations)
    .where(eq(reservations.code, params.code.trim().toUpperCase()))
    .limit(1);

  if (!res) {
    throw new ReservationRuleError("NOT_FOUND", "Reserva no encontrada.");
  }

  if (res.status === "cancelada" || res.status === "no_show") {
    throw new ReservationRuleError(
      "INVALID_STATUS",
      "No se puede enviar comprobante para una reserva cancelada."
    );
  }

  const now = new Date();
  const extendedHold = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  return database.transaction(async (tx) => {
    const [proof] = await tx
      .insert(paymentProofs)
      .values({
        reservationId: res.id,
        declaredAmount: validated.declaredAmount.toFixed(2),
        method: validated.method,
        payerName: validated.payerName,
        operationNumber: params.operationNumber?.trim() || null,
        paymentTime: validated.paymentTime,
        fileData: params.fileBuffer!,
        fileMimeType: validated.mimeType,
        fileSizeBytes: validated.fileSizeBytes,
        status: "pendiente",
      })
      .returning({ id: paymentProofs.id });

    await tx
      .update(reservations)
      .set({
        status:
          res.status === "pago_observado" ? "pendiente_pago" : res.status,
        paymentReported: true,
        paymentObservation: null,
        holdExpiresAt: extendedHold,
      })
      .where(eq(reservations.id, res.id));

    return proof;
  });
}

export async function confirmPaymentProof(
  params: {
    proofId: string;
    userId: string;
    confirmedByOwner?: boolean;
  },
  database: Database = db
) {
  return database.transaction(async (tx) => {
    const txDb = tx as unknown as Database;
    const [proof] = await tx
      .select()
      .from(paymentProofs)
      .where(eq(paymentProofs.id, params.proofId))
      .limit(1);

    if (!proof) {
      throw new ReservationRuleError("NOT_FOUND", "Comprobante no encontrado.");
    }
    if (proof.status === "confirmado") {
      throw new ReservationRuleError(
        "INVALID_STATUS",
        "Este comprobante ya fue confirmado."
      );
    }

    const [res] = await tx
      .select()
      .from(reservations)
      .where(eq(reservations.id, proof.reservationId))
      .limit(1);

    if (!res) {
      throw new ReservationRuleError("NOT_FOUND", "Reserva no encontrada.");
    }

    const amount = roundMoney(toNumber(proof.declaredAmount));
    const now = new Date();

    await tx
      .update(paymentProofs)
      .set({
        status: "confirmado",
        reviewedBy: params.userId,
        reviewedAt: now,
      })
      .where(eq(paymentProofs.id, proof.id));

    const [payment] = await tx
      .insert(payments)
      .values({
        reservationId: res.id,
        amount: amount.toFixed(2),
        method: proof.method,
        reference: proof.operationNumber ?? `Comprobante ${proof.payerName}`,
        confirmedByOwner: params.confirmedByOwner ?? true,
        verifiedBy: params.userId,
        paidAt: now,
      })
      .returning();

    const nextPaid = roundMoney(toNumber(res.paid) + amount);
    const nextStatus =
      res.status === "pendiente_pago" || res.status === "pago_observado"
        ? "confirmada"
        : res.status;

    await tx
      .update(reservations)
      .set({
        paid: nextPaid.toFixed(2),
        status: nextStatus,
        holdExpiresAt: null,
        paymentObservation: null,
      })
      .where(eq(reservations.id, res.id));

    const invoice = await issueSimulatedInvoiceForPayment(
      {
        reservationId: res.id,
        paymentId: payment.id,
        amount,
        paymentMethod: proof.method,
      },
      txDb
    );

    await tx.insert(auditLog).values({
      userId: params.userId,
      action: "confirmar_comprobante_pago",
      entity: "payment_proofs",
      entityId: proof.id,
      detail: {
        reservationCode: res.code,
        amount,
        method: proof.method,
        confirmedByOwner: params.confirmedByOwner ?? true,
        invoiceNumber: invoice.fullNumber,
      },
    });

    return { payment, invoice, reservationCode: res.code };
  });
}

export async function observePaymentProof(
  params: {
    proofId: string;
    userId: string;
    reason: string;
  },
  database: Database = db
) {
  const reason = params.reason.trim();
  if (reason.length < 3) {
    throw new ReservationRuleError(
      "VALIDATION_ERROR",
      "Indica el motivo de la observación."
    );
  }

  return database.transaction(async (tx) => {
    const [proof] = await tx
      .select()
      .from(paymentProofs)
      .where(eq(paymentProofs.id, params.proofId))
      .limit(1);

    if (!proof) {
      throw new ReservationRuleError("NOT_FOUND", "Comprobante no encontrado.");
    }

    const [res] = await tx
      .select()
      .from(reservations)
      .where(eq(reservations.id, proof.reservationId))
      .limit(1);

    if (!res) {
      throw new ReservationRuleError("NOT_FOUND", "Reserva no encontrada.");
    }

    const now = new Date();
    await tx
      .update(paymentProofs)
      .set({
        status: "observado",
        observationReason: reason,
        reviewedBy: params.userId,
        reviewedAt: now,
      })
      .where(eq(paymentProofs.id, proof.id));

    await tx
      .update(reservations)
      .set({
        status: "pago_observado",
        paymentObservation: reason,
      })
      .where(eq(reservations.id, res.id));

    await tx.insert(auditLog).values({
      userId: params.userId,
      action: "observar_comprobante_pago",
      entity: "payment_proofs",
      entityId: proof.id,
      detail: { reservationCode: res.code, reason },
    });

    return { reservationCode: res.code, reason };
  });
}

export async function getPendingPaymentProofs(database: Database = db) {
  const rows = await database
    .select({
      id: paymentProofs.id,
      reservationId: paymentProofs.reservationId,
      reservationCode: reservations.code,
      roomNumber: rooms.number,
      guestFirst: guests.firstName,
      guestLast: guests.lastName,
      guestPhone: guests.phone,
      declaredAmount: paymentProofs.declaredAmount,
      method: paymentProofs.method,
      payerName: paymentProofs.payerName,
      operationNumber: paymentProofs.operationNumber,
      paymentTime: paymentProofs.paymentTime,
      fileMimeType: paymentProofs.fileMimeType,
      fileSizeBytes: paymentProofs.fileSizeBytes,
      status: paymentProofs.status,
      observationReason: paymentProofs.observationReason,
      createdAt: paymentProofs.createdAt,
      reviewerName: users.name,
    })
    .from(paymentProofs)
    .innerJoin(reservations, eq(paymentProofs.reservationId, reservations.id))
    .innerJoin(rooms, eq(reservations.roomId, rooms.id))
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .leftJoin(users, eq(paymentProofs.reviewedBy, users.id))
    .where(eq(paymentProofs.status, "pendiente"))
    .orderBy(desc(paymentProofs.createdAt));

  return rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
  }));
}

/**
 * Purga las imágenes/PDFs de comprobantes mayores a 90 días (minimización Ley 29733).
 */
export async function purgeExpiredProofFiles(
  days: number = 90,
  database: Database = db
): Promise<number> {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const purged = await database
    .update(paymentProofs)
    .set({ fileData: null })
    .where(
      and(
        isNotNull(paymentProofs.fileData),
        lt(paymentProofs.createdAt, cutoff)
      )
    )
    .returning({ id: paymentProofs.id });
  return purged.length;
}
