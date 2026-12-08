import { describe, expect, it } from "vitest";
import {
  formatRouteDistance,
  formatRouteDuration,
  haversineKm,
  translateOsrmManeuver,
} from "@/lib/routing";

describe("Utilidades de ruta OSRM y distancia (Haversine)", () => {
  it("calcula la distancia aproximada en km con haversineKm", () => {
    // Distancia aproximada Chepén -> Guadalupe (~10 km)
    const d = haversineKm(-7.2266, -79.4292, -7.245, -79.475);
    expect(d).toBeGreaterThan(4);
    expect(d).toBeLessThan(10);

    // Mismo punto = 0 km
    expect(haversineKm(-7.2266, -79.4292, -7.2266, -79.4292)).toBeCloseTo(0, 5);
  });

  it("traduce maniobras OSRM al español e inglés", () => {
    expect(
      translateOsrmManeuver(
        {
          distance: 120,
          duration: 20,
          name: "Calle Arequipa",
          maneuver: { type: "turn", modifier: "left" },
        },
        "es"
      )
    ).toBe("Girar a la izquierda hacia Calle Arequipa");

    expect(
      translateOsrmManeuver(
        {
          distance: 300,
          duration: 35,
          name: "Av. Gonzáles Prada",
          maneuver: { type: "continue", modifier: "straight" },
        },
        "es"
      )
    ).toBe("Continuar recto hacia Av. Gonzáles Prada");

    expect(
      translateOsrmManeuver(
        {
          distance: 0,
          duration: 0,
          maneuver: { type: "arrive" },
        },
        "es"
      )
    ).toBe("Llegar al destino");

    expect(
      translateOsrmManeuver(
        {
          distance: 150,
          duration: 25,
          name: "Main St",
          maneuver: { type: "turn", modifier: "right" },
        },
        "en"
      )
    ).toBe("Turn right onto Main St");
  });

  it("formatea distancia y duración correctamente", () => {
    expect(formatRouteDistance(450, "es")).toBe("450 m");
    expect(formatRouteDistance(2350, "es")).toBe("2,4 km");
    expect(formatRouteDistance(2350, "en")).toBe("2.4 km");
    expect(formatRouteDuration(420, "es")).toBe("7 min");
    expect(formatRouteDuration(4500, "es")).toBe("1 h 15 min");
  });
});
