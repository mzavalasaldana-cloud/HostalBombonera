import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth-token";
import {
  computePeriodMetrics,
  evaluateTrafficLight,
  getPreviousPeriodRange,
} from "@/lib/kpi";
import { proxy } from "@/proxy";

describe("módulo KPI y semáforos (SPEC §9)", () => {
  it("evalúa semáforo estándar (más es mejor) y cambia de color al cambiar la meta", () => {
    expect(evaluateTrafficLight(20, 15, "higher_better")).toBe("green");
    expect(evaluateTrafficLight(15, 15, "higher_better")).toBe("green");
    expect(evaluateTrafficLight(12, 15, "higher_better")).toBe("amber"); // 80% de 15 = 12
    expect(evaluateTrafficLight(11.9, 15, "higher_better")).toBe("red");

    // Cambiar la meta de 15 a 25 cambia el valor 20 de verde a ámbar
    expect(evaluateTrafficLight(20, 25, "higher_better")).toBe("amber");
    // Cambiar la meta a 30 lo pasa a rojo (20 < 24)
    expect(evaluateTrafficLight(20, 30, "higher_better")).toBe("red");
  });

  it("evalúa semáforo invertido para cancelaciones y no shows (menos es mejor)", () => {
    expect(evaluateTrafficLight(8, 10, "lower_better")).toBe("green");
    expect(evaluateTrafficLight(10, 10, "lower_better")).toBe("green");
    expect(evaluateTrafficLight(12, 10, "lower_better")).toBe("amber"); // 10 / 0.8 = 12.5
    expect(evaluateTrafficLight(13, 10, "lower_better")).toBe("red");
  });

  it("calcula el rango del periodo anterior con igual cantidad de días", () => {
    expect(getPreviousPeriodRange("2026-12-01", "2026-12-31")).toEqual({
      prevFrom: "2026-10-31",
      prevTo: "2026-11-30",
      days: 31,
    });
  });

  it("calcula ocupación %, ADR, RevPAR, % digitales, WhatsApp y cancelaciones con exactitud", () => {
    const result = computePeriodMetrics({
      from: "2026-12-01",
      to: "2026-12-10", // 10 días × 12 hab = 120 noches disponibles
      activeRoomsCount: 12,
      reservationsInPeriod: [
        // 2 noches × S/ 50 = S/ 100 (web - digital)
        {
          checkIn: "2026-12-01",
          checkOut: "2026-12-03",
          total: "100.00",
          status: "finalizada",
          channel: "web",
        },
        // 4 noches × S/ 70 = S/ 280 (whatsapp - digital)
        {
          checkIn: "2026-12-02",
          checkOut: "2026-12-06",
          total: "280.00",
          status: "confirmada",
          channel: "whatsapp",
        },
        // 3 noches × S/ 50 = S/ 150, pero inicia el 09 y sale el 12 -> solo 2 noches caen dentro [01..10]
        {
          checkIn: "2026-12-09",
          checkOut: "2026-12-12",
          total: "150.00",
          status: "en_casa",
          channel: "recepcion",
        },
        // 1 cancelada dentro del periodo
        {
          checkIn: "2026-12-05",
          checkOut: "2026-12-06",
          total: "50.00",
          status: "cancelada",
          channel: "telefono",
        },
      ],
      conversationsInPeriod: [
        { handoff: false },
        { handoff: false },
        { handoff: true },
        { handoff: false },
      ],
    });

    const m = result.metrics;
    // Noches vendidas dentro [01..10]: 2 + 4 + 2 = 8 de 120 disponibles = 6.67%
    expect(m.nightsSold).toBe(8);
    expect(m.nightsAvailable).toBe(120);
    expect(m.occupancyPct).toBe(6.67);

    // Ingreso estancias prorrateado: 100 + 280 + 100 = S/ 480
    expect(m.stayRevenue).toBe(480);
    expect(m.adr).toBe(60); // 480 / 8
    expect(m.revPar).toBe(4); // 480 / 120

    // Reservas válidas en rango: 3 (web, whatsapp, recepcion); digitales: 2 (66.67%)
    expect(m.validReservationsCount).toBe(3);
    expect(m.digitalReservationsCount).toBe(2);
    expect(m.digitalReservationsPct).toBe(66.67);

    // Total registradas en rango: 4; canceladas: 1 (25%)
    expect(m.totalReservationsCount).toBe(4);
    expect(m.cancelAndNoShowCount).toBe(1);
    expect(m.cancelAndNoShowPct).toBe(25);

    // WhatsApp: 4 conversaciones, 3 sin derivar (75%), 1 reserva WA (25%)
    expect(m.waConversationsCount).toBe(4);
    expect(m.waBotResolvedPct).toBe(75);
    expect(m.waConversionPct).toBe(25);
    expect(result.dailyOccupancy).toHaveLength(10);
  });

  it("recepcion no puede abrir /panel/kpi ni /panel/ajustes", async () => {
    const recToken = await signSessionToken({
      userId: "u-rec",
      email: "recepcion@bombonera.test",
      name: "Lucía",
      role: "recepcion",
    });

    const kpiReq = new NextRequest("http://localhost:3000/panel/kpi", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${recToken}` },
    });
    const kpiRes = await proxy(kpiReq);
    expect(kpiRes.status).toBe(307);
    expect(kpiRes.headers.get("location")).toContain("/panel?error=sin_permiso");

    const ajustesReq = new NextRequest("http://localhost:3000/panel/ajustes", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${recToken}` },
    });
    const ajustesRes = await proxy(ajustesReq);
    expect(ajustesRes.status).toBe(307);
    expect(ajustesRes.headers.get("location")).toContain("/panel?error=sin_permiso");
  });
});
