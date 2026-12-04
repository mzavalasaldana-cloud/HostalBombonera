"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bot,
  CalendarDays,
  CheckCircle2,
  RotateCcw,
  Send,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";
import {
  resetSimulatorConversationAction,
  simulateIncomingAction,
} from "@/app/panel/whatsapp/actions";
import type { BotReply } from "@/lib/bot/types";
import { formatDateLima } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import {
  RESERVATION_STATUS_BADGE,
  RESERVATION_STATUS_LABELS,
} from "@/lib/ui-labels";
import type { ReservationStatus } from "@/db/schema";

export interface SimMessageItem {
  id: string;
  direction: "in" | "out";
  sender: "cliente" | "bot" | "recepcion";
  body: string;
}

export interface SimReservationItem {
  id: string;
  code: string;
  checkIn: string;
  checkOut: string;
  total: string;
  status: ReservationStatus;
  roomNumber: string;
}

export function WhatsAppSimulator({
  phone,
  initialMessages,
  initialState,
  initialHandoff,
  initialUnknownCount,
  hasActivePromoConsent,
  reservations,
}: {
  phone: string;
  initialMessages: SimMessageItem[];
  initialState: string;
  initialHandoff: boolean;
  initialUnknownCount: number;
  hasActivePromoConsent: boolean | null;
  reservations: SimReservationItem[];
}) {
  const router = useRouter();
  const [phoneInput, setPhoneInput] = useState(phone);
  const [messageText, setMessageText] = useState("");
  const [lastReplies, setLastReplies] = useState<BotReply[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function sendToBot(text: string, interactiveId?: string) {
    if (!text.trim() && !interactiveId) return;
    setError(null);

    startTransition(async () => {
      const res = await simulateIncomingAction({
        phone: phoneInput,
        body: text,
        interactiveId: interactiveId ?? null,
      });

      if (!res.ok) {
        setError(res.error ?? "Error en simulador.");
        return;
      }

      setLastReplies(res.replies);
      setMessageText("");
      router.refresh();
    });
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendToBot(messageText);
  }

  function handleReset() {
    setError(null);
    setLastReplies([]);
    startTransition(async () => {
      await resetSimulatorConversationAction(phoneInput);
      router.refresh();
    });
  }

  function handleSwitchPhone(e: React.FormEvent) {
    e.preventDefault();
    router.push(
      `/panel/whatsapp/simulador?phone=${encodeURIComponent(phoneInput)}`
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      {/* Izquierda: Chat estilo WhatsApp */}
      <section className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-xs lg:col-span-3">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1A7F4B] px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5" />
            <div>
              <h2 className="text-sm font-bold">
                Simulador Hostal La Bombonera
              </h2>
              <p className="text-[11px] text-white/85">
                Mismo motor determinista y base de datos real
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            disabled={isPending}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-white/15 px-3 py-1 text-xs font-semibold hover:bg-white/25"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reiniciar estado
          </button>
        </div>

        {/* Selector de teléfono simulado */}
        <form
          onSubmit={handleSwitchPhone}
          className="flex items-center gap-2 border-b border-border-subtle bg-surface px-4 py-2.5 text-xs"
        >
          <label htmlFor="sim-phone" className="font-semibold text-text-secondary">
            Celular cliente:
          </label>
          <input
            id="sim-phone"
            type="tel"
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            className="min-h-[36px] flex-1 rounded-lg border border-border-subtle bg-white px-2.5 text-xs"
          />
          <button
            type="submit"
            className="min-h-[36px] rounded-lg border border-brand-action px-3 font-semibold text-brand-action hover:bg-brand-action hover:text-white"
          >
            Cargar chat
          </button>
        </form>

        {/* Historial estilo WhatsApp */}
        <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#EFEAE2] p-4 min-h-[360px] max-h-[460px]">
          {initialMessages.length === 0 ? (
            <div className="mx-auto max-w-sm rounded-xl bg-white/90 p-4 text-center text-xs text-text-secondary">
              Envía <strong>“menú”</strong> o <strong>“hola”</strong> para
              iniciar la conversación con el asistente.
            </div>
          ) : (
            initialMessages.map((msg) => {
              const isClient = msg.direction === "in";
              return (
                <div
                  key={msg.id}
                  className={`flex ${isClient ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-3.5 py-2 text-sm shadow-2xs ${
                      isClient
                        ? "bg-[#D9FDD3] text-[#111B21]"
                        : "bg-white text-[#111B21]"
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.body}</p>
                    <span className="mt-1 block text-right text-[10px] text-stone-500">
                      {msg.sender}
                    </span>
                  </div>
                </div>
              );
            })
          )}

          {/* Botones interactivos de la última respuesta */}
          {lastReplies.map((r, rIdx) => {
            if (r.type === "buttons") {
              return (
                <div key={rIdx} className="flex flex-wrap gap-2 pt-1">
                  {r.buttons.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      disabled={isPending}
                      onClick={() => sendToBot(b.title, b.id)}
                      className="min-h-[36px] rounded-lg border border-[#1A7F4B] bg-white px-3 py-1 text-xs font-semibold text-[#1A7F4B] hover:bg-[#1A7F4B] hover:text-white"
                    >
                      {b.title}
                    </button>
                  ))}
                </div>
              );
            }
            if (r.type === "list") {
              return (
                <div key={rIdx} className="flex flex-wrap gap-1.5 pt-1">
                  {r.rows.map((row) => (
                    <button
                      key={row.id}
                      type="button"
                      disabled={isPending}
                      onClick={() => sendToBot(row.title, row.id)}
                      className="min-h-[36px] rounded-lg border border-[#1A7F4B] bg-white px-3 py-1 text-xs font-semibold text-[#1A7F4B] hover:bg-[#1A7F4B] hover:text-white"
                    >
                      {row.title}
                    </button>
                  ))}
                </div>
              );
            }
            return null;
          })}
        </div>

        {/* Atajos rápidos */}
        <div className="flex flex-wrap gap-1.5 border-t border-border-subtle bg-surface px-4 py-2">
          {["menú", "2", "mañana", "BAJA", "asesor"].map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={isPending}
              onClick={() => sendToBot(chip)}
              className="rounded-full border border-border-subtle bg-white px-2.5 py-1 text-[11px] font-medium text-brand-action hover:bg-brand-action hover:text-white"
            >
              {chip}
            </button>
          ))}
        </div>

        {error ? (
          <div className="bg-red-50 px-4 py-2 text-xs text-red-800">
            {error}
          </div>
        ) : null}

        <form
          onSubmit={handleFormSubmit}
          className="flex gap-2 border-t border-border-subtle bg-white p-3"
        >
          <input
            type="text"
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder="Escribe un mensaje como cliente..."
            aria-label="Mensaje para el simulador"
            className="min-h-[44px] flex-1 rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-[#1A7F4B]"
          />
          <button
            type="submit"
            disabled={isPending || !messageText.trim()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#1A7F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14653b] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Enviar
          </button>
        </form>
      </section>

      {/* Derecha: Estado en tiempo real y reservas creadas */}
      <aside className="space-y-4 lg:col-span-2">
        <div className="rounded-2xl border border-border-subtle bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold uppercase tracking-wide text-brand-deep">
            Estado del motor en BD
          </h3>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-text-secondary">Estado actual:</dt>
              <dd className="rounded bg-surface px-2 py-0.5 font-mono font-bold text-brand-action">
                {initialState}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-secondary">Derivado a recepción:</dt>
              <dd
                className={`font-bold ${
                  initialHandoff ? "text-amber-700" : "text-emerald-700"
                }`}
              >
                {initialHandoff ? "SÍ (bot en silencio)" : "No (bot activo)"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-secondary">Mensajes no entendidos:</dt>
              <dd className="font-semibold">{initialUnknownCount} / 2</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-text-secondary">Promociones (Ley 29733):</dt>
              <dd>
                {hasActivePromoConsent === true ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1A7F4B]">
                    <ShieldCheck className="h-3.5 w-3.5" /> Vigente
                  </span>
                ) : hasActivePromoConsent === false ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                    <ShieldOff className="h-3.5 w-3.5" /> Revocado / Sin opt-in
                  </span>
                ) : (
                  <span className="text-text-secondary">Sin huésped aún</span>
                )}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-brand-deep">
              <CheckCircle2 className="h-4 w-4 text-[#1A7F4B]" />
              Reservas creadas ({reservations.length})
            </h3>
            <Link
              href="/panel/calendario"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-action hover:underline"
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Calendario
            </Link>
          </div>

          {reservations.length === 0 ? (
            <p className="mt-3 text-xs text-text-secondary">
              Completa el flujo de reserva en el chat para ver aparecer aquí la
              reserva con canal <strong>whatsapp</strong> al instante.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {reservations.map((r) => (
                <li
                  key={r.id}
                  className="rounded-xl border border-border-subtle bg-surface p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/panel/reservas/${r.id}`}
                      className="font-bold text-brand-action hover:underline"
                    >
                      {r.code} · Hab. {r.roomNumber}
                    </Link>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${RESERVATION_STATUS_BADGE[r.status]}`}
                    >
                      {RESERVATION_STATUS_LABELS[r.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-text-secondary">
                    {formatDateLima(r.checkIn)} al {formatDateLima(r.checkOut)}{" "}
                    · <strong>{formatMoney(r.total)}</strong> · Canal:{" "}
                    <strong>whatsapp</strong>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
