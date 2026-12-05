import { describe, expect, it } from "vitest";
import {
  amountToSpanishWords,
  buildInvoiceItemsForPayment,
  computeIgvBreakdown,
  validateRucWithCheckDigit,
} from "@/lib/billing";
import {
  detectRealProofMimeType,
  MAX_PROOF_FILE_BYTES,
  validateProofInput,
} from "@/lib/payment-proofs";
import { canAccessPanelRoute } from "@/lib/permissions";
import { RESERVATION_STATUS_LABELS } from "@/lib/ui-labels";
import { pickLocalizedField } from "@/lib/i18n-helpers";

function makePngBuffer(): Buffer {
  const buf = Buffer.alloc(32);
  buf[0] = 0x89;
  buf[1] = 0x50;
  buf[2] = 0x4e;
  buf[3] = 0x47;
  buf[4] = 0x0d;
  buf[5] = 0x0a;
  buf[6] = 0x1a;
  buf[7] = 0x0a;
  return buf;
}

function makePdfBuffer(): Buffer {
  return Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n", "ascii");
}

describe("Fase Pagos + Comprobantes + i18n", () => {
  it("detectRealProofMimeType valida magic bytes reales y rechaza archivos falsos", () => {
    expect(detectRealProofMimeType(makePngBuffer())).toBe("image/png");
    expect(detectRealProofMimeType(makePdfBuffer())).toBe("application/pdf");
    expect(detectRealProofMimeType(Buffer.from("MZ fake exe content"))).toBeNull();
  });

  it("validateProofInput exige archivo válido y nombre del pagador", () => {
    const validPng = makePngBuffer();

    expect(() =>
      validateProofInput({
        payerName: "",
        declaredAmount: 50,
        method: "yape",
        paymentTime: "14:30",
        fileBuffer: validPng,
      })
    ).toThrow(/nombre/i);

    expect(() =>
      validateProofInput({
        payerName: "Juan Pérez",
        declaredAmount: 50,
        method: "yape",
        paymentTime: "14:30",
        fileBuffer: null,
      })
    ).toThrow(/captura|comprobante/i);

    expect(() =>
      validateProofInput({
        payerName: "Juan Pérez",
        declaredAmount: 50,
        method: "yape",
        paymentTime: "14:30",
        fileBuffer: Buffer.from("texto plano malicioso con extensión .png"),
      })
    ).toThrow(/JPG|PNG|WEBP|PDF/i);

    const oversized = Buffer.alloc(MAX_PROOF_FILE_BYTES + 10);
    oversized[0] = 0xff;
    oversized[1] = 0xd8;
    oversized[2] = 0xff;
    expect(() =>
      validateProofInput({
        payerName: "Juan Pérez",
        declaredAmount: 50,
        method: "plin",
        paymentTime: "14:35",
        fileBuffer: oversized,
      })
    ).toThrow(/5 MB/i);

    const ok = validateProofInput({
      payerName: "Juan Pérez",
      declaredAmount: 100,
      method: "yape",
      paymentTime: "14:40",
      fileBuffer: validPng,
    });
    expect(ok.mimeType).toBe("image/png");
    expect(ok.payerName).toBe("Juan Pérez");
    expect(ok.declaredAmount).toBe(100);
  });

  it("validateRucWithCheckDigit valida dígito verificador SUNAT (módulo 11)", () => {
    expect(validateRucWithCheckDigit("20100070970")).toBe(true);
    expect(validateRucWithCheckDigit("20100070971")).toBe(false);
    expect(validateRucWithCheckDigit("99100070970")).toBe(false);
    expect(validateRucWithCheckDigit("123456")).toBe(false);
  });

  it("computeIgvBreakdown y amountToSpanishWords calculan IGV 18% y monto en letras", () => {
    const igv = computeIgvBreakdown(118);
    expect(igv.subtotal).toBe(100);
    expect(igv.igv).toBe(18);
    expect(igv.total).toBe(118);

    expect(amountToSpanishWords(100)).toBe("CIEN CON 00/100 SOLES");
    expect(amountToSpanishWords(50.5)).toBe("CINCUENTA CON 50/100 SOLES");
  });

  it("permisos y etiquetas incluyen /panel/pagos-por-verificar y pago_observado", () => {
    expect(canAccessPanelRoute("recepcion", "/panel/pagos-por-verificar")).toBe(
      true
    );
    expect(
      canAccessPanelRoute("propietario", "/panel/pagos-por-verificar")
    ).toBe(true);
    expect(RESERVATION_STATUS_LABELS.pago_observado).toBe("Pago observado");
  });

  it("pickLocalizedField marca contenido sin traducción como Spanish only en EN", () => {
    const fallback = pickLocalizedField("Título en español", null, "en");
    expect(fallback.text).toBe("Título en español");
    expect(fallback.spanishOnly).toBe(true);

    const translated = pickLocalizedField(
      "Título en español",
      "English Title",
      "en"
    );
    expect(translated.text).toBe("English Title");
    expect(translated.spanishOnly).toBe(false);
  });

  it("buildInvoiceItemsForPayment refleja adelanto, saldo + consumos y pago completo, y suma igual al total pagado", () => {
    const adelanto = buildInvoiceItemsForPayment({
      code: "LB-ABCDEFGH",
      roomTypeName: "Habitación Matrimonial",
      nights: 2,
      checkIn: "2026-12-04",
      checkOut: "2026-12-06",
      reservationTotal: 100,
      previousInvoicedTotal: 0,
      paymentAmount: 50,
      roomOrders: [],
    });
    expect(adelanto).toHaveLength(1);
    expect(adelanto[0]?.description).toContain(
      "Adelanto de hospedaje — Hab. Matrimonial, noche 1 de 2 (04/12 al 06/12) — Reserva LB-ABCDEFGH"
    );

    const saldoConConsumos = buildInvoiceItemsForPayment({
      code: "LB-ABCDEFGH",
      roomTypeName: "Habitación Matrimonial",
      nights: 2,
      checkIn: "2026-12-04",
      checkOut: "2026-12-06",
      reservationTotal: 118,
      previousInvoicedTotal: 50,
      paymentAmount: 68,
      roomOrders: [{ code: "PED-1234", totalSoles: 18 }],
    });
    expect(saldoConConsumos).toHaveLength(2);
    expect(saldoConConsumos[0]?.description).toContain(
      "Saldo de hospedaje — noche 2 de 2"
    );
    expect(saldoConConsumos[1]?.description).toContain(
      "Consumo Bar y Tienda — Pedido PED-1234"
    );

    const sumNonVoided =
      adelanto.reduce((s, i) => s + i.total, 0) +
      saldoConConsumos.reduce((s, i) => s + i.total, 0);
    expect(sumNonVoided).toBe(118);

    const fullPay = buildInvoiceItemsForPayment({
      code: "LB-ZZZZ9999",
      roomTypeName: "Habitación Doble",
      nights: 2,
      checkIn: "2026-12-04",
      checkOut: "2026-12-06",
      reservationTotal: 140,
      previousInvoicedTotal: 0,
      paymentAmount: 140,
      roomOrders: [],
    });
    expect(fullPay).toHaveLength(1);
    expect(fullPay[0]?.description).toContain("Hospedaje — 2 noches");
    expect(fullPay[0]?.total).toBe(140);
  });
});
