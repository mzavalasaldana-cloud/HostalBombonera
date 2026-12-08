import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import {
  auditLog,
  consents,
  guests,
  reservations,
  rooms,
  roomTypes,
} from "@/db/schema";
import type { Database } from "@/lib/db";
import { paymentStepSchema } from "@/lib/booking-schemas";
import {
  generateReservationCode,
  isBlockingReservation,
  releaseExpiredHolds,
} from "@/lib/availability";
import { matchesPhoneLast4 } from "@/lib/booking-access";
import {
  computeReceptionHoldExpiry,
  computeReportedPaymentHoldExpiry,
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

  it("genera códigos LB- de 8 caracteres sin ambigüedad (sin O/0/I/1) y valida últimos 4 dígitos", () => {
    for (let i = 0; i < 20; i++) {
      const code = generateReservationCode();
      expect(code).toMatch(/^LB-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);
      expect(code).not.toMatch(/[O0I1]/);
    }

    expect(matchesPhoneLast4("+51987654321", "4321")).toBe(true);
    expect(matchesPhoneLast4("987654321", "4321")).toBe(true);
    expect(matchesPhoneLast4("+51987654321", "0000")).toBe(false);
    expect(matchesPhoneLast4("+51987654321", "432")).toBe(false);
  });

  it("pago reportado Yape/Plin extiende hold a 24 h (o check-in si es antes), marca paymentReported y nunca es cancelado por releaseExpiredHolds", async () => {
    const now = new Date("2026-12-03T15:00:00.000Z"); // 10:00 Lima

    // Caso 1: check-in lejano -> extiende 24 h exactas
    expect(
      computeReportedPaymentHoldExpiry("2026-12-06", now, "13:00").toISOString()
    ).toBe("2026-12-04T15:00:00.000Z");

    // Caso 2: check-in mañana a las 13:00 Lima (18:00 UTC = +27h) vs hoy 22:00 Lima
    const lateNow = new Date("2026-12-04T03:00:00.000Z"); // 22:00 Lima del 3 dic
    // Check-in 4 dic 13:00 Lima = 18:00 UTC (15h después, antes de 24h)
    expect(
      computeReportedPaymentHoldExpiry("2026-12-04", lateNow, "13:00").toISOString()
    ).toBe("2026-12-04T18:00:00.000Z");

    const resRow = {
      id: "res-reported-1",
      code: "LB-ABCDEF23",
      checkIn: "2026-12-06",
      status: "pendiente_pago" as const,
      paymentReported: false,
      holdExpiresAt: new Date(now.getTime() + 10 * 60 * 1000),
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
        return { values: async () => [] };
      },
    };

    const fakeDb = {
      async transaction<T>(fn: (tx: typeof fakeTx) => Promise<T>): Promise<T> {
        return fn(fakeTx);
      },
    } as unknown as Database;

    const updated = await submitWebPaymentChoice(
      {
        code: "LB-ABCDEF23",
        mode: "yape_plin",
        operationRef: "OP-999",
        now,
      },
      fakeDb
    );

    expect(updated.status).toBe("pendiente_pago");
    expect(updated.paymentReported).toBe(true);
    expect(updated.holdExpiresAt?.toISOString()).toBe("2026-12-04T15:00:00.000Z");
    expect(updated.notes).toContain("Yape/Plin");

    // Aunque pase el holdExpiresAt, una reserva con paymentReported=true sigue bloqueando habitación
    const afterExpiry = new Date("2026-12-05T00:00:00.000Z");
    expect(isBlockingReservation(updated, afterExpiry)).toBe(true);

    // Simulación en memoria de releaseExpiredHolds filtrando solo paymentReported === false
    const inMemoryRows = [
      {
        id: "r-unreported-expired",
        status: "pendiente_pago" as const,
        paymentReported: false,
        holdExpiresAt: new Date("2026-12-03T14:00:00.000Z"),
      },
      {
        id: updated.id,
        status: updated.status,
        paymentReported: updated.paymentReported,
        holdExpiresAt: updated.holdExpiresAt,
      },
    ];

    const fakeReleaseDb = {
      update() {
        return {
          set(patch: Record<string, unknown>) {
            return {
              where(whereExpr: unknown) {
                // Verificamos la consulta SQL real generada por Drizzle ORM
                const query = new PgDialect().sqlToQuery(whereExpr as SQL);
                expect(query.sql).toContain('"payment_reported"');
                expect(query.params).toContain(false);
                const affected = inMemoryRows.filter(
                  (r) =>
                    r.status === "pendiente_pago" &&
                    r.paymentReported === false &&
                    r.holdExpiresAt !== null &&
                    r.holdExpiresAt <= afterExpiry
                );
                for (const r of affected) {
                  Object.assign(r, { status: patch.status });
                }
                return {
                  returning: async () => affected.map((r) => ({ id: r.id })),
                };
              },
            };
          },
        };
      },
    } as unknown as Database;

    const releasedCount = await releaseExpiredHolds(fakeReleaseDb, afterExpiry);
    expect(releasedCount).toBe(1);
    expect(inMemoryRows[0].status).toBe("cancelada");
    expect(inMemoryRows[1].status).toBe("pendiente_pago");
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

  it("paymentStepSchema valida declaredAmount=0 en recepcion y exige >0 en yape_plin", () => {
    const recZero = paymentStepSchema.safeParse({
      code: "LB-1234",
      mode: "recepcion",
      declaredAmount: "0.00",
      arrivalTime: "15:00",
    });
    expect(recZero.success).toBe(true);

    const yapeZero = paymentStepSchema.safeParse({
      code: "LB-1234",
      mode: "yape_plin",
      declaredAmount: "0",
    });
    expect(yapeZero.success).toBe(false);
    if (!yapeZero.success) {
      expect(yapeZero.error.issues[0]?.message).toContain("mayor a 0");
    }

    const yapeOk = paymentStepSchema.safeParse({
      code: "LB-1234",
      mode: "yape_plin",
      declaredAmount: "50",
    });
    expect(yapeOk.success).toBe(true);
  });
});
