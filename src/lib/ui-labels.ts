import type {
  Channel,
  GuestSegment,
  PaymentMethod,
  ReservationStatus,
  RoomStatus,
} from "@/db/schema";

export const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  pendiente_pago: "Pendiente pago",
  pago_observado: "Pago observado",
  confirmada: "Confirmada",
  en_casa: "En casa",
  finalizada: "Finalizada",
  cancelada: "Cancelada",
  no_show: "No show",
};

export const RESERVATION_STATUS_BADGE: Record<ReservationStatus, string> = {
  pendiente_pago: "bg-amber-100 text-amber-900 border-amber-300",
  pago_observado: "bg-red-100 text-red-900 border-red-300",
  confirmada: "bg-emerald-100 text-emerald-900 border-emerald-300",
  en_casa: "bg-brand-deep text-white border-brand-deep",
  finalizada: "bg-stone-200 text-stone-800 border-stone-300",
  cancelada: "bg-red-100 text-red-800 border-red-200",
  no_show: "bg-orange-100 text-orange-900 border-orange-200",
};

export const ROOM_STATUS_LABELS: Record<RoomStatus, string> = {
  disponible: "Disponible",
  ocupada: "Ocupada",
  limpieza: "Limpieza",
  mantenimiento: "Mantenimiento",
};

export const ROOM_STATUS_BADGE: Record<RoomStatus, string> = {
  disponible: "bg-emerald-100 text-emerald-900 border-emerald-200",
  ocupada: "bg-surface text-brand-deep border-brand-light",
  limpieza: "bg-amber-100 text-amber-900 border-amber-200",
  mantenimiento: "bg-stone-200 text-stone-800 border-stone-300",
};

export const CHANNEL_LABELS: Record<Channel, string> = {
  web: "Web",
  whatsapp: "WhatsApp",
  recepcion: "Recepción",
  telefono: "Teléfono",
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  google: "Google",
  booking: "Booking",
  otro: "Otro",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  yape: "Yape",
  plin: "Plin",
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
};

export const SEGMENT_LABELS: Record<GuestSegment, string> = {
  pareja: "Pareja",
  trabajo: "Trabajo",
  familia: "Familia",
  turismo: "Turismo",
  otro: "Otro",
};
