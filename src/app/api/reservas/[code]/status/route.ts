import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { invoices, paymentProofs, reservations } from "@/db/schema";
import { hasVerifiedBookingAccess } from "@/lib/booking-access";
import { toNumber } from "@/lib/money";
import { computeReservationBalance } from "@/lib/reservations";

export async function GET(
  _req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) {
    return NextResponse.json({ error: "Código inválido" }, { status: 400 });
  }

  const verified = await hasVerifiedBookingAccess(cleanCode);
  if (!verified) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const [row] = await db
    .select({
      id: reservations.id,
      code: reservations.code,
      status: reservations.status,
      paymentReported: reservations.paymentReported,
      total: reservations.total,
      deposit: reservations.deposit,
      paid: reservations.paid,
    })
    .from(reservations)
    .where(eq(reservations.code, cleanCode))
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });
  }

  const [issuedInvoices, pendingProofs] = await Promise.all([
    db
      .select({
        id: invoices.id,
        type: invoices.type,
        fullNumber: invoices.fullNumber,
        total: invoices.total,
        issuedAt: invoices.issuedAt,
      })
      .from(invoices)
      .where(
        and(eq(invoices.reservationId, row.id), eq(invoices.status, "emitido"))
      )
      .orderBy(desc(invoices.issuedAt)),
    db
      .select({ declaredAmount: paymentProofs.declaredAmount })
      .from(paymentProofs)
      .where(
        and(
          eq(paymentProofs.reservationId, row.id),
          eq(paymentProofs.status, "pendiente")
        )
      )
      .orderBy(desc(paymentProofs.createdAt))
      .limit(1),
  ]);

  const isVerifying = row.status === "pendiente_pago" && row.paymentReported;
  const verifyingAmount = isVerifying
    ? toNumber(pendingProofs[0]?.declaredAmount ?? row.deposit)
    : 0;
  const balance = computeReservationBalance(row.total, row.paid);

  return NextResponse.json({
    code: row.code,
    status: row.status,
    paymentReported: row.paymentReported,
    verifyingAmount,
    balance,
    invoices: issuedInvoices.map((inv) => ({
      id: inv.id,
      type: inv.type,
      fullNumber: inv.fullNumber,
      total: toNumber(inv.total),
      issuedAtIso: inv.issuedAt.toISOString(),
    })),
  });
}
