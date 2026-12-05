import { and, desc, eq, ne, sql } from "drizzle-orm";
import { db, type Database } from "@/lib/db";
import {
  guests,
  invoices,
  orders,
  reservations,
  roomTypes,
  type PaymentMethod,
} from "@/db/schema";
import { roundMoney, toNumber } from "@/lib/money";

/**
 * Valida un RUC peruano de 11 dígitos incluyendo el dígito verificador SUNAT (módulo 11).
 */
export function validateRucWithCheckDigit(raw: string): boolean {
  const ruc = raw.trim();
  if (!/^(10|15|16|17|20)\d{9}$/.test(ruc)) {
    return false;
  }
  const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(ruc[i]) * weights[i];
  }
  const remainder = sum % 11;
  let checkDigit = 11 - remainder;
  if (checkDigit === 10) checkDigit = 0;
  if (checkDigit === 11) checkDigit = 1;
  return checkDigit === Number(ruc[10]);
}

/**
 * Desglosa subtotal (valor de venta) e IGV 18% a partir de un total que incluye IGV.
 */
export function computeIgvBreakdown(totalAmount: number): {
  subtotal: number;
  igv: number;
  total: number;
} {
  const total = roundMoney(Math.max(0, totalAmount));
  const subtotal = roundMoney(total / 1.18);
  const igv = roundMoney(total - subtotal);
  return { subtotal, igv, total };
}

const UNITS = [
  "",
  "UNO",
  "DOS",
  "TRES",
  "CUATRO",
  "CINCO",
  "SEIS",
  "SIETE",
  "OCHO",
  "NUEVE",
  "DIEZ",
  "ONCE",
  "DOCE",
  "TRECE",
  "CATORCE",
  "QUINCE",
  "DIECISÉIS",
  "DIECISIETE",
  "DIECIOCHO",
  "DIECINUEVE",
  "VEINTE",
];
const TENS = [
  "",
  "",
  "VEINTI",
  "TREINTA",
  "CUARENTA",
  "CINCUENTA",
  "SESENTA",
  "SETENTA",
  "OCHENTA",
  "NOVENTA",
];
const HUNDREDS = [
  "",
  "CIENTO",
  "DOSCIENTOS",
  "TRESCIENTOS",
  "CUATROCIENTOS",
  "QUINIENTOS",
  "SEISCIENTOS",
  "SETECIENTOS",
  "OCHOCIENTOS",
  "NOVECIENTOS",
];

function underThousandToWords(n: number): string {
  if (n === 0) return "";
  if (n === 100) return "CIEN";
  const h = Math.floor(n / 100);
  const rest = n % 100;
  const hPart = h > 0 ? HUNDREDS[h] : "";
  let rPart = "";
  if (rest <= 20) {
    rPart = UNITS[rest];
  } else if (rest < 30) {
    rPart = `VEINTI${UNITS[rest - 20]}`;
  } else {
    const t = Math.floor(rest / 10);
    const u = rest % 10;
    rPart = u > 0 ? `${TENS[t]} Y ${UNITS[u]}` : TENS[t];
  }
  return [hPart, rPart].filter(Boolean).join(" ");
}

function integerToSpanishWords(n: number): string {
  if (n === 0) return "CERO";
  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const rest = n % 1000;

  const parts: string[] = [];
  if (millions > 0) {
    parts.push(
      millions === 1
        ? "UN MILLÓN"
        : `${underThousandToWords(millions)} MILLONES`
    );
  }
  if (thousands > 0) {
    parts.push(
      thousands === 1 ? "MIL" : `${underThousandToWords(thousands)} MIL`
    );
  }
  if (rest > 0) {
    parts.push(underThousandToWords(rest));
  }
  return parts.join(" ").trim();
}

export function amountToSpanishWords(amount: number): string {
  const fixed = roundMoney(Math.max(0, amount)).toFixed(2);
  const [intStr, decStr] = fixed.split(".");
  const intVal = Number.parseInt(intStr, 10) || 0;
  return `${integerToSpanishWords(intVal)} CON ${decStr}/100 SOLES`;
}

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

function formatDayMonth(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

function shortenRoomTypeName(name: string): string {
  return name.replace(/^Habitación\s+/i, "Hab. ");
}

export function buildInvoiceItemsForPayment(params: {
  code: string;
  roomTypeName: string;
  nights: number;
  checkIn: string;
  checkOut: string;
  reservationTotal: number;
  previousInvoicedTotal: number;
  paymentAmount: number;
  roomOrders: Array<{ code: string; totalSoles: number }>;
  promoCode?: string | null;
  discountAmount?: number;
  packageName?: string | null;
}): InvoiceLineItem[] {
  const amount = roundMoney(Math.max(0, params.paymentAmount));
  const resTotal = roundMoney(Math.max(0, params.reservationTotal));
  const prevInvoiced = roundMoney(Math.max(0, params.previousInvoicedTotal));
  const dateRange = `${formatDayMonth(params.checkIn)} al ${formatDayMonth(params.checkOut)}`;
  const shortRoom = shortenRoomTypeName(params.roomTypeName);
  const nightsLabel = `${params.nights} noche${params.nights === 1 ? "" : "s"}`;
  const promoSuffix =
    params.promoCode && (params.discountAmount ?? 0) > 0
      ? ` (desc. ${params.promoCode}: -S/ ${(params.discountAmount ?? 0).toFixed(2)})`
      : "";
  const pkgSuffix = params.packageName ? ` [${params.packageName}]` : "";

  const ordersTotal = roundMoney(
    params.roomOrders.reduce((s, o) => s + Math.max(0, o.totalSoles), 0)
  );

  // Caso 1: Pago previo existente -> Saldo (+ consumos de bar/tienda aparte si caben)
  if (prevInvoiced > 0) {
    const balanceScope =
      params.nights > 1
        ? `noche ${params.nights} de ${params.nights}`
        : "noche 1 de 1";

    if (ordersTotal > 0 && amount > ordersTotal) {
      const lodgingBalance = roundMoney(amount - ordersTotal);
      const lines: InvoiceLineItem[] = [
        {
          description: `Saldo de hospedaje — ${balanceScope} (${dateRange}) — Reserva ${params.code}`,
          quantity: 1,
          unitPrice: lodgingBalance,
          total: lodgingBalance,
        },
      ];
      for (const ord of params.roomOrders) {
        const ordAmt = roundMoney(ord.totalSoles);
        if (ordAmt > 0) {
          lines.push({
            description: `Consumo Bar y Tienda — Pedido ${ord.code}`,
            quantity: 1,
            unitPrice: ordAmt,
            total: ordAmt,
          });
        }
      }
      return lines;
    }

    return [
      {
        description: `Saldo de hospedaje — ${balanceScope} (${dateRange}) — Reserva ${params.code}`,
        quantity: 1,
        unitPrice: amount,
        total: amount,
      },
    ];
  }

  // Caso 2: Primer pago cubre todo el total -> Hospedaje completo (+ consumos aparte si existen)
  if (amount >= resTotal - 0.01) {
    if (ordersTotal > 0 && amount > ordersTotal) {
      const lodgingPart = roundMoney(amount - ordersTotal);
      const lines: InvoiceLineItem[] = [
        {
          description: `Hospedaje — ${nightsLabel} (${shortRoom}, ${dateRange}) — Reserva ${params.code}`,
          quantity: 1,
          unitPrice: lodgingPart,
          total: lodgingPart,
        },
      ];
      for (const ord of params.roomOrders) {
        const ordAmt = roundMoney(ord.totalSoles);
        if (ordAmt > 0) {
          lines.push({
            description: `Consumo Bar y Tienda — Pedido ${ord.code}`,
            quantity: 1,
            unitPrice: ordAmt,
            total: ordAmt,
          });
        }
      }
      return lines;
    }

    return [
      {
        description: `Hospedaje — ${nightsLabel} (${shortRoom}, ${dateRange})${pkgSuffix}${promoSuffix} — Reserva ${params.code}`,
        quantity: 1,
        unitPrice: amount,
        total: amount,
      },
    ];
  }

  // Caso 3: Primer pago parcial -> Adelanto
  return [
    {
      description: `Adelanto de hospedaje — ${shortRoom}, noche 1 de ${params.nights} (${dateRange})${pkgSuffix}${promoSuffix} — Reserva ${params.code}`,
      quantity: 1,
      unitPrice: amount,
      total: amount,
    },
  ];
}

export async function issueSimulatedInvoiceForPayment(
  params: {
    reservationId: string;
    paymentId: string;
    amount: number;
    paymentMethod: PaymentMethod;
  },
  database: Database = db
) {
  const [res] = await database
    .select({
      id: reservations.id,
      code: reservations.code,
      checkIn: reservations.checkIn,
      checkOut: reservations.checkOut,
      nights: reservations.nights,
      total: reservations.total,
      promoCode: reservations.promoCode,
      discountAmount: reservations.discountAmount,
      invoiceType: reservations.invoiceType,
      invoiceDni: reservations.invoiceDni,
      ruc: reservations.ruc,
      invoiceBusinessName: reservations.invoiceBusinessName,
      invoiceAddress: reservations.invoiceAddress,
      roomTypeName: roomTypes.name,
      guestFirst: guests.firstName,
      guestLast: guests.lastName,
      guestDocType: guests.docType,
      guestDocNumber: guests.docNumber,
    })
    .from(reservations)
    .innerJoin(roomTypes, eq(reservations.roomTypeId, roomTypes.id))
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .where(eq(reservations.id, params.reservationId))
    .limit(1);

  if (!res) {
    throw new Error("Reserva no encontrada para emitir comprobante.");
  }

  const series = res.invoiceType === "factura" ? "FS01" : "BS01";

  const [lastInv] = await database
    .select({ correlative: invoices.correlative })
    .from(invoices)
    .where(eq(invoices.series, series))
    .orderBy(desc(invoices.correlative))
    .limit(1);

  const correlative = (lastInv?.correlative ?? 0) + 1;
  const fullNumber = `${series}-${String(correlative).padStart(6, "0")}`;

  const breakdown = computeIgvBreakdown(params.amount);

  const [roomOrders, prevInvoices] = await Promise.all([
    database
      .select({
        code: orders.code,
        totalCents: orders.totalCents,
      })
      .from(orders)
      .where(
        and(
          eq(orders.reservationId, params.reservationId),
          ne(orders.status, "cancelado")
        )
      ),
    database
      .select({ total: invoices.total })
      .from(invoices)
      .where(
        and(
          eq(invoices.reservationId, params.reservationId),
          ne(invoices.status, "anulado")
        )
      ),
  ]);

  const previousInvoicedTotal = roundMoney(
    prevInvoices.reduce((s, inv) => s + toNumber(inv.total), 0)
  );

  const items = buildInvoiceItemsForPayment({
    code: res.code,
    roomTypeName: res.roomTypeName,
    nights: res.nights,
    checkIn: res.checkIn,
    checkOut: res.checkOut,
    reservationTotal: toNumber(res.total),
    previousInvoicedTotal,
    paymentAmount: breakdown.total,
    promoCode: res.promoCode,
    discountAmount: toNumber(res.discountAmount),
    roomOrders: roomOrders.map((o) => ({
      code: o.code,
      totalSoles: roundMoney(o.totalCents / 100),
    })),
  });

  const isFactura = res.invoiceType === "factura";
  const customerName = isFactura
    ? (res.invoiceBusinessName?.trim() || `${res.guestFirst} ${res.guestLast}`)
    : `${res.guestFirst} ${res.guestLast}`;
  const customerDocType = isFactura ? "RUC" : (res.guestDocType ?? "DNI");
  const customerDocNumber = isFactura
    ? (res.ruc ?? "00000000000")
    : (res.invoiceDni ?? res.guestDocNumber ?? "SIN DOC.");

  const [created] = await database
    .insert(invoices)
    .values({
      reservationId: res.id,
      paymentId: params.paymentId,
      type: res.invoiceType,
      series,
      correlative,
      fullNumber,
      customerName,
      customerDocType,
      customerDocNumber,
      customerAddress: isFactura ? (res.invoiceAddress ?? null) : null,
      items,
      subtotal: breakdown.subtotal.toFixed(2),
      igv: breakdown.igv.toFixed(2),
      total: breakdown.total.toFixed(2),
      totalInWords: amountToSpanishWords(breakdown.total),
      paymentMethod: params.paymentMethod,
      status: "emitido",
    })
    .returning();

  return created;
}

export async function getPaymentSettings(database: Database = db): Promise<{
  cancellationPolicy: string;
  unpaidCutoffTime: string;
  ownerWhatsapp: string;
  depositNights: number;
}> {
  const defaults = {
    cancellationPolicy: "Política de cancelación por confirmar con el propietario",
    unpaidCutoffTime: "18:00",
    ownerWhatsapp: "",
    depositNights: 1,
  };
  if (!process.env.DATABASE_URL) return defaults;

  try {
    const rows = await database.execute(
      sql`SELECT value FROM settings WHERE key = 'payment_settings' LIMIT 1`
    );
    const val = (rows[0] as { value?: Record<string, unknown> } | undefined)?.value;
    if (!val) return defaults;
    return {
      cancellationPolicy:
        typeof val.cancellationPolicy === "string" && val.cancellationPolicy.trim()
          ? val.cancellationPolicy.trim()
          : defaults.cancellationPolicy,
      unpaidCutoffTime:
        typeof val.unpaidCutoffTime === "string" && val.unpaidCutoffTime.trim()
          ? val.unpaidCutoffTime.trim()
          : defaults.unpaidCutoffTime,
      ownerWhatsapp:
        typeof val.ownerWhatsapp === "string" ? val.ownerWhatsapp.trim() : "",
      depositNights:
        typeof val.depositNights === "number" && val.depositNights >= 1
          ? val.depositNights
          : 1,
    };
  } catch {
    return defaults;
  }
}

export function toNumberSafe(v: string | number | null | undefined): number {
  return toNumber(v);
}
