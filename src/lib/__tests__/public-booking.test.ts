import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import {
  auditLog,
  consents,
  guests,
  reservations,
  rooms,
  roomTypes,
} from "@/db/schema";
import type { Database } from "@/lib/db";
import {
  computeReceptionHoldExpiry,
  createWebReservationHold,
  submitWebPaymentChoice,
} from "@/lib/public-booking";
import { ReservationRuleError } from "@/lib/reservations";
import {
  extractUtmFromSearchParams,
  parseUtmCookie,
  serializeUtmCookie,
  UTM_COOKIE_NAME,
} from "@/lib/utm";
import { proxy } from "@/proxy";

describe("web pública, UTM y motor de reservas (SPEC §6-7)", () => {
  it("extrae y serializa parámetros UTM de la URL y proxy guarda cookie de sesión", async () => {
    const params = new URLSearchParams(
      "utm_source=instagram&utm_medium=stories&utm_campaign=verano"
    );
    const utm = extractUtmFromSearchParams(params);
    expect(utm).toEqual({
      utmSource: "instagram",
      utmMedium: "stories",
      utmCampaign: "verano",
    });
    expect(parseUtmCookie(serializeUtmCookie(utm!))).toEqual(utm);

    const req = new NextRequest(
      "http://localhost:3000/?utm_source=tiktok&utm_medium=video&utm_campaign=chepen"
    );
    const res = await proxy(req);
    const setCookie = res.cookies.get(UTM_COOKIE_NAME);
    expect(setCookie).toBeDefined();
    expect(parseUtmCookie(setCookie?.value)).toEqual({
      utmSource: "tiktok",
      utmMedium: "video",
      utmCampaign: "chepen",
    });
  });

  it("exige aceptar privacidad (sin premarcar) y crea reserva web con hold de 15 min y UTM", async () => {
    const insertedConsents: Array<Record<string, unknown>> = [];
    const updatedRes: Array<Record<string, unknown>> = [];
    const createdResRow = {
      id: "res-web-1",
      code: "LB-WEB1",
      guestId: "guest-w1",
      roomId: "room-101",
      roomTypeId: "type-mat",
      checkIn: "2027-02-10",
      checkOut: "2027-02-12",
      total: "100.00",
      deposit: "50.00",
      paid: "0.00",
      status: "pendiente_pago",
      channel: "web",
      holdExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
    };

    const fakeTx = {
      select() {
        return {
          from(table: unknown) {
            return {
              where() {
                if (table === guests) return { limit: async () => [] };
                if (table === roomTypes) {
                  return {
                    limit: async () => [
                      {
                        id: "type-mat",
                        code: "MAT",
                        name: "Matrimonial",
                        capacity: 2,
                        basePrice: "50.00",
                      },
                    ],
                  };
                }
                if (table === rooms) {
                  return {
                    orderBy: async () => [
                      {
                        id: "room-101",
                        number: "101",
                        floor: 1,
                        roomTypeId: "type-mat",
                        status: "disponible",
                      },
                    ],
                  };
                }
                return Promise.resolve([]);
              },
            };
          },
        };
      },
      insert(table: unknown) {
        return {
          values(payload: Record<string, unknown>) {
            if (table === guests) {
              return { returning: async () => [{ id: "guest-w1" }] };
            }
            if (table === consents) {
              insertedConsents.push(payload);
            }
            if (table === reservations) {
              return { returning: async () => [createdResRow] };
            }
            if (table === auditLog) {
              return Promise.resolve([payload]);
            }
            return Promise.resolve([payload]);
          },
        };
      },
      update(table: unknown) {
        return {
          set(payload: Record<string, unknown>) {
            return {
              where() {
                if (table === reservations) {
                  updatedRes.push(payload);
                  Object.assign(createdResRow, payload);
                  return { returning: async () => [createdResRow] };
                }
                return { returning: async () => [] };
              },
            };
          },
        };
      },
    };

    const fakeDb = {
      async transaction<T>(fn: (tx: typeof fakeTx) => Promise<T>): Promise<T> {
        return fn(fakeTx);
      },
    } as unknown as Database;

    await expect(
      createWebReservationHold(
        {
          roomTypeId: "type-mat",
          checkIn: "2027-02-10",
          checkOut: "2027-02-12",
          adults: 2,
          children: 0,
          firstName: "Ana",
          lastName: "Rojas",
          phone: "906849277",
          invoiceType: "boleta",
          acceptPrivacy: false,
          acceptPromotions: false,
          utm: { utmSource: null, utmMedium: null, utmCampaign: null },
        },
        fakeDb
      )
    ).rejects.toThrowError(ReservationRuleError);

    const okResult = await createWebReservationHold(
      {
        roomTypeId: "type-mat",
        checkIn: "2027-02-10",
        checkOut: "2027-02-12",
        adults: 2,
        children: 0,
        firstName: "Ana",
        lastName: "Rojas",
        phone: "906849277",
        invoiceType: "boleta",
        acceptPrivacy: true,
        acceptPromotions: true,
        utm: {
          utmSource: "facebook",
          utmMedium: "social",
          utmCampaign: "chepen",
        },
      },
      fakeDb
    );

    expect(okResult.reservation.channel).toBe("web");
    expect(insertedConsents).toHaveLength(2);
    expect(updatedRes.some((u) => u.utmSource === "facebook")).toBe(true);
  });

  it("calcula vencimiento de pago en recepción = hora de llegada + 2 h", () => {
    const now = new Date("2026-12-03T15:00:00Z"); // 10:00 Lima
    const expiry = computeReceptionHoldExpiry("2026-12-05", "15:00", now);
    // 2026-12-05 15:00 Lima + 2 h = 17:00 Lima = 22:00 UTC
    expect(expiry.toISOString()).toBe("2026-12-05T22:00:00.000Z");
  });

  it("pago en recepción exige hora de llegada; Yape/Plin simulado deja en pendiente_pago", async () => {
    const resRow = {
      id: "res-1",
      code: "LB-PAY1",
      checkIn: "2027-03-10",
      status: "pendiente_pago" as const,
      holdExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
      arrivalTime: null as string | null,
      notes: null as string | null,
    };

    const fakeTx = {
      select() {
        return {
          from() {
            return {
              where() {
                return { limit: async () => [resRow] };
              },
            };
          },
        };
      },
      update() {
        return {
          set(payload: Record<string, unknown>) {
            Object.assign(resRow, payload);
            return {
              where() {
                return { returning: async () => [resRow] };
              },
            };
          },
        };
      },
      insert() {
        return {
          values: async () => [],
        };
      },
    };

    const fakeDb = {
      async transaction<T>(fn: (tx: typeof fakeTx) => Promise<T>): Promise<T> {
        return fn(fakeTx);
      },
    } as unknown as Database;

    await expect(
      submitWebPaymentChoice(
        { code: "LB-PAY1", mode: "recepcion", arrivalTime: "" },
        fakeDb
      )
    ).rejects.toThrowError(/hora estimada de llegada/i);

    const updated = await submitWebPaymentChoice(
      { code: "LB-PAY1", mode: "yape_plin", operationRef: "OP-123" },
      fakeDb
    );
    expect(updated.status).toBe("pendiente_pago");
    expect(updated.notes).toContain("Yape/Plin");
  });
});
