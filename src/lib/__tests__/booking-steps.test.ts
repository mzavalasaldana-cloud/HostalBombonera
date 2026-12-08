import { describe, expect, it } from "vitest";
import { resolveBookingStep } from "@/lib/booking-steps";

describe("resolveBookingStep", () => {
  it("retorna 1 (Habitación) por defecto o cuando rawStep es 1", () => {
    expect(resolveBookingStep(1)).toBe(1);
    expect(resolveBookingStep("1")).toBe(1);
    expect(resolveBookingStep(undefined)).toBe(1);
    expect(resolveBookingStep(null)).toBe(1);
  });

  it("retorna 2 (Tus datos) cuando el paso es 2", () => {
    expect(resolveBookingStep(2)).toBe(2);
    expect(resolveBookingStep("2")).toBe(2);
  });

  it("retorna 3 (Pago) cuando el paso es 3, 4 (compatibilidad) o existe hold", () => {
    expect(resolveBookingStep(3)).toBe(3);
    expect(resolveBookingStep("3")).toBe(3);
    expect(resolveBookingStep(4)).toBe(3);
    expect(resolveBookingStep("4")).toBe(3);
    expect(resolveBookingStep(1, true)).toBe(3);
  });
});
