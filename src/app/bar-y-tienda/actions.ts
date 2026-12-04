"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import {
  createInHouseRoomOrder,
  PUBLIC_STORE_CACHE_TAG,
  StoreError,
} from "@/lib/store";

export interface RoomOrderFeedback {
  ok: boolean;
  message: string | null;
  orderCode?: string;
}

const roomOrderSchema = z.object({
  reservationCode: z.string().trim().min(3, "Ingresa tu código de reserva."),
  phoneLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Ingresa exactamente los 4 últimos dígitos de tu celular."),
  notes: z.string().trim().max(250).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid("Producto inválido."),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1, "Agrega al menos un producto al pedido."),
});

export async function submitRoomOrderAction(input: {
  reservationCode: string;
  phoneLast4: string;
  notes?: string;
  items: Array<{ productId: string; quantity: number }>;
}): Promise<RoomOrderFeedback> {
  const parsed = roomOrderSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Revisa los datos de tu pedido.",
    };
  }

  try {
    const res = await createInHouseRoomOrder({
      reservationCode: parsed.data.reservationCode,
      phoneLast4: parsed.data.phoneLast4,
      notes: parsed.data.notes,
      items: parsed.data.items,
    });

    updateTag(PUBLIC_STORE_CACHE_TAG);
    revalidatePath("/bar-y-tienda");
    revalidatePath("/panel/pedidos");
    revalidatePath("/panel/productos");

    return {
      ok: true,
      orderCode: res.orderCode,
      message: `Pedido ${res.orderCode} confirmado y cargado a la cuenta de tu habitación.`,
    };
  } catch (err) {
    if (err instanceof StoreError) {
      return { ok: false, message: err.message };
    }
    return {
      ok: false,
      message: "No se pudo registrar el pedido. Intenta nuevamente.",
    };
  }
}
