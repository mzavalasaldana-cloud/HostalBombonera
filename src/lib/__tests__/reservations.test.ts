import { describe, expect, it } from "vitest";
import {
  benefits,
  guests,
  payments,
  reservations,
  rooms,
  auditLog,
} from "@/db/schema";
import type { Database } from "@/lib/db";
import {
  computeNextLoyaltyState,
  computeReservationBalance,
  evaluateCheckOutSettlement,
  performCheckOut,
  ReservationRuleError,
  validateDocumentNumber,
  validateRuc,
} from "@/lib/reservations";

describe("reglas de check-out, documento y fidelización (SPEC §6)", () => {
  it("calcula el saldo pendiente correctamente", () => {
    expect(computeReservationBalance("150.00", "50.00")).toBe(100);
    expect(computeReservationBalance(150, 150)).toBe(0);
    expect(computeReservationBalance(150, 200)).toBe(0);
  });

  it("Regla 7: exige estado en_casa y saldo 0 (o pago completo en el acto)", () => {
    expect(() =>
      evaluateCheckOutSettlement({
        status: "confirmada",
        total: "100.00",
        paid: "100.00",
      })
    ).toThrowError(ReservationRuleError);

    expect(() =>
      evaluateCheckOutSettlement({
        status: "en_casa",
        total: "150.00",
        paid: "50.00",
      })
    ).toThrowError(/saldo pendiente/i);

    expect(() =>
      evaluateCheckOutSettlement({
        status: "en_casa",
        total: "150.00",
        paid: "50.00",
        inlinePaymentAmount: 80,
      })
    ).toThrowError(/no cubre el saldo pendiente/i);

    expect(
      evaluateCheckOutSettlement({
        status: "en_casa",
        total: "150.00",
        paid: "150.00",
      })
    ).toEqual({
      balanceBefore: 0,
      paymentApplied: 0,
      newPaid: 150,
      balanceAfter: 0,
    });

    expect(
      evaluateCheckOutSettlement({
        status: "en_casa",
        total: "150.00",
        paid: "50.00",
        inlinePaymentAmount: 100,
      })
    ).toEqual({
      balanceBefore: 100,
      paymentApplied: 100,
      newPaid: 150,
      balanceAfter: 0,
    });
  });

  it("Regla 7: al llegar a 5 estancias marca isFrequent y otorga beneficio noche_descuento", () => {
    expect(computeNextLoyaltyState(0)).toEqual({
      newStaysCount: 1,
      isFrequent: false,
      shouldGrantDiscountBenefit: false,
    });
    expect(computeNextLoyaltyState(3)).toEqual({
      newStaysCount: 4,
      isFrequent: false,
      shouldGrantDiscountBenefit: false,
    });
    expect(computeNextLoyaltyState(4)).toEqual({
      newStaysCount: 5,
      isFrequent: true,
      shouldGrantDiscountBenefit: true,
    });
    expect(computeNextLoyaltyState(5)).toEqual({
      newStaysCount: 6,
      isFrequent: true,
      shouldGrantDiscountBenefit: false,
    });
  });

  it("Regla 6 y RUC: valida DNI (8 dígitos), CE/PAS y RUC", () => {
    expect(validateDocumentNumber("DNI", "72345678")).toBe(true);
    expect(validateDocumentNumber("DNI", "1234567")).toBe(false);
    expect(validateDocumentNumber("DNI", "1234567A")).toBe(false);
    expect(validateDocumentNumber("CE", "001234567")).toBe(true);
    expect(validateDocumentNumber("PAS", "AB12345")).toBe(true);
    expect(validateDocumentNumber("PAS", "123")).toBe(false);

    expect(validateRuc("20601234567")).toBe(true);
    expect(validateRuc("10456789012")).toBe(true);
    expect(validateRuc("30123456789")).toBe(false);
    expect(validateRuc("2060123")).toBe(false);
  });

  it("performCheckOut transaccional: registra pago faltante, pasa habitación a limpieza, sube staysCount a 5 y crea beneficio", async () => {
    const state = {
      reservation: {
        id: "res-1",
        code: "LB-TEST1",
        guestId: "guest-1",
        roomId: "room-101",
        total: "100.00",
        paid: "50.00",
        status: "en_casa" as const,
      },
      room: { id: "room-101", status: "ocupada" as string },
      guest: { id: "guest-1", staysCount: 4, isFrequent: false },
      insertedPayments: [] as Array<Record<string, unknown>>,
      insertedBenefits: [] as Array<Record<string, unknown>>,
      insertedAudits: [] as Array<Record<string, unknown>>,
    };

    const fakeTx = {
      select() {
        return {
          from(table: unknown) {
            return {
              where() {
                return {
                  limit: async () => {
                    if (table === reservations) return [state.reservation];
                    if (table === guests) return [state.guest];
                    return [];
                  },
                };
              },
            };
          },
        };
      },
      insert(table: unknown) {
        return {
          values(payload: Record<string, unknown>) {
            if (table === payments) state.insertedPayments.push(payload);
            if (table === benefits) state.insertedBenefits.push(payload);
            if (table === auditLog) state.insertedAudits.push(payload);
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
                  return { returning: async () => [state.reservation] };
                }
                if (table === rooms) {
                  Object.assign(state.room, payload);
                }
                if (table === guests) {
                  Object.assign(state.guest, payload);
                }
                return Promise.resolve([]);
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

    const updated = await performCheckOut(
      {
        reservationId: "res-1",
        payment: { amount: 50, method: "yape", reference: "YAPE-999" },
        userId: "user-recepcion",
      },
      fakeDb
    );

    expect(updated.status).toBe("finalizada");
    expect(updated.paid).toBe("100.00");
    expect(state.room.status).toBe("limpieza");
    expect(state.guest.staysCount).toBe(5);
    expect(state.guest.isFrequent).toBe(true);
    expect(state.insertedPayments).toHaveLength(1);
    expect(state.insertedBenefits).toHaveLength(1);
    expect(state.insertedBenefits[0]?.type).toBe("noche_descuento");
    expect(state.insertedAudits).toHaveLength(1);
    expect(state.insertedAudits[0]?.action).toBe("check_out");
  });
});
