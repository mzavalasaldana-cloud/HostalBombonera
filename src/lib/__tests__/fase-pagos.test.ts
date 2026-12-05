import { describe, expect, it } from "vitest";
import {
  amountToSpanishWords,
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
});
