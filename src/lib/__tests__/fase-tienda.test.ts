import { describe, expect, it } from "vitest";
import { calculateComplaintDeadlineStatus } from "@/lib/complaints";
import { formatPercentPe } from "@/lib/money";
import { canAccessPanelRoute } from "@/lib/permissions";
import { isPromotionCurrentlyActive } from "@/lib/promotions";
import { computeReservationBalance } from "@/lib/reservations";
import {
  computeNextStock,
  computeReservationTotalWithOrder,
  StoreError,
} from "@/lib/store";

describe("fase tienda: stock, saldo, 15 días hábiles, promociones y permisos", () => {
  it("el stock nunca baja de 0", () => {
    expect(computeNextStock(5, -5)).toBe(0);
    expect(computeNextStock(5, -3)).toBe(2);
    expect(() => computeNextStock(2, -3)).toThrowError(StoreError);
    expect(() => computeNextStock(0, -1)).toThrowError(StoreError);
  });

  it("pedido cargado a la habitación suma al total y al saldo de la reserva", () => {
    const newTotal = computeReservationTotalWithOrder("100.00", 1550); // + S/ 15,50
    expect(newTotal).toBe(115.5);
    expect(computeReservationBalance(newTotal, "50.00")).toBe(65.5);
  });

  it("calcula el plazo de 15 días hábiles excluyendo fines de semana y feriados", () => {
    // 2026-12-01 (martes): 15 días hábiles sin feriados sería 2026-12-22,
    // pero con 2026-12-08 y 2026-12-09 feriados pasa a 2026-12-24.
    const resGreen = calculateComplaintDeadlineStatus({
      createdAtISO: "2026-12-01",
      status: "nuevo",
      holidays: ["2026-12-08", "2026-12-09", "2026-12-25"],
      nowISO: "2026-12-02",
    });
    expect(resGreen.dueDateISO).toBe("2026-12-24");
    expect(resGreen.remainingBusinessDays).toBe(14);
    expect(resGreen.semaphore).toBe("green");

    const resAmber = calculateComplaintDeadlineStatus({
      createdAtISO: "2026-12-01",
      status: "en_atencion",
      holidays: ["2026-12-08", "2026-12-09", "2026-12-25"],
      nowISO: "2026-12-21",
    });
    expect(resAmber.remainingBusinessDays).toBe(3);
    expect(resAmber.semaphore).toBe("amber");

    const resRed = calculateComplaintDeadlineStatus({
      createdAtISO: "2026-12-01",
      status: "nuevo",
      holidays: ["2026-12-08", "2026-12-09", "2026-12-25"],
      nowISO: "2026-12-28",
    });
    expect(resRed.remainingBusinessDays).toBeLessThanOrEqual(0);
    expect(resRed.semaphore).toBe("red");
  });

  it("promociones solo activas dentro del rango de fechas", () => {
    const promo = {
      active: true,
      startsAt: "2026-12-01",
      endsAt: "2026-12-15",
    };
    expect(isPromotionCurrentlyActive(promo, "2026-11-30")).toBe(false);
    expect(isPromotionCurrentlyActive(promo, "2026-12-05")).toBe(true);
    expect(isPromotionCurrentlyActive(promo, "2026-12-16")).toBe(false);
    expect(
      isPromotionCurrentlyActive({ ...promo, active: false }, "2026-12-05")
    ).toBe(false);
  });

  it("permisos por rol para módulos nuevos", () => {
    expect(canAccessPanelRoute("recepcion", "/panel/productos")).toBe(true);
    expect(canAccessPanelRoute("recepcion", "/panel/pedidos")).toBe(true);
    expect(canAccessPanelRoute("recepcion", "/panel/reclamaciones")).toBe(true);
    expect(canAccessPanelRoute("recepcion", "/panel/promociones")).toBe(false);
    expect(canAccessPanelRoute("propietario", "/panel/promociones")).toBe(true);
  });

  it("formatea porcentajes en formato peruano con coma y espacio", () => {
    expect(formatPercentPe(14.8)).toBe("14,8 %");
    expect(formatPercentPe(0)).toBe("0,0 %");
  });
});
