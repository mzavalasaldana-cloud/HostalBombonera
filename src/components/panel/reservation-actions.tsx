"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  ArrowLeftRight,
  Ban,
  CheckCircle2,
  CreditCard,
  LogIn,
  LogOut,
} from "lucide-react";
import {
  cancelReservationAction,
  changeRoomAction,
  checkInAction,
  checkOutAction,
  recordPaymentAction,
  type ActionFeedback,
} from "@/app/panel/actions";
import { formatMoney } from "@/lib/money";
import type { DocType, ReservationStatus, RoomTypeCode } from "@/db/schema";

const initialFeedback: ActionFeedback = { ok: false, message: null };

function FeedbackBanner({ feedback }: { feedback: ActionFeedback }) {
  if (!feedback.message) return null;
  return (
    <div
      role="alert"
      className={`mt-3 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs ${
        feedback.ok
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : "border-red-200 bg-red-50 text-red-800"
      }`}
    >
      {feedback.ok ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
      )}
      <span>{feedback.message}</span>
    </div>
  );
}

export interface RoomChoice {
  id: string;
  number: string;
  floor: number;
  typeCode: RoomTypeCode;
}

export function ReservationActions({
  reservationId,
  status,
  balance,
  deposit,
  currentRoomId,
  guestDocType,
  guestDocNumber,
  rooms,
}: {
  reservationId: string;
  status: ReservationStatus;
  balance: number;
  deposit: number;
  currentRoomId: string;
  guestDocType: DocType | null;
  guestDocNumber: string | null;
  rooms: RoomChoice[];
}) {
  const [payState, payAction, payPending] = useActionState(
    recordPaymentAction,
    initialFeedback
  );
  const [inState, inAction, inPending] = useActionState(
    checkInAction,
    initialFeedback
  );
  const [outState, outAction, outPending] = useActionState(
    checkOutAction,
    initialFeedback
  );
  const [roomState, roomAction, roomPending] = useActionState(
    changeRoomAction,
    initialFeedback
  );
  const [cancelState, cancelAction, cancelPending] = useActionState(
    cancelReservationAction,
    initialFeedback
  );

  const [payRemainingOnCheckout, setPayRemainingOnCheckout] = useState(
    balance > 0
  );
  const [selectedPayMethod, setSelectedPayMethod] = useState<string>("yape");
  const [payAmountInput, setPayAmountInput] = useState<string>(
    (status === "pendiente_pago" && balance >= deposit && deposit > 0
      ? deposit
      : balance > 0
        ? balance
        : 50
    ).toFixed(2)
  );
  const [cashReceivedInput, setCashReceivedInput] = useState<string>("");

  const canPay = status !== "cancelada" && status !== "no_show";
  const canCheckIn = status === "confirmada" || status === "pendiente_pago";
  const canCheckOut = status === "en_casa";
  const canChangeRoom =
    status === "pendiente_pago" ||
    status === "confirmada" ||
    status === "en_casa";
  const canCancel = status === "pendiente_pago" || status === "confirmada";

  return (
    <div className="space-y-5">
      {/* 1. Verificar o registrar pago */}
      {canPay ? (
        <section
          id="pago"
          className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs"
        >
          <h2 className="flex items-center gap-2 text-base font-semibold text-brand-deep">
            <CreditCard className="h-4 w-4 text-brand-deep" />
            {status === "pendiente_pago"
              ? "Verificar / Registrar abono"
              : "Registrar pago adicional"}
          </h2>
          <form action={payAction} className="mt-4 grid gap-3 sm:grid-cols-3">
            <input type="hidden" name="reservationId" value={reservationId} />
            <input type="hidden" name="confirmIfPending" value="true" />

            <div>
              <label
                htmlFor="pay-amount"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Monto (S/) *
              </label>
              <input
                id="pay-amount"
                name="amount"
                type="number"
                step="0.01"
                min="0.10"
                required
                value={payAmountInput}
                onChange={(e) => setPayAmountInput(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
              />
            </div>

            <div>
              <label
                htmlFor="pay-method"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Método *
              </label>
              <select
                id="pay-method"
                name="method"
                value={selectedPayMethod}
                onChange={(e) => setSelectedPayMethod(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
              >
                <option value="yape">Yape</option>
                <option value="plin">Plin</option>
                <option value="efectivo">Efectivo</option>
                <option value="tarjeta">Tarjeta (POS)</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="pay-ref"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Referencia / Operación
              </label>
              <input
                id="pay-ref"
                name="reference"
                type="text"
                placeholder="Ej. YAPE-849201"
                className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
              />
            </div>

            {selectedPayMethod === "tarjeta" ? (
              <div className="grid gap-3 rounded-xl bg-surface p-3 sm:col-span-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-text-secondary">
                    Marca POS *
                  </label>
                  <select
                    name="posBrand"
                    required
                    className="min-h-[40px] w-full rounded-lg border border-border-subtle bg-white px-2 text-xs"
                  >
                    <option value="Visa">Visa</option>
                    <option value="Mastercard">Mastercard</option>
                    <option value="Otro">Otro</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-text-secondary">
                    Últimos 4 dígitos *
                  </label>
                  <input
                    name="posLast4"
                    type="text"
                    maxLength={4}
                    pattern="\d{4}"
                    required
                    placeholder="1234"
                    className="min-h-[40px] w-full rounded-lg border border-border-subtle bg-white px-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-text-secondary">
                    N.° voucher POS *
                  </label>
                  <input
                    name="posVoucher"
                    type="text"
                    required
                    placeholder="004512"
                    className="min-h-[40px] w-full rounded-lg border border-border-subtle bg-white px-2 text-xs"
                  />
                </div>
              </div>
            ) : null}

            {selectedPayMethod === "efectivo" ? (
              <div className="flex flex-wrap items-center gap-4 rounded-xl bg-surface p-3 sm:col-span-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-text-secondary">
                    Efectivo recibido (S/)
                  </label>
                  <input
                    name="cashReceived"
                    type="number"
                    step="0.10"
                    min="0"
                    value={cashReceivedInput}
                    onChange={(e) => setCashReceivedInput(e.target.value)}
                    placeholder={payAmountInput}
                    className="min-h-[40px] w-36 rounded-lg border border-border-subtle bg-white px-3 text-xs"
                  />
                </div>
                <div className="text-xs font-semibold text-brand-deep">
                  Vuelto:{" "}
                  <span className="text-sm font-bold text-brand-action">
                    {formatMoney(
                      Math.max(
                        0,
                        (Number(cashReceivedInput) || 0) -
                          (Number(payAmountInput) || 0)
                      )
                    )}
                  </span>
                </div>
              </div>
            ) : null}

            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={payPending}
                className="min-h-[44px] rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
              >
                {payPending
                  ? "Registrando..."
                  : status === "pendiente_pago"
                    ? "Verificar pago y confirmar reserva"
                    : "Registrar pago"}
              </button>
            </div>
          </form>
          <FeedbackBanner feedback={payState} />
        </section>
      ) : null}

      {/* 2. Check-in */}
      {canCheckIn ? (
        <section
          id="checkin"
          className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs"
        >
          <h2 className="flex items-center gap-2 text-base font-semibold text-brand-deep">
            <LogIn className="h-4 w-4" />
            Check-in (Ingreso del huésped)
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            Solicita y valida el documento de identidad antes de entregar la
            llave.
          </p>
          <form action={inAction} className="mt-4 grid gap-3 sm:grid-cols-3">
            <input type="hidden" name="reservationId" value={reservationId} />

            <div>
              <label
                htmlFor="docType"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Tipo documento *
              </label>
              <select
                id="docType"
                name="docType"
                defaultValue={guestDocType ?? "DNI"}
                className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
              >
                <option value="DNI">DNI</option>
                <option value="CE">Carnet de Extranjería</option>
                <option value="PAS">Pasaporte</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="docNumber"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Número de documento *
              </label>
              <input
                id="docNumber"
                name="docNumber"
                type="text"
                required
                defaultValue={guestDocNumber ?? ""}
                placeholder="8 dígitos (DNI)"
                className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={inPending}
                className="min-h-[44px] w-full rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
              >
                {inPending ? "Procesando..." : "Confirmar Check-in"}
              </button>
            </div>
          </form>
          <FeedbackBanner feedback={inState} />
        </section>
      ) : null}

      {/* 3. Check-out */}
      {canCheckOut ? (
        <section
          id="checkout"
          className="rounded-xl border border-brand-light/60 bg-white p-5 shadow-xs"
        >
          <h2 className="flex items-center gap-2 text-base font-semibold text-brand-deep">
            <LogOut className="h-4 w-4 text-brand-deep" />
            Check-out (Salida del huésped)
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            Exige saldo en cero. Al completar, la habitación pasa a limpieza y se
            suma 1 estancia al huésped.
          </p>

          <form action={outAction} className="mt-4 space-y-3">
            <input type="hidden" name="reservationId" value={reservationId} />
            <input
              type="hidden"
              name="payRemaining"
              value={balance > 0 && payRemainingOnCheckout ? "true" : "false"}
            />

            {balance > 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
                <p className="font-semibold">
                  Saldo pendiente: {formatMoney(balance)}
                </p>
                <label className="mt-2 flex cursor-pointer items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={payRemainingOnCheckout}
                    onChange={(e) =>
                      setPayRemainingOnCheckout(e.target.checked)
                    }
                    className="h-4 w-4 accent-brand-action"
                  />
                  Registrar el pago del saldo ahora para completar el check-out
                </label>

                {payRemainingOnCheckout ? (
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor="out-amount"
                        className="mb-1 block text-xs font-medium"
                      >
                        Monto (S/)
                      </label>
                      <input
                        id="out-amount"
                        name="paymentAmount"
                        type="number"
                        step="0.01"
                        min="0.01"
                        defaultValue={balance.toFixed(2)}
                        className="min-h-[42px] w-full rounded-lg border border-amber-300 bg-white px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="out-method"
                        className="mb-1 block text-xs font-medium"
                      >
                        Método
                      </label>
                      <select
                        id="out-method"
                        name="paymentMethod"
                        defaultValue="efectivo"
                        className="min-h-[42px] w-full rounded-lg border border-amber-300 bg-white px-3 text-sm"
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
                        htmlFor="out-ref"
                        className="mb-1 block text-xs font-medium"
                      >
                        Referencia
                      </label>
                      <input
                        id="out-ref"
                        name="paymentReference"
                        type="text"
                        placeholder="Opcional"
                        className="min-h-[42px] w-full rounded-lg border border-amber-300 bg-white px-3 text-sm"
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
                Saldo en S/ 0,00. Listo para finalizar la estancia.
              </p>
            )}

            <button
              type="submit"
              disabled={outPending}
              className="min-h-[44px] rounded-lg bg-brand-light px-5 py-2 text-sm font-semibold text-text-primary hover:bg-brand-light/85 disabled:opacity-60"
            >
              {outPending ? "Finalizando..." : "Completar Check-out"}
            </button>
          </form>
          <FeedbackBanner feedback={outState} />
        </section>
      ) : null}

      {/* 4. Cambiar habitación */}
      {canChangeRoom ? (
        <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-semibold text-brand-deep">
            <ArrowLeftRight className="h-4 w-4" />
            Cambiar habitación
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            La base de datos impide reasignar a una habitación que tenga cruce en
            estas fechas.
          </p>
          <form action={roomAction} className="mt-4 flex flex-wrap gap-3">
            <input type="hidden" name="reservationId" value={reservationId} />
            <select
              name="newRoomId"
              aria-label="Nueva habitación"
              defaultValue=""
              required
              className="min-h-[44px] flex-1 rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
            >
              <option value="" disabled>
                Selecciona nueva habitación...
              </option>
              {rooms
                .filter((r) => r.id !== currentRoomId)
                .map((rm) => (
                  <option key={rm.id} value={rm.id}>
                    Hab. {rm.number} (Piso {rm.floor} · {rm.typeCode})
                  </option>
                ))}
            </select>
            <button
              type="submit"
              disabled={roomPending}
              className="min-h-[44px] rounded-lg border border-brand-action px-4 py-2 text-sm font-semibold text-brand-action hover:bg-brand-action hover:text-white disabled:opacity-60"
            >
              {roomPending ? "Cambiando..." : "Reasignar habitación"}
            </button>
          </form>
          <FeedbackBanner feedback={roomState} />
        </section>
      ) : null}

      {/* 5. Cancelar / No show */}
      {canCancel ? (
        <section className="rounded-xl border border-red-200 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-semibold text-red-800">
            <Ban className="h-4 w-4" />
            Anular reserva o marcar No Show
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            No se eliminan registros; la anulación requiere motivo y queda en
            auditoría.
          </p>
          <form action={cancelAction} className="mt-4 grid gap-3 sm:grid-cols-3">
            <input type="hidden" name="reservationId" value={reservationId} />
            <div>
              <label
                htmlFor="targetStatus"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Acción *
              </label>
              <select
                id="targetStatus"
                name="targetStatus"
                defaultValue="cancelada"
                className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-red-600"
              >
                <option value="cancelada">Cancelar reserva</option>
                <option value="no_show">Marcar No Show</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="reason"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Motivo obligatorio *
              </label>
              <input
                id="reason"
                name="reason"
                type="text"
                required
                minLength={3}
                placeholder="Ej. Huésped reprogramó viaje / No se presentó"
                className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-red-600"
              />
            </div>

            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={cancelPending}
                className="min-h-[44px] rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {cancelPending ? "Procesando..." : "Confirmar anulación"}
              </button>
            </div>
          </form>
          <FeedbackBanner feedback={cancelState} />
        </section>
      ) : null}
    </div>
  );
}
