import { describe, expect, it } from "vitest";
import { computeRoomBoardState } from "@/lib/room-board";

describe("computeRoomBoardState", () => {
  const todayIso = "2026-12-08";

  it("retorna disponible cuando la habitación está libre y sin llegada confirmada hoy", () => {
    expect(
      computeRoomBoardState({
        rawStatus: "disponible",
        hasInHouse: false,
        hasConfirmedArrivalToday: false,
        todayIso,
      })
    ).toBe("disponible");
  });

  it("calcula reservada_hoy cuando la habitación está disponible y tiene reserva confirmada con check-in hoy", () => {
    expect(
      computeRoomBoardState({
        rawStatus: "disponible",
        hasInHouse: false,
        hasConfirmedArrivalToday: true,
        todayIso,
      })
    ).toBe("reservada_hoy");
  });

  it("retorna ocupada cuando está ocupada y su salida no es hoy", () => {
    expect(
      computeRoomBoardState({
        rawStatus: "ocupada",
        hasInHouse: true,
        inHouseCheckOut: "2026-12-10",
        hasConfirmedArrivalToday: false,
        todayIso,
      })
    ).toBe("ocupada");
  });

  it("calcula sale_hoy cuando está ocupada y su check-out es hoy", () => {
    expect(
      computeRoomBoardState({
        rawStatus: "ocupada",
        hasInHouse: true,
        inHouseCheckOut: todayIso,
        hasConfirmedArrivalToday: false,
        todayIso,
      })
    ).toBe("sale_hoy");
  });

  it("retorna limpieza y mantenimiento según rawStatus", () => {
    expect(
      computeRoomBoardState({
        rawStatus: "limpieza",
        hasInHouse: false,
        hasConfirmedArrivalToday: false,
        todayIso,
      })
    ).toBe("limpieza");

    expect(
      computeRoomBoardState({
        rawStatus: "mantenimiento",
        hasInHouse: false,
        hasConfirmedArrivalToday: false,
        todayIso,
      })
    ).toBe("mantenimiento");
  });
});
