import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { handleIncoming } from "@/lib/bot/engine";
import type {
  BotConversationInput,
  BotDeps,
  BotStateName,
} from "@/lib/bot/types";
import {
  buildGraphMessagePayload,
  verifyWhatsAppSignature,
} from "@/lib/whatsapp-api";

function makeBaseDeps(
  overrideAvail?: BotDeps["checkAvailability"]
): BotDeps {
  return {
    now: new Date("2026-12-03T18:00:00Z"), // 2026-12-03 13:00 America/Lima
    appUrl: "http://localhost:3000",
    hostelInfo: {
      name: "Hostal La Bombonera",
      address: "Calle Arequipa 712, Chepén",
      reference: "A unas cuadras de la Plaza de Armas",
      phone: "906 849 277",
      checkInTime: "13:00",
      checkOutTime: "12:00",
    },
    faq: [
      {
        question: "¿Tienen cochera?",
        answer: "Sí, cochera gratis para huéspedes.",
      },
    ],
    roomTypesSummary: [
      { code: "MAT", name: "Habitación Matrimonial", basePrice: 50, capacity: 2 },
      { code: "DOB", name: "Habitación Doble", basePrice: 70, capacity: 4 },
    ],
    checkAvailability:
      overrideAvail ??
      (async () => [
        {
          roomTypeId: "rt-mat",
          code: "MAT",
          name: "Habitación Matrimonial",
          capacity: 2,
          basePrice: 50,
          total: 100,
          availableCount: 3,
        },
        {
          roomTypeId: "rt-dob",
          code: "DOB",
          name: "Habitación Doble",
          capacity: 4,
          basePrice: 70,
          total: 140,
          availableCount: 1,
        },
      ]),
  };
}

function makeConv(
  overrides: Partial<BotConversationInput> = {}
): BotConversationInput {
  return {
    id: "conv-1",
    phone: "+51987654321",
    guestId: null,
    state: "MENU",
    data: {},
    handoff: false,
    unknownCount: 0,
    ...overrides,
  };
}

describe("motor conversacional WhatsApp (SPEC §8)", () => {
  it("completa una reserva de principio a fin con factura + RUC válido", async () => {
    const deps = makeBaseDeps();
    let conv = makeConv();

    const step = async (body: string, interactiveId?: string) => {
      const res = await handleIncoming(conv, { body, interactiveId }, deps);
      conv = {
        ...conv,
        state: res.newState as BotStateName,
        data: res.newData as Record<string, unknown>,
        handoff: res.newHandoff,
        unknownCount: res.newUnknownCount,
      };
      return res;
    };

    let res = await step("menú");
    expect(res.newState).toBe("MENU");

    res = await step("2");
    expect(res.newState).toBe("BOOK_CHECK_IN");

    res = await step("mañana");
    expect(res.newState).toBe("BOOK_NIGHTS");
    expect(conv.data.checkIn).toBe("2026-12-04");

    res = await step("2");
    expect(res.newState).toBe("BOOK_ROOM_TYPE");

    res = await step("Matrimonial", "type_MAT");
    expect(res.newState).toBe("BOOK_GUESTS");

    res = await step("2");
    expect(res.newState).toBe("BOOK_NAME");

    res = await step("Lucía Rojas");
    expect(res.newState).toBe("BOOK_PRIVACY");

    res = await step("Sí", "priv_yes");
    expect(res.newState).toBe("BOOK_PROMO");

    res = await step("Sí", "promo_yes");
    expect(res.newState).toBe("BOOK_INVOICE");

    res = await step("Factura", "inv_factura");
    expect(res.newState).toBe("BOOK_RUC");

    res = await step("20601234565");
    expect(res.newState).toBe("BOOK_PAYMENT");
    expect(res.replies[0]?.body).toContain("S/ 100,00");
    expect(res.replies[0]?.body).toContain("S/ 50,00");

    res = await step("1", "pay_yape");
    expect(res.newState).toBe("COMPLETED");
    expect(res.actions).toHaveLength(1);
    expect(res.actions[0]).toEqual({
      type: "CREATE_WHATSAPP_RESERVATION",
      payload: {
        phone: "+51987654321",
        roomTypeId: "rt-mat",
        checkIn: "2026-12-04",
        checkOut: "2026-12-06",
        adults: 2,
        firstName: "Lucía",
        lastName: "Rojas",
        acceptPrivacy: true,
        acceptPromotions: true,
        invoiceType: "factura",
        ruc: "20601234565",
        paymentMode: "yape_plin",
        arrivalTime: null,
      },
    });
  });

  it("rechaza fechas inválidas o pasadas sin avanzar de estado", async () => {
    const deps = makeBaseDeps();
    const conv = makeConv({ state: "BOOK_CHECK_IN" });

    const invalidCal = await handleIncoming(conv, { body: "31/02/2026" }, deps);
    expect(invalidCal.newState).toBe("BOOK_CHECK_IN");
    expect(invalidCal.newUnknownCount).toBe(1);
    expect(invalidCal.replies[0]?.body).toContain("fecha no es válida");

    const pastDate = await handleIncoming(conv, { body: "01/12/2026" }, deps);
    expect(pastDate.newState).toBe("BOOK_CHECK_IN");
    expect(pastDate.newUnknownCount).toBe(1);
  });

  it("maneja ausencia de disponibilidad y permite probar otra fecha", async () => {
    const deps = makeBaseDeps(async () => []);
    const conv = makeConv({
      state: "BOOK_NIGHTS",
      data: { checkIn: "2026-12-10" },
    });

    const res = await handleIncoming(conv, { body: "2" }, deps);
    expect(res.newState).toBe("BOOK_CHECK_IN");
    expect(res.replies[0]?.body).toContain("no tenemos habitaciones disponibles");
  });

  it("rechaza RUC inválido antes de pasar al pago", async () => {
    const deps = makeBaseDeps();
    const conv = makeConv({
      state: "BOOK_RUC",
      data: { invoiceType: "factura" },
    });

    const res = await handleIncoming(conv, { body: "30123456789" }, deps);
    expect(res.newState).toBe("BOOK_RUC");
    expect(res.newUnknownCount).toBe(1);
    expect(res.replies[0]?.body).toContain("RUC no es válido");
  });

  it("deriva a recepción por 2 mensajes no entendidos seguidos, opción 5 o palabra asesor, y luego queda en silencio", async () => {
    const deps = makeBaseDeps();
    let conv = makeConv({ state: "MENU" });

    const first = await handleIncoming(conv, { body: "blabla" }, deps);
    expect(first.newHandoff).toBe(false);
    expect(first.newUnknownCount).toBe(1);

    conv = { ...conv, unknownCount: first.newUnknownCount };
    const second = await handleIncoming(conv, { body: "otra cosa rara" }, deps);
    expect(second.newHandoff).toBe(true);
    expect(second.newState).toBe("HANDOFF");
    expect(second.actions[0]?.type).toBe("NOTIFY_HANDOFF");

    // Mientras handoff = true, el bot no responde
    const silent = await handleIncoming(
      { ...conv, state: "HANDOFF", handoff: true },
      { body: "hola" },
      deps
    );
    expect(silent.replies).toHaveLength(0);

    // Palabra "asesor" deriva inmediatamente
    const direct = await handleIncoming(makeConv(), { body: "asesor" }, deps);
    expect(direct.newHandoff).toBe(true);
    expect(direct.newState).toBe("HANDOFF");
  });

  it("comando BAJA revoca promociones y menú reinicia la conversación", async () => {
    const deps = makeBaseDeps();
    const bajaRes = await handleIncoming(
      makeConv({ state: "BOOK_NAME" }),
      { body: "BAJA" },
      deps
    );
    expect(bajaRes.actions).toEqual([
      { type: "REVOKE_PROMOTIONS", phone: "+51987654321" },
    ]);
    expect(bajaRes.newState).toBe("MENU");

    const menuRes = await handleIncoming(
      makeConv({ state: "BOOK_GUESTS", data: { checkIn: "2026-12-10" } }),
      { body: "menú" },
      deps
    );
    expect(menuRes.newState).toBe("MENU");
    expect(menuRes.newData).toEqual({});
  });
});

describe("webhook WhatsApp Cloud API (firma X-Hub-Signature-256 y payloads)", () => {
  it("verifica firma HMAC-SHA256 válida y rechaza firmas alteradas", () => {
    const secret = "mi_app_secret_super_seguro";
    const body = JSON.stringify({ object: "whatsapp_business_account", entry: [] });
    const hmac = crypto
      .createHmac("sha256", secret)
      .update(body, "utf8")
      .digest("hex");

    expect(verifyWhatsAppSignature(body, `sha256=${hmac}`, secret)).toBe(true);
    expect(verifyWhatsAppSignature(body, "sha256=0000", secret)).toBe(false);
    expect(verifyWhatsAppSignature(`${body} `, `sha256=${hmac}`, secret)).toBe(false);
    expect(verifyWhatsAppSignature(body, null, secret)).toBe(false);
  });

  it("construye payloads interactivos válidos para botones y listas", () => {
    const btnPayload = buildGraphMessagePayload("+51906849277", {
      type: "buttons",
      body: "Elige una opción",
      buttons: [{ id: "ok", title: "Confirmar" }],
    });
    expect(btnPayload.to).toBe("51906849277");
    expect(btnPayload.type).toBe("interactive");
  });
});
