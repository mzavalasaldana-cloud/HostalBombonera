"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { AvailabilityError } from "@/lib/availability";
import { parseLimaDateInput } from "@/lib/dates";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";
import {
  cancelReservationWithReason,
  changeReservationRoom,
  createPanelReservation,
  performCheckIn,
  performCheckOut,
  recordPayment,
  ReservationRuleError,
  updateRoomStatus,
} from "@/lib/reservations";

export interface ActionFeedback {
  ok: boolean;
  message: string | null;
}

function mapActionError(err: unknown): string {
  if (
    err instanceof PermissionError ||
    err instanceof ReservationRuleError ||
    err instanceof AvailabilityError
  ) {
    return err.message;
  }
  console.error("Error en Server Action del panel:", err);
  return "Ocurrió un error inesperado. Intenta nuevamente.";
}

function revalidatePanelPaths(reservationId?: string): void {
  revalidatePath("/panel");
  revalidatePath("/panel/calendario");
  revalidatePath("/panel/reservas");
  revalidatePath("/panel/habitaciones");
  revalidatePath("/panel/huespedes");
  revalidatePath("/panel/caja");
  if (reservationId) {
    revalidatePath(`/panel/reservas/${reservationId}`);
  }
}

const createReservationSchema = z.object({
  existingGuestId: z
    .string()
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : null)),
  applyBenefitId: z
    .string()
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : null)),
  firstName: z.string().trim().min(2, "Ingresa el nombre del huésped."),
  lastName: z.string().trim().min(2, "Ingresa el apellido del huésped."),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  email: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      "El correo electrónico no es válido."
    )
    .transform((v) => (v && v.length > 0 ? v : null)),
  docType: z
    .enum(["DNI", "CE", "PAS"])
    .optional()
    .or(z.literal("").transform(() => undefined)),
  docNumber: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  segment: z.enum(["pareja", "trabajo", "familia", "turismo", "otro"]),
  roomTypeId: z.string().uuid("Selecciona un tipo de habitación válido."),
  preferredRoomId: z
    .string()
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined)),
  checkIn: z.string().min(1, "Selecciona la fecha de ingreso."),
  checkOut: z.string().min(1, "Selecciona la fecha de salida."),
  adults: z.coerce.number().int().min(1, "Debe haber al menos 1 adulto."),
  children: z.coerce.number().int().min(0, "Cantidad de niños inválida."),
  channel: z.enum([
    "recepcion",
    "telefono",
    "whatsapp",
    "web",
    "facebook",
    "instagram",
    "tiktok",
    "google",
    "booking",
    "otro",
  ]),
  invoiceType: z.enum(["boleta", "factura"]),
  ruc: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  arrivalTime: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  notes: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  registerInitialPayment: z.boolean().optional(),
  initialPaymentAmount: z.coerce.number().min(0).optional(),
  initialPaymentMethod: z
    .enum(["yape", "plin", "tarjeta", "efectivo", "transferencia"])
    .optional(),
  initialPaymentReference: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export async function createReservationAction(
  _prev: ActionFeedback,
  formData: FormData
): Promise<ActionFeedback> {
  let createdReservationId: string | null = null;

  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const parsed = createReservationSchema.safeParse({
      existingGuestId: formData.get("existingGuestId") ?? undefined,
      applyBenefitId: formData.get("applyBenefitId") ?? undefined,
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      phone: formData.get("phone") ?? undefined,
      email: formData.get("email") ?? undefined,
      docType: formData.get("docType") || undefined,
      docNumber: formData.get("docNumber") ?? undefined,
      segment: formData.get("segment") || "otro",
      roomTypeId: formData.get("roomTypeId"),
      preferredRoomId: formData.get("preferredRoomId") ?? undefined,
      checkIn: formData.get("checkIn"),
      checkOut: formData.get("checkOut"),
      adults: formData.get("adults") || 1,
      children: formData.get("children") || 0,
      channel: formData.get("channel") || "recepcion",
      invoiceType: formData.get("invoiceType") || "boleta",
      ruc: formData.get("ruc") ?? undefined,
      arrivalTime: formData.get("arrivalTime") ?? undefined,
      notes: formData.get("notes") ?? undefined,
      registerInitialPayment: formData.get("registerInitialPayment") === "on",
      initialPaymentAmount: formData.get("initialPaymentAmount") || 0,
      initialPaymentMethod: formData.get("initialPaymentMethod") || "efectivo",
      initialPaymentReference:
        formData.get("initialPaymentReference") ?? undefined,
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Revisa los datos ingresados.",
      };
    }

    const checkInIso = parseLimaDateInput(parsed.data.checkIn);
    const checkOutIso = parseLimaDateInput(parsed.data.checkOut);
    if (!checkInIso || !checkOutIso || checkOutIso <= checkInIso) {
      return {
        ok: false,
        message: "La fecha de salida debe ser posterior a la fecha de ingreso.",
      };
    }

    const hasInitPay =
      parsed.data.registerInitialPayment &&
      (parsed.data.initialPaymentAmount ?? 0) > 0;

    const result = await createPanelReservation({
      existingGuestId: parsed.data.existingGuestId,
      applyBenefitId: parsed.data.applyBenefitId,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      phone: parsed.data.phone,
      email: parsed.data.email,
      docType: parsed.data.docType ?? null,
      docNumber: parsed.data.docNumber,
      segment: parsed.data.segment,
      roomTypeId: parsed.data.roomTypeId,
      preferredRoomId: parsed.data.preferredRoomId,
      checkIn: checkInIso,
      checkOut: checkOutIso,
      adults: parsed.data.adults,
      children: parsed.data.children,
      channel: parsed.data.channel,
      invoiceType: parsed.data.invoiceType,
      ruc: parsed.data.ruc,
      arrivalTime: parsed.data.arrivalTime,
      notes: parsed.data.notes,
      initialPayment: hasInitPay
        ? {
            amount: parsed.data.initialPaymentAmount!,
            method: parsed.data.initialPaymentMethod ?? "efectivo",
            reference: parsed.data.initialPaymentReference,
          }
        : null,
      userId: session.userId,
    });

    createdReservationId = result.reservation.id;
    revalidatePanelPaths(createdReservationId);
  } catch (err) {
    return { ok: false, message: mapActionError(err) };
  }

  redirect(`/panel/reservas/${createdReservationId}?creada=1`);
}

const paymentSchema = z.object({
  reservationId: z.string().uuid("Reserva inválida."),
  amount: z.coerce
    .number()
    .positive("El monto debe ser mayor a 0."),
  method: z.enum(["yape", "plin", "tarjeta", "efectivo", "transferencia"]),
  reference: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  confirmIfPending: z.boolean().optional(),
});

export async function recordPaymentAction(
  _prev: ActionFeedback,
  formData: FormData
): Promise<ActionFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const parsed = paymentSchema.safeParse({
      reservationId: formData.get("reservationId"),
      amount: formData.get("amount"),
      method: formData.get("method"),
      reference: formData.get("reference") ?? undefined,
      confirmIfPending: formData.get("confirmIfPending") !== "false",
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Datos de pago inválidos.",
      };
    }

    const rawPosBrand = String(formData.get("posBrand") ?? "").trim() || null;
    const rawPosLast4 = String(formData.get("posLast4") ?? "").trim() || null;
    const rawPosVoucher = String(formData.get("posVoucher") ?? "").trim() || null;
    const rawCashReceived = formData.get("cashReceived");
    const cashReceived =
      parsed.data.method === "efectivo" && rawCashReceived
        ? Number(rawCashReceived)
        : null;
    const cashChange =
      cashReceived !== null && Number.isFinite(cashReceived) && cashReceived >= parsed.data.amount
        ? Number((cashReceived - parsed.data.amount).toFixed(2))
        : null;

    if (parsed.data.method === "tarjeta") {
      if (!rawPosBrand || !rawPosLast4 || !/^\d{4}$/.test(rawPosLast4) || !rawPosVoucher) {
        return {
          ok: false,
          message:
            "Para pago con tarjeta (POS) ingresa marca, últimos 4 dígitos y N.° de voucher.",
        };
      }
    }

    await recordPayment({
      reservationId: parsed.data.reservationId,
      amount: parsed.data.amount,
      method: parsed.data.method,
      reference: parsed.data.reference,
      confirmIfPending: parsed.data.confirmIfPending,
      posBrand: parsed.data.method === "tarjeta" ? rawPosBrand : null,
      posLast4: parsed.data.method === "tarjeta" ? rawPosLast4 : null,
      posVoucher: parsed.data.method === "tarjeta" ? rawPosVoucher : null,
      cashReceived,
      cashChange,
      userId: session.userId,
    });

    revalidatePanelPaths(parsed.data.reservationId);
    return {
      ok: true,
      message: "Pago registrado y verificado correctamente.",
    };
  } catch (err) {
    return { ok: false, message: mapActionError(err) };
  }
}

const checkInSchema = z.object({
  reservationId: z.string().uuid("Reserva inválida."),
  docType: z.enum(["DNI", "CE", "PAS"]),
  docNumber: z.string().trim().min(6, "Ingresa el número de documento."),
});

export async function checkInAction(
  _prev: ActionFeedback,
  formData: FormData
): Promise<ActionFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const parsed = checkInSchema.safeParse({
      reservationId: formData.get("reservationId"),
      docType: formData.get("docType"),
      docNumber: formData.get("docNumber"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Documento inválido.",
      };
    }

    await performCheckIn({
      reservationId: parsed.data.reservationId,
      docType: parsed.data.docType,
      docNumber: parsed.data.docNumber,
      userId: session.userId,
    });

    revalidatePanelPaths(parsed.data.reservationId);
    return {
      ok: true,
      message: "Check-in completado. La habitación pasó a estado ocupada.",
    };
  } catch (err) {
    return { ok: false, message: mapActionError(err) };
  }
}

const checkOutSchema = z.object({
  reservationId: z.string().uuid("Reserva inválida."),
  payRemaining: z.boolean().optional(),
  paymentAmount: z.coerce.number().min(0).optional(),
  paymentMethod: z
    .enum(["yape", "plin", "tarjeta", "efectivo", "transferencia"])
    .optional(),
  paymentReference: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export async function checkOutAction(
  _prev: ActionFeedback,
  formData: FormData
): Promise<ActionFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const parsed = checkOutSchema.safeParse({
      reservationId: formData.get("reservationId"),
      payRemaining: formData.get("payRemaining") === "true",
      paymentAmount: formData.get("paymentAmount") || 0,
      paymentMethod: formData.get("paymentMethod") || "efectivo",
      paymentReference: formData.get("paymentReference") ?? undefined,
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Datos de salida inválidos.",
      };
    }

    const hasInlinePayment =
      parsed.data.payRemaining && (parsed.data.paymentAmount ?? 0) > 0;

    await performCheckOut({
      reservationId: parsed.data.reservationId,
      payment: hasInlinePayment
        ? {
            amount: parsed.data.paymentAmount!,
            method: parsed.data.paymentMethod ?? "efectivo",
            reference: parsed.data.paymentReference,
          }
        : null,
      userId: session.userId,
    });

    revalidatePanelPaths(parsed.data.reservationId);
    return {
      ok: true,
      message:
        "Check-out completado. Habitación enviada a limpieza y estancia sumada al huésped.",
    };
  } catch (err) {
    return { ok: false, message: mapActionError(err) };
  }
}

const changeRoomSchema = z.object({
  reservationId: z.string().uuid("Reserva inválida."),
  newRoomId: z.string().uuid("Selecciona una habitación válida."),
});

export async function changeRoomAction(
  _prev: ActionFeedback,
  formData: FormData
): Promise<ActionFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const parsed = changeRoomSchema.safeParse({
      reservationId: formData.get("reservationId"),
      newRoomId: formData.get("newRoomId"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Habitación inválida.",
      };
    }

    const result = await changeReservationRoom({
      reservationId: parsed.data.reservationId,
      newRoomId: parsed.data.newRoomId,
      userId: session.userId,
    });

    revalidatePanelPaths(parsed.data.reservationId);
    return {
      ok: true,
      message: `Habitación cambiada correctamente a la ${result.room.number}.`,
    };
  } catch (err) {
    return { ok: false, message: mapActionError(err) };
  }
}

const cancelSchema = z.object({
  reservationId: z.string().uuid("Reserva inválida."),
  targetStatus: z.enum(["cancelada", "no_show"]),
  reason: z
    .string()
    .trim()
    .min(3, "Ingresa un motivo de al menos 3 caracteres."),
});

export async function cancelReservationAction(
  _prev: ActionFeedback,
  formData: FormData
): Promise<ActionFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const parsed = cancelSchema.safeParse({
      reservationId: formData.get("reservationId"),
      targetStatus: formData.get("targetStatus"),
      reason: formData.get("reason"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Motivo requerido.",
      };
    }

    await cancelReservationWithReason({
      reservationId: parsed.data.reservationId,
      targetStatus: parsed.data.targetStatus,
      reason: parsed.data.reason,
      userId: session.userId,
    });

    revalidatePanelPaths(parsed.data.reservationId);
    return {
      ok: true,
      message:
        parsed.data.targetStatus === "no_show"
          ? "Reserva marcada como No Show y registrada en auditoría."
          : "Reserva anulada correctamente y registrada en auditoría.",
    };
  } catch (err) {
    return { ok: false, message: mapActionError(err) };
  }
}

const roomStatusSchema = z.object({
  roomId: z.string().uuid("Habitación inválida."),
  newStatus: z.enum(["disponible", "limpieza", "mantenimiento"]),
});

export async function updateRoomStatusAction(
  formData: FormData
): Promise<void> {
  const session = assertAuthorizedSession(await getSession(), [
    "propietario",
    "recepcion",
  ]);

  const parsed = roomStatusSchema.safeParse({
    roomId: formData.get("roomId"),
    newStatus: formData.get("newStatus"),
  });

  if (!parsed.success) {
    redirect(
      `/panel/habitaciones?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Estado inválido.")}`
    );
  }

  try {
    await updateRoomStatus({
      roomId: parsed.data.roomId,
      newStatus: parsed.data.newStatus,
      userId: session.userId,
    });
  } catch (err) {
    redirect(`/panel/habitaciones?error=${encodeURIComponent(mapActionError(err))}`);
  }

  revalidatePanelPaths();
  redirect("/panel/habitaciones?ok=1");
}

export async function updateRoomStatusInlineAction(
  roomId: string,
  newStatus: "disponible" | "limpieza" | "mantenimiento"
): Promise<ActionFeedback> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "recepcion",
    ]);

    const parsed = roomStatusSchema.safeParse({ roomId, newStatus });
    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Estado inválido.",
      };
    }

    await updateRoomStatus({
      roomId: parsed.data.roomId,
      newStatus: parsed.data.newStatus,
      userId: session.userId,
    });

    revalidatePanelPaths();
    return { ok: true, message: "Estado de habitación actualizado." };
  } catch (err) {
    return { ok: false, message: mapActionError(err) };
  }
}
