import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { invoices, reservations } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { hasVerifiedBookingAccess } from "@/lib/booking-access";
import { renderInvoicePdfBuffer } from "@/lib/invoice-pdf";
import { toNumber } from "@/lib/money";
import { getPublicSiteUrl } from "@/lib/public-constants";
import { getPublicHostelData } from "@/lib/public-data";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  const [row] = await db
    .select({
      id: invoices.id,
      type: invoices.type,
      fullNumber: invoices.fullNumber,
      issuedAt: invoices.issuedAt,
      customerName: invoices.customerName,
      customerDocType: invoices.customerDocType,
      customerDocNumber: invoices.customerDocNumber,
      customerAddress: invoices.customerAddress,
      items: invoices.items,
      subtotal: invoices.subtotal,
      igv: invoices.igv,
      total: invoices.total,
      totalInWords: invoices.totalInWords,
      paymentMethod: invoices.paymentMethod,
      status: invoices.status,
      voidReason: invoices.voidReason,
      reservationCode: reservations.code,
    })
    .from(invoices)
    .innerJoin(reservations, eq(invoices.reservationId, reservations.id))
    .where(eq(invoices.id, id))
    .limit(1);

  if (!row) {
    return NextResponse.json(
      { error: "Comprobante no encontrado." },
      { status: 404 }
    );
  }

  const session = await getSession();
  const hasBookingCookie = await hasVerifiedBookingAccess(row.reservationCode);
  if (!session && !hasBookingCookie) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const hostelData = await getPublicHostelData();
  const siteUrl = getPublicSiteUrl();
  const pdfBuffer = await renderInvoicePdfBuffer({
    fullNumber: row.fullNumber,
    type: row.type,
    status: row.status,
    voidReason: row.voidReason,
    issuedAt: row.issuedAt,
    customerName: row.customerName,
    customerDocType: row.customerDocType,
    customerDocNumber: row.customerDocNumber,
    customerAddress: row.customerAddress,
    items: row.items,
    subtotal: toNumber(row.subtotal),
    igv: toNumber(row.igv),
    total: toNumber(row.total),
    totalInWords: row.totalInWords,
    paymentMethod: row.paymentMethod,
    reservationCode: row.reservationCode,
    reservationUrl: `${siteUrl}/reservar/confirmacion?codigo=${encodeURIComponent(row.reservationCode)}`,
    hostelName: hostelData.info.name,
    hostelAddress: hostelData.info.address,
    hostelRuc: hostelData.info.ruc,
  });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${row.fullNumber}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
