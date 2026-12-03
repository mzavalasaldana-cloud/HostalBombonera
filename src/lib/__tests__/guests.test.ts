import { describe, expect, it } from "vitest";
import {
  auditLog,
  benefits,
  guests,
  reservations,
  rooms,
  roomTypes,
} from "@/db/schema";
import type { Database } from "@/lib/db";
import {
  applyNightDiscountBenefit,
  buildWhatsAppChatUrl,
  escapeCsvField,
  hasActivePromoConsent,
  normalizePhoneE164,
  revokePromotionalConsent,
} from "@/lib/guests";
import { createPanelReservation } from "@/lib/reservations";

describe("CRM huéspedes, fidelización y consentimientos (SPEC §6.7-6.8)", () => {
  it("normaliza celulares peruanos a E.164 y arma enlaces wa.me", () => {
    expect(normalizePhoneE164("906 849 277")).toBe("+51906849277");
    expect(normalizePhoneE164("51906849277")).toBe("+51906849277");
    expect(normalizePhoneE164("+51906849277")).toBe("+51906849277");
    expect(normalizePhoneE164("   ")).toBeNull();

    const url = buildWhatsAppChatUrl("906849277", "Lucía");
    expect(url).toContain("https://wa.me/51906849277?text=");
    expect(url).toContain("Luc%C3%ADa");
  });

  it("evalúa vigencia de consentimiento de promociones y revocación", () => {
    expect(
      hasActivePromoConsent([
        { purpose: "reserva", granted: true, revokedAt: null },
      ])
    ).toBe(false);

    expect(
      hasActivePromoConsent([
        { purpose: "promociones", granted: true, revokedAt: null },
      ])
    ).toBe(true);

    expect(
      hasActivePromoConsent([
        { purpose: "promociones", granted: false, revokedAt: new Date() },
      ])
    ).toBe(false);
  });

  it("aplica descuento de 1 noche por beneficio noche_descuento", () => {
    expect(
      applyNightDiscountBenefit({ total: 150, nightlyRate: 50 })
    ).toEqual({
      discount: 50,
      finalTotal: 100,
    });

    expect(
      applyNightDiscountBenefit({ total: 70, nightlyRate: 70 })
    ).toEqual({
      discount: 70,
      finalTotal: 0,
    });
  });

  it("escapa campos CSV con comillas, comas o saltos de línea", () => {
    expect(escapeCsvField("Normal")).toBe("Normal");
    expect(escapeCsvField('Texto, con "comillas"')).toBe(
      '"Texto, con ""comillas"""'
    );
    expect(escapeCsvField(null)).toBe("");
  });

  it("revocar promociones marca revokedAt y registra en audit_log", async () => {
    const audits: Array<Record<string, unknown>> = [];
    const updatedPayload: Array<Record<string, unknown>> = [];

    const fakeTx = {
      update() {
        return {
          set(payload: Record<string, unknown>) {
            updatedPayload.push(payload);
            return {
              where() {
                return {
                  returning: async () => [{ id: "consent-1" }],
                };
              },
            };
          },
        };
      },
      insert() {
        return {
          values(payload: Record<string, unknown>) {
            audits.push(payload);
            return Promise.resolve([payload]);
          },
        };
      },
    };

    const fakeDb = {
      async transaction<T>(fn: (tx: typeof fakeTx) => Promise<T>): Promise<T> {
        return fn(fakeTx);
      },
    } as unknown as Database;

    const count = await revokePromotionalConsent(
      { guestId: "guest-1", userId: "user-rec" },
      fakeDb
    );

    expect(count).toBe(1);
    expect(updatedPayload[0]?.granted).toBe(false);
    expect(updatedPayload[0]?.revokedAt).toBeInstanceOf(Date);
    expect(audits[0]?.action).toBe("revocar_consentimiento_promociones");
  });

  it("aplica beneficio noche_descuento en createPanelReservation y lo marca como usado", async () => {
    const state = {
      benefit: {
        id: "ben-1",
        guestId: "guest-freq",
        type: "noche_descuento",
        usedAt: null as Date | null,
        reservationId: null as string | null,
      },
      reservation: {
        id: "res-new",
        code: "LB-NEW1",
        total: "150.00",
        deposit: "50.00",
        notes: null as string | null,
      },
      audits: [] as Array<Record<string, unknown>>,
    };

    const fakeTx = {
      select() {
        return {
          from(table: unknown) {
            return {
              where() {
                if (table === guests) {
                  return {
                    limit: async () => [
                      {
                        id: "guest-freq",
                        firstName: "Rosa",
                        lastName: "Torres",
                        staysCount: 5,
                        isFrequent: true,
                      },
                    ],
                  };
                }
                if (table === benefits) {
                  return {
                    limit: async () => [state.benefit],
                  };
                }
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
            if (table === reservations) {
              return {
                returning: async () => [state.reservation],
              };
            }
            if (table === auditLog) {
              state.audits.push(payload);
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
                  Object.assign(state.reservation, payload);
                  return {
                    returning: async () => [state.reservation],
                  };
                }
                if (table === benefits) {
                  Object.assign(state.benefit, payload);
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

    const result = await createPanelReservation(
      {
        existingGuestId: "guest-freq",
        applyBenefitId: "ben-1",
        firstName: "Rosa",
        lastName: "Torres",
        roomTypeId: "type-mat",
        checkIn: "2027-01-10",
        checkOut: "2027-01-13", // 3 noches × S/ 50 = S/ 150 -> con beneficio = S/ 100
        adults: 2,
        children: 0,
        channel: "recepcion",
        invoiceType: "boleta",
        userId: "user-rec",
      },
      fakeDb
    );

    expect(result.reservation.total).toBe("100.00");
    expect(state.benefit.usedAt).toBeInstanceOf(Date);
    expect(state.benefit.reservationId).toBe("res-new");
    expect(
      state.audits.some((a) => a.action === "aplicar_beneficio")
    ).toBe(true);
  });
});
