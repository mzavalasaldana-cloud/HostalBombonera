import { describe, expect, it } from "vitest";
import { formatMoney, roundMoney, toNumber } from "@/lib/money";

describe("money utilities (SPEC §1)", () => {
  it("formatea soles con separador de miles por espacio y coma decimal", () => {
    expect(formatMoney(1234.5)).toBe("S/ 1 234,50");
    expect(formatMoney(50)).toBe("S/ 50,00");
    expect(formatMoney(0)).toBe("S/ 0,00");
    expect(formatMoney("70.00")).toBe("S/ 70,00");
    expect(formatMoney(1000000.25)).toBe("S/ 1 000 000,25");
  });

  it("maneja montos negativos y valores nulos", () => {
    expect(formatMoney(-1234.5)).toBe("-S/ 1 234,50");
    expect(formatMoney(null)).toBe("S/ 0,00");
    expect(formatMoney(undefined)).toBe("S/ 0,00");
  });

  it("convierte y redondea correctamente a 2 decimales", () => {
    expect(toNumber("150.75")).toBe(150.75);
    expect(toNumber("")).toBe(0);
    expect(roundMoney(10.005)).toBe(10.01);
  });
});
