"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { auditLog, invoices } from "@/db/schema";
import { getSession } from "@/lib/auth";
import {
  confirmPaymentProof,
  observePaymentProof,
} from "@/lib/payment-proofs";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";
import { ReservationRuleError } from "@/lib/reservations";

export interface ProofActionFeedback {
  ok: boolean;
  message: string | null;
}

export async function confirmProofAction(
  proofId: string
): Promise<ProofActionFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const res = await confirmPaymentProof({
      proofId,
      userId: session.userId,
      confirmedByOwner: true,
    });

    revalidatePath("/panel/pagos-por-verificar");
    revalidatePath("/panel");
    revalidatePath("/panel/caja");
    revalidatePath("/panel/reservas");
    return {
      ok: true,
      message: `Pago confirmado (${res.reservationCode}) y comprobante ${res.invoice.fullNumber} emitido.`,
    };
  } catch (err) {
    if (err instanceof PermissionError || err instanceof ReservationRuleError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo confirmar el comprobante." };
  }
}

export async function observeProofAction(
  proofId: string,
  reason: string
): Promise<ProofActionFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const res = await observePaymentProof({
      proofId,
      userId: session.userId,
      reason,
    });

    revalidatePath("/panel/pagos-por-verificar");
    revalidatePath("/panel");
    revalidatePath("/panel/reservas");
    return {
      ok: true,
      message: `Pago de ${res.reservationCode} marcado como observado.`,
    };
  } catch (err) {
    if (err instanceof PermissionError || err instanceof ReservationRuleError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo observar el comprobante." };
  }
}

export async function voidSimulatedInvoiceAction(
  invoiceId: string,
  reason: string
): Promise<ProofActionFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
    ]);
    const cleanReason = reason.trim();
    if (cleanReason.length < 3) {
      return { ok: false, message: "Indica el motivo de anulación." };
    }

    const [inv] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, invoiceId))
      .limit(1);

    if (!inv) {
      return { ok: false, message: "Comprobante no encontrado." };
    }

    await db
      .update(invoices)
      .set({
        status: "anulado",
        voidReason: cleanReason,
        voidedBy: session.userId,
        voidedAt: new Date(),
      })
      .where(eq(invoices.id, invoiceId));

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "anular_comprobante_simulado",
      entity: "invoices",
      entityId: invoiceId,
      detail: { fullNumber: inv.fullNumber, reason: cleanReason },
    });

    revalidatePath(`/panel/reservas/${inv.reservationId}`);
    return {
      ok: true,
      message: `Comprobante ${inv.fullNumber} marcado como Anulado (simulado).`,
    };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo anular el comprobante." };
  }
}
