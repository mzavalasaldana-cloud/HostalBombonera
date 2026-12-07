"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { AvailabilityError } from "@/lib/availability";
import { parseLimaDateInput } from "@/lib/dates";
import {
  grantVerifiedBookingAccess,
  hasVerifiedBookingAccess,
} from "@/lib/booking-access";
import {
  createWebReservationHold,
  submitWebPaymentChoice,
  verifyWebBookingPhoneLast4,
} from "@/lib/public-booking";
import { getPublicHostelData } from "@/lib/public-data";
import { validatePromoCodeFromDb } from "@/lib/marketing";
import { submitPaymentProof } from "@/lib/payment-proofs";
import { ReservationRuleError } from "@/lib/reservations";
import {
  checkLoginRateLimit,
  clearLoginAttempts,
  recordFailedLoginAttempt,
} from "@/lib/rate-limit";
import { createStoreOrder, StoreError } from "@/lib/store";
import {
  AB_VARIANT_COOKIE_NAME,
  FIRST_UTM_COOKIE_NAME,
  normalizeAbVariant,
  parseUtmCookie,
  UTM_COOKIE_NAME,
} from "@/lib/utm";
import { db } from "@/lib/db";
import { giftVouchers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { todayLimaISO } from "@/lib/dates";
import { roundMoney, toNumber } from "@/lib/money";

export interface PublicBookingFeedback {
  ok: boolean;
  error: string | null;
}

function mapBookingError(err: unknown): string {
  if (
    err instanceof ReservationRuleError ||
    err instanceof AvailabilityError ||
    err instanceof StoreError
  ) {
    return err.message;
  }
  console.error("Error en reserva pública:", err);
  return "No pudimos procesar tu solicitud en este momento. Intenta nuevamente.";
}

const createWebHoldSchema = z.object({
  roomTypeId: z.string().uuid("Selecciona un tipo de habitación válido."),
  checkIn: z.string().min(1, "Selecciona la fecha de llegada."),
  checkOut: z.string().min(1, "Selecciona la fecha de salida."),
  adults: z.coerce.number().int().min(1).max(6),
  children: z.coerce.number().int().min(0).max(6),
  firstName: z.string().trim().min(2, "Ingresa tu nombre."),
  lastName: z.string().trim().min(2, "Ingresa tu apellido."),
  phone: z.string().trim().min(7, "Ingresa tu número de celular."),
  email: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      "El correo electrónico no es válido."
    )
    .transform((v) => (v && v.length > 0 ? v : null)),
  arrivalTime: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  invoiceType: z.enum(["boleta", "factura"]),
  invoiceDni: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  ruc: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  invoiceBusinessName: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  invoiceAddress: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  acceptPrivacy: z.boolean(),
  acceptPromotions: z.boolean(),
  promoCode: z.string().trim().optional(),
  packageId: z.string().trim().optional(),
  giftVoucherCode: z.string().trim().optional(),
  extraItems: z.string().optional(),
});

export async function createWebHoldAction(
  _prev: PublicBookingFeedback,
  formData: FormData
): Promise<PublicBookingFeedback> {
  let createdCode = "";

  try {
    const parsed = createWebHoldSchema.safeParse({
      roomTypeId: formData.get("roomTypeId"),
      checkIn: formData.get("checkIn"),
      checkOut: formData.get("checkOut"),
      adults: formData.get("adults") || 1,
      children: formData.get("children") || 0,
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      phone: formData.get("phone"),
      email: formData.get("email") ?? undefined,
      arrivalTime: formData.get("arrivalTime") ?? undefined,
      invoiceType: formData.get("invoiceType") || "boleta",
      invoiceDni: formData.get("invoiceDni") ?? undefined,
      ruc: formData.get("ruc") ?? undefined,
      invoiceBusinessName: formData.get("invoiceBusinessName") ?? undefined,
      invoiceAddress: formData.get("invoiceAddress") ?? undefined,
      acceptPrivacy: formData.get("acceptPrivacy") === "on",
      acceptPromotions: formData.get("acceptPromotions") === "on",
      promoCode: (formData.get("promoCode") as string | null) ?? undefined,
      packageId: (formData.get("packageId") as string | null) ?? undefined,
      giftVoucherCode:
        (formData.get("giftVoucherCode") as string | null) ?? undefined,
      extraItems: (formData.get("extraItems") as string | null) ?? undefined,
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Revisa los datos ingresados.",
      };
    }

    const checkInIso = parseLimaDateInput(parsed.data.checkIn);
    const checkOutIso = parseLimaDateInput(parsed.data.checkOut);
    if (!checkInIso || !checkOutIso || checkOutIso <= checkInIso) {
      return {
        ok: false,
        error: "La fecha de salida debe ser posterior a la fecha de llegada.",
      };
    }

    const cookieStore = await cookies();
    const utm = parseUtmCookie(cookieStore.get(UTM_COOKIE_NAME)?.value);
    const firstRaw = cookieStore.get(FIRST_UTM_COOKIE_NAME)?.value;
    const firstUtm = firstRaw ? parseUtmCookie(firstRaw) : utm;
    const abVariant =
      normalizeAbVariant(cookieStore.get(AB_VARIANT_COOKIE_NAME)?.value) ?? "A";

    const hostelData = await getPublicHostelData();

    const result = await createWebReservationHold({
      roomTypeId: parsed.data.roomTypeId,
      checkIn: checkInIso,
      checkOut: checkOutIso,
      adults: parsed.data.adults,
      children: parsed.data.children,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      phone: parsed.data.phone,
      email: parsed.data.email,
      arrivalTime: parsed.data.arrivalTime,
      invoiceType: parsed.data.invoiceType,
      invoiceDni: parsed.data.invoiceDni,
      ruc: parsed.data.ruc,
      invoiceBusinessName: parsed.data.invoiceBusinessName,
      invoiceAddress: parsed.data.invoiceAddress,
      acceptPrivacy: parsed.data.acceptPrivacy,
      acceptPromotions: parsed.data.acceptPromotions,
      utm,
      firstUtm,
      abVariant,
      promoCode: parsed.data.promoCode || null,
      packageId: parsed.data.packageId || null,
      giftVoucherCode: parsed.data.giftVoucherCode || null,
      depositRule: hostelData.info.depositRule,
    });

    createdCode = result.reservation.code;

    if (parsed.data.extraItems) {
      try {
        const rawExtras = JSON.parse(parsed.data.extraItems) as Array<{
          productId: string;
          quantity: number;
        }>;
        const validExtras = Array.isArray(rawExtras)
          ? rawExtras.filter(
              (x) =>
                typeof x?.productId === "string" &&
                Number.isInteger(x?.quantity) &&
                x.quantity > 0
            )
          : [];
        if (validExtras.length > 0) {
          await createStoreOrder({
            items: validExtras,
            channel: "web",
            reservationId: result.reservation.id,
            chargedToRoom: true,
            status: "pendiente",
            notes: "Extras agregados al reservar",
          });
        }
      } catch {
        // Ignora extras inválidos sin abortar la reserva principal
      }
    }

    await grantVerifiedBookingAccess(createdCode);
  } catch (err) {
    return { ok: false, error: mapBookingError(err) };
  }

  redirect(`/reservar?step=4&code=${encodeURIComponent(createdCode)}`);
}

const verifyBookingPhoneSchema = z.object({
  code: z.string().trim().min(3, "Código de reserva inválido."),
  phoneLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Ingresa exactamente los últimos 4 dígitos de tu celular."),
  redirectTo: z.enum(["confirmacion", "step4", "mi_reserva"]).default("confirmacion"),
});

async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return hdrs.get("x-real-ip") ?? "local";
}

export async function verifyWebBookingPhoneAction(
  _prev: PublicBookingFeedback,
  formData: FormData
): Promise<PublicBookingFeedback> {
  let targetUrl = "";

  try {
    const clientIp = await getClientIp();
    const rateKey = `booking-verify:${clientIp}`;
    const limitCheck = checkLoginRateLimit(rateKey);
    if (!limitCheck.allowed) {
      const minutes = Math.max(1, Math.ceil(limitCheck.retryAfterSeconds / 60));
      return {
        ok: false,
        error: `Demasiados intentos fallidos. Intenta nuevamente en ${minutes} minuto(s).`,
      };
    }

    const parsed = verifyBookingPhoneSchema.safeParse({
      code: formData.get("code"),
      phoneLast4: formData.get("phoneLast4"),
      redirectTo: formData.get("redirectTo") || "confirmacion",
    });

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Ingresa los últimos 4 dígitos de tu celular.",
      };
    }

    const ok = await verifyWebBookingPhoneLast4(
      parsed.data.code,
      parsed.data.phoneLast4
    );
    if (!ok) {
      const afterFail = recordFailedLoginAttempt(rateKey);
      if (!afterFail.allowed) {
        return {
          ok: false,
          error:
            "Has superado el límite de 5 intentos fallidos. Espera 15 minutos antes de volver a intentar.",
        };
      }
      return {
        ok: false,
        error:
          "Los últimos 4 dígitos no coinciden con la reserva. Verifica e intenta de nuevo.",
      };
    }

    clearLoginAttempts(rateKey);
    await grantVerifiedBookingAccess(parsed.data.code);
    targetUrl =
      parsed.data.redirectTo === "step4"
        ? `/reservar?step=4&code=${encodeURIComponent(parsed.data.code)}`
        : parsed.data.redirectTo === "mi_reserva"
          ? `/mi-reserva?codigo=${encodeURIComponent(parsed.data.code)}`
          : `/reservar/confirmacion?codigo=${encodeURIComponent(parsed.data.code)}`;
  } catch (err) {
    return { ok: false, error: mapBookingError(err) };
  }

  redirect(targetUrl);
}

const paymentStepSchema = z.object({
  code: z.string().trim().min(3, "Código de reserva inválido."),
  mode: z.enum(["yape_plin", "recepcion"]),
  payMethod: z.enum(["yape", "plin", "transferencia"]).default("yape"),
  declaredAmount: z.coerce.number().positive().optional(),
  payerName: z.string().trim().optional(),
  paymentTime: z.string().trim().optional(),
  phoneLast4: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  operationRef: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  arrivalTime: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export async function confirmWebPaymentAction(
  _prev: PublicBookingFeedback,
  formData: FormData
): Promise<PublicBookingFeedback> {
  let code = "";

  try {
    const parsed = paymentStepSchema.safeParse({
      code: formData.get("code"),
      mode: formData.get("mode"),
      payMethod: formData.get("payMethod") || "yape",
      declaredAmount: formData.get("declaredAmount") ?? undefined,
      payerName: formData.get("payerName") ?? undefined,
      paymentTime: formData.get("paymentTime") ?? undefined,
      phoneLast4: formData.get("phoneLast4") ?? undefined,
      operationRef: formData.get("operationRef") ?? undefined,
      arrivalTime: formData.get("arrivalTime") ?? undefined,
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Revisa los datos de pago.",
      };
    }

    const hasCookie = await hasVerifiedBookingAccess(parsed.data.code);
    if (!hasCookie) {
      const okLast4 = parsed.data.phoneLast4
        ? await verifyWebBookingPhoneLast4(
            parsed.data.code,
            parsed.data.phoneLast4
          )
        : false;
      if (!okLast4) {
        return {
          ok: false,
          error:
            "Por seguridad, verifica los últimos 4 dígitos de tu celular antes de registrar o cambiar el pago.",
        };
      }
      await grantVerifiedBookingAccess(parsed.data.code);
    }

    const hostelData = await getPublicHostelData();

    if (parsed.data.mode === "recepcion") {
      await submitWebPaymentChoice({
        code: parsed.data.code,
        mode: "recepcion",
        operationRef: null,
        arrivalTime: parsed.data.arrivalTime,
        checkInTime: hostelData.info.checkInTime,
      });
    } else {
      const proofFile = formData.get("proofFile");
      let fileBuffer: Buffer | null = null;
      if (proofFile instanceof File && proofFile.size > 0) {
        const arr = await proofFile.arrayBuffer();
        fileBuffer = Buffer.from(arr);
      }

      await submitPaymentProof({
        code: parsed.data.code,
        declaredAmount: parsed.data.declaredAmount ?? 50,
        method: parsed.data.payMethod,
        payerName: parsed.data.payerName ?? "",
        operationNumber: parsed.data.operationRef,
        paymentTime: parsed.data.paymentTime || "12:00",
        fileBuffer,
      });
    }

    code = parsed.data.code;
  } catch (err) {
    return { ok: false, error: mapBookingError(err) };
  }

  redirect(`/reservar/confirmacion?codigo=${encodeURIComponent(code)}`);
}

export async function previewPromoOrVoucherAction(params: {
  code: string;
  baseAmount: number;
}): Promise<
  | { ok: true; kind: "promo" | "voucher"; code: string; discount: number; message: string }
  | { ok: false; message: string }
> {
  const clean = params.code.trim().toUpperCase();
  if (!clean) {
    return { ok: false, message: "Ingresa un código promocional o de vale." };
  }

  if (clean.startsWith("VALE-")) {
    if (!process.env.DATABASE_URL) {
      return { ok: false, message: "Vale no encontrado." };
    }
    const today = todayLimaISO();
    const [voucher] = await db
      .select()
      .from(giftVouchers)
      .where(eq(giftVouchers.code, clean))
      .limit(1);
    if (!voucher || voucher.status !== "activo" || voucher.expiresAt < today) {
      return {
        ok: false,
        message: "El vale no es válido, está vencido o ya fue canjeado.",
      };
    }
    const credit = roundMoney(
      Math.min(params.baseAmount, toNumber(voucher.amount))
    );
    return {
      ok: true,
      kind: "voucher",
      code: voucher.code,
      discount: credit,
      message: `Vale ${voucher.code} aplicado (-S/ ${credit.toFixed(2)}).`,
    };
  }

  const promoRes = await validatePromoCodeFromDb(clean, params.baseAmount);
  if (!promoRes.ok) {
    return { ok: false, message: promoRes.reason };
  }
  return {
    ok: true,
    kind: "promo",
    code: promoRes.code,
    discount: promoRes.discount,
    message: `Código ${promoRes.code} aplicado (-S/ ${promoRes.discount.toFixed(2)}).`,
  };
}
