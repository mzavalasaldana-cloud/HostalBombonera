"use client";

import { useActionState, useMemo, useState } from "react";
import { AlertCircle, Calculator, CheckCircle2, Gift } from "lucide-react";
import { createReservationAction, type ActionFeedback } from "@/app/panel/actions";
import { formatMoney } from "@/lib/money";
import { diffNights } from "@/lib/dates";
import { ROOM_STATUS_LABELS } from "@/lib/ui-labels";
import type {
  DocType,
  GuestSegment,
  RoomStatus,
  RoomTypeCode,
} from "@/db/schema";

export interface RoomTypeOption {
  id: string;
  code: RoomTypeCode;
  name: string;
  capacity: number;
  basePrice: string;
}

export interface RoomOption {
  id: string;
  number: string;
  floor: number;
  status: RoomStatus;
  roomTypeId: string;
  typeCode: RoomTypeCode;
}

export interface GuestOption {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
  docType: DocType | null;
  docNumber: string | null;
  segment: GuestSegment;
  isFrequent: boolean;
  staysCount: number;
  availableBenefitId: string | null;
}

const initialState: ActionFeedback = { ok: false, message: null };

export function NewReservationForm({
  roomTypes,
  rooms,
  guests,
  defaultCheckIn,
  defaultCheckOut,
  defaultRoomId,
  defaultGuestId,
}: {
  roomTypes: RoomTypeOption[];
  rooms: RoomOption[];
  guests: GuestOption[];
  defaultCheckIn: string;
  defaultCheckOut: string;
  defaultRoomId?: string;
  defaultGuestId?: string;
}) {
  const preselectedRoom = rooms.find((r) => r.id === defaultRoomId);
  const preselectedGuest = guests.find((g) => g.id === defaultGuestId) ?? null;

  const [checkIn, setCheckIn] = useState(defaultCheckIn);
  const [checkOut, setCheckOut] = useState(defaultCheckOut);
  const [roomTypeId, setRoomTypeId] = useState(
    preselectedRoom?.roomTypeId ?? roomTypes[0]?.id ?? ""
  );
  const [preferredRoomId, setPreferredRoomId] = useState(
    preselectedRoom?.id ?? ""
  );

  const [selectedGuestId, setSelectedGuestId] = useState(
    preselectedGuest?.id ?? ""
  );
  const [firstName, setFirstName] = useState(preselectedGuest?.firstName ?? "");
  const [lastName, setLastName] = useState(preselectedGuest?.lastName ?? "");
  const [phone, setPhone] = useState(preselectedGuest?.phone ?? "");
  const [email, setEmail] = useState(preselectedGuest?.email ?? "");
  const [docType, setDocType] = useState<string>(preselectedGuest?.docType ?? "");
  const [docNumber, setDocNumber] = useState(preselectedGuest?.docNumber ?? "");
  const [segment, setSegment] = useState<GuestSegment>(
    preselectedGuest?.segment ?? "trabajo"
  );
  const [applyBenefit, setApplyBenefit] = useState(false);

  const [invoiceType, setInvoiceType] = useState<"boleta" | "factura">(
    "boleta"
  );
  const [registerPayment, setRegisterPayment] = useState(false);

  const [state, formAction, isPending] = useActionState(
    createReservationAction,
    initialState
  );

  const activeGuest = useMemo(
    () => guests.find((g) => g.id === selectedGuestId) ?? null,
    [guests, selectedGuestId]
  );

  const handleGuestSelect = (guestId: string) => {
    setSelectedGuestId(guestId);
    setApplyBenefit(false);
    const found = guests.find((g) => g.id === guestId);
    if (found) {
      setFirstName(found.firstName);
      setLastName(found.lastName);
      setPhone(found.phone ?? "");
      setEmail(found.email ?? "");
      setDocType(found.docType ?? "");
      setDocNumber(found.docNumber ?? "");
      setSegment(found.segment);
    } else {
      setFirstName("");
      setLastName("");
      setPhone("");
      setEmail("");
      setDocType("");
      setDocNumber("");
      setSegment("trabajo");
    }
  };

  const selectedType = roomTypes.find((rt) => rt.id === roomTypeId);
  const roomsForType = useMemo(
    () => rooms.filter((r) => r.roomTypeId === roomTypeId),
    [rooms, roomTypeId]
  );

  const quote = useMemo(() => {
    try {
      const nights = diffNights(checkIn, checkOut);
      if (nights <= 0 || !selectedType) return null;
      const rate = Number(selectedType.basePrice);
      const subtotal = nights * rate;
      const discount =
        applyBenefit && activeGuest?.availableBenefitId
          ? Math.min(subtotal, rate)
          : 0;
      return {
        nights,
        rate,
        subtotal,
        discount,
        total: Math.max(0, subtotal - discount),
      };
    } catch {
      return null;
    }
  }, [checkIn, checkOut, selectedType, applyBenefit, activeGuest]);

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="existingGuestId" value={selectedGuestId} />
      {applyBenefit && activeGuest?.availableBenefitId ? (
        <input
          type="hidden"
          name="applyBenefitId"
          value={activeGuest.availableBenefitId}
        />
      ) : null}

      {state.message && !state.ok ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{state.message}</span>
        </div>
      ) : null}

      {/* Sección 1: Estancia y habitación */}
      <section className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-[#6B1E2E]">
          1. Fechas y habitación
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="checkIn"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Ingreso *
            </label>
            <input
              id="checkIn"
              name="checkIn"
              type="date"
              required
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm outline-none focus:border-[#6B1E2E]"
            />
          </div>

          <div>
            <label
              htmlFor="checkOut"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Salida *
            </label>
            <input
              id="checkOut"
              name="checkOut"
              type="date"
              required
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm outline-none focus:border-[#6B1E2E]"
            />
          </div>

          <div>
            <label
              htmlFor="roomTypeId"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Tipo de habitación *
            </label>
            <select
              id="roomTypeId"
              name="roomTypeId"
              required
              value={roomTypeId}
              onChange={(e) => {
                setRoomTypeId(e.target.value);
                setPreferredRoomId("");
              }}
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] bg-white px-3 text-sm outline-none focus:border-[#6B1E2E]"
            >
              {roomTypes.map((rt) => (
                <option key={rt.id} value={rt.id}>
                  {rt.name} ({formatMoney(rt.basePrice)}/noche)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="preferredRoomId"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Habitación específica (opcional)
            </label>
            <select
              id="preferredRoomId"
              name="preferredRoomId"
              value={preferredRoomId}
              onChange={(e) => setPreferredRoomId(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] bg-white px-3 text-sm outline-none focus:border-[#6B1E2E]"
            >
              <option value="">Automática (menor número libre)</option>
              {roomsForType.map((rm) => (
                <option key={rm.id} value={rm.id}>
                  Hab. {rm.number} (Piso {rm.floor} ·{" "}
                  {ROOM_STATUS_LABELS[rm.status]})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="adults"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Adultos *
            </label>
            <input
              id="adults"
              name="adults"
              type="number"
              min={1}
              max={6}
              defaultValue={2}
              required
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm outline-none focus:border-[#6B1E2E]"
            />
          </div>

          <div>
            <label
              htmlFor="children"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Niños
            </label>
            <input
              id="children"
              name="children"
              type="number"
              min={0}
              max={6}
              defaultValue={0}
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm outline-none focus:border-[#6B1E2E]"
            />
          </div>

          <div>
            <label
              htmlFor="channel"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Canal de origen *
            </label>
            <select
              id="channel"
              name="channel"
              defaultValue="recepcion"
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] bg-white px-3 text-sm outline-none focus:border-[#6B1E2E]"
            >
              <option value="recepcion">Presencial (Recepción)</option>
              <option value="telefono">Teléfono</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="facebook">Facebook</option>
              <option value="instagram">Instagram</option>
              <option value="tiktok">TikTok</option>
              <option value="google">Google</option>
              <option value="booking">Booking</option>
              <option value="otro">Otro</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="arrivalTime"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Hora estimada de llegada
            </label>
            <input
              id="arrivalTime"
              name="arrivalTime"
              type="text"
              placeholder="Ej. 14:00"
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm outline-none focus:border-[#6B1E2E]"
            />
          </div>
        </div>

        {/* Resumen de tarifa calculada */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FBF6EE] px-4 py-3 text-sm">
          <span className="flex items-center gap-2 font-medium text-[#5A4448]">
            <Calculator className="h-4 w-4 text-[#6B1E2E]" />
            {quote
              ? `${quote.nights} noche${quote.nights === 1 ? "" : "s"} × ${formatMoney(quote.rate)}${
                  quote.discount > 0
                    ? ` − Beneficio ${formatMoney(quote.discount)}`
                    : ""
                }`
              : "Selecciona fechas válidas para calcular el total"}
          </span>
          {quote ? (
            <span className="text-base font-bold text-[#6B1E2E]">
              Total: {formatMoney(quote.total)}
            </span>
          ) : null}
        </div>
      </section>

      {/* Sección 2: Huésped y Fidelización */}
      <section className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#6B1E2E]">
            2. Datos del huésped
          </h2>
          <div className="w-full sm:w-80">
            <label
              htmlFor="guestSelect"
              className="mb-1 block text-[11px] font-medium text-[#5A4448]"
            >
              Huésped registrado (o crear nuevo abajo)
            </label>
            <select
              id="guestSelect"
              value={selectedGuestId}
              onChange={(e) => handleGuestSelect(e.target.value)}
              className="min-h-[42px] w-full rounded-lg border border-[#E6D9C7] bg-white px-3 text-xs outline-none focus:border-[#6B1E2E]"
            >
              <option value="">+ Nuevo huésped (o buscar por celular)</option>
              {guests.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.lastName}, {g.firstName}
                  {g.phone ? ` (${g.phone})` : ""}
                  {g.availableBenefitId ? " ★ Beneficio disponible" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Beneficio disponible para cliente frecuente */}
        {activeGuest?.availableBenefitId && quote ? (
          <div className="mt-4 rounded-xl border border-[#C9A227] bg-[#C9A227]/15 p-4 text-sm">
            <div className="flex items-start gap-2.5">
              <Gift className="mt-0.5 h-5 w-5 shrink-0 text-[#6B1E2E]" />
              <div className="flex-1">
                <p className="font-bold text-[#6B1E2E]">
                  Cliente frecuente ({activeGuest.staysCount} estancias) —
                  Beneficio disponible
                </p>
                <p className="mt-0.5 text-xs text-[#4B363A]">
                  Este huésped cuenta con una noche de descuento sin usar (
                  -{formatMoney(Math.min(quote.subtotal, quote.rate))}).
                </p>
                <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 font-semibold text-[#6B1E2E]">
                  <input
                    type="checkbox"
                    checked={applyBenefit}
                    onChange={(e) => setApplyBenefit(e.target.checked)}
                    className="h-4 w-4 accent-[#6B1E2E]"
                  />
                  Aplicar beneficio de 1 noche de descuento en esta reserva
                </label>
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label
              htmlFor="firstName"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Nombre *
            </label>
            <input
              id="firstName"
              name="firstName"
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Ej. Juan"
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm outline-none focus:border-[#6B1E2E]"
            />
          </div>

          <div>
            <label
              htmlFor="lastName"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Apellido *
            </label>
            <input
              id="lastName"
              name="lastName"
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Ej. Pérez"
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm outline-none focus:border-[#6B1E2E]"
            />
          </div>

          <div>
            <label
              htmlFor="phone"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Celular (E.164 recomendado)
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+51999888777"
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm outline-none focus:border-[#6B1E2E]"
            />
          </div>

          <div>
            <label
              htmlFor="docType"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Tipo de documento (opcional al reservar)
            </label>
            <select
              id="docType"
              name="docType"
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] bg-white px-3 text-sm outline-none focus:border-[#6B1E2E]"
            >
              <option value="">Pedir en check-in</option>
              <option value="DNI">DNI</option>
              <option value="CE">Carnet de Extranjería</option>
              <option value="PAS">Pasaporte</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="docNumber"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Número de documento
            </label>
            <input
              id="docNumber"
              name="docNumber"
              type="text"
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              placeholder="8 dígitos (DNI)"
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm outline-none focus:border-[#6B1E2E]"
            />
          </div>

          <div>
            <label
              htmlFor="segment"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Motivo / Segmento
            </label>
            <select
              id="segment"
              name="segment"
              value={segment}
              onChange={(e) => setSegment(e.target.value as GuestSegment)}
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] bg-white px-3 text-sm outline-none focus:border-[#6B1E2E]"
            >
              <option value="trabajo">Trabajo</option>
              <option value="pareja">Pareja</option>
              <option value="familia">Familia</option>
              <option value="turismo">Turismo</option>
              <option value="otro">Otro</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Correo electrónico (opcional)
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="huesped@correo.com"
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm outline-none focus:border-[#6B1E2E]"
            />
          </div>

          <div>
            <label
              htmlFor="invoiceType"
              className="mb-1 block text-xs font-medium text-[#5A4448]"
            >
              Comprobante
            </label>
            <select
              id="invoiceType"
              name="invoiceType"
              value={invoiceType}
              onChange={(e) =>
                setInvoiceType(e.target.value as "boleta" | "factura")
              }
              className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] bg-white px-3 text-sm outline-none focus:border-[#6B1E2E]"
            >
              <option value="boleta">Boleta electrónica</option>
              <option value="factura">Factura electrónica</option>
            </select>
          </div>

          {invoiceType === "factura" ? (
            <div>
              <label
                htmlFor="ruc"
                className="mb-1 block text-xs font-medium text-[#5A4448]"
              >
                RUC (11 dígitos) *
              </label>
              <input
                id="ruc"
                name="ruc"
                type="text"
                required
                maxLength={11}
                placeholder="20XXXXXXXXX"
                className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm outline-none focus:border-[#6B1E2E]"
              />
            </div>
          ) : null}
        </div>

        <div className="mt-4">
          <label
            htmlFor="notes"
            className="mb-1 block text-xs font-medium text-[#5A4448]"
          >
            Notas internas
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={2}
            placeholder="Preferencias, cochera, observaciones..."
            className="w-full rounded-lg border border-[#E6D9C7] px-3 py-2 text-sm outline-none focus:border-[#6B1E2E]"
          />
        </div>
      </section>

      {/* Sección 3: Pago inicial opcional */}
      <section className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs">
        <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-semibold text-[#6B1E2E]">
          <input
            type="checkbox"
            name="registerInitialPayment"
            checked={registerPayment}
            onChange={(e) => setRegisterPayment(e.target.checked)}
            className="h-4 w-4 accent-[#6B1E2E]"
          />
          Registrar pago o adelanto ahora (confirma la reserva al instante)
        </label>

        {registerPayment ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="initialPaymentAmount"
                className="mb-1 block text-xs font-medium text-[#5A4448]"
              >
                Monto (S/)
              </label>
              <input
                id="initialPaymentAmount"
                name="initialPaymentAmount"
                type="number"
                step="0.01"
                min="0"
                defaultValue={quote ? Math.min(quote.rate, quote.total) : 50}
                className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm outline-none focus:border-[#6B1E2E]"
              />
            </div>

            <div>
              <label
                htmlFor="initialPaymentMethod"
                className="mb-1 block text-xs font-medium text-[#5A4448]"
              >
                Método de pago
              </label>
              <select
                id="initialPaymentMethod"
                name="initialPaymentMethod"
                defaultValue="efectivo"
                className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] bg-white px-3 text-sm outline-none focus:border-[#6B1E2E]"
              >
                <option value="efectivo">Efectivo</option>
                <option value="yape">Yape</option>
                <option value="plin">Plin</option>
                <option value="tarjeta">Tarjeta</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="initialPaymentReference"
                className="mb-1 block text-xs font-medium text-[#5A4448]"
              >
                Referencia / N.° operación
              </label>
              <input
                id="initialPaymentReference"
                name="initialPaymentReference"
                type="text"
                placeholder="Opcional en efectivo"
                className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm outline-none focus:border-[#6B1E2E]"
              />
            </div>
          </div>
        ) : null}
      </section>

      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#6B1E2E] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#571724] disabled:opacity-60"
        >
          <CheckCircle2 className="h-4 w-4" />
          {isPending ? "Guardando reserva..." : "Crear reserva"}
        </button>
      </div>
    </form>
  );
}
