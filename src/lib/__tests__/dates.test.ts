import { describe, expect, it } from "vitest";
import {
  addDaysISO,
  diffNights,
  formatDateLima,
  formatDateTimeLima,
  parseLimaDateInput,
  todayLimaISO,
} from "@/lib/dates";

describe("dates utilities (SPEC §1 America/Lima dd/mm/aaaa)", () => {
  it("formatea fechas ISO como dd/mm/aaaa sin desfase UTC", () => {
    expect(formatDateLima("2026-12-03")).toBe("03/12/2026");
    expect(formatDateLima("2026-01-09")).toBe("09/01/2026");
  });

  it("convierte timestamps UTC a zona America/Lima (UTC-5)", () => {
    // 2026-12-04 02:30 UTC corresponde al 03/12/2026 21:30 en Lima
    const utcLateNight = new Date("2026-12-04T02:30:00Z");
    expect(todayLimaISO(utcLateNight)).toBe("2026-12-03");
    expect(formatDateLima(utcLateNight)).toBe("03/12/2026");
    expect(formatDateTimeLima(utcLateNight)).toBe("03/12/2026 21:30");
  });

  it("calcula noches y suma días calendario correctamente", () => {
    expect(addDaysISO("2026-12-30", 3)).toBe("2027-01-02");
    expect(diffNights("2026-12-10", "2026-12-13")).toBe(3);
  });

  it("valida entradas dd/mm/aaaa e ISO", () => {
    expect(parseLimaDateInput("03/12/2026")).toBe("2026-12-03");
    expect(parseLimaDateInput("2026-12-03")).toBe("2026-12-03");
    expect(parseLimaDateInput("31/02/2026")).toBeNull();
    expect(parseLimaDateInput("texto")).toBeNull();
  });
});
