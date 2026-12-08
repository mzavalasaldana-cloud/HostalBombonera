"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  LogIn,
  LogOut,
  RefreshCw,
  Sparkles,
  UserCheck,
  Wrench,
  X,
} from "lucide-react";
import {
  checkInAction,
  checkOutAction,
  recordPaymentAction,
  updateRoomStatusInlineAction,
  type ActionFeedback,
} from "@/app/panel/actions";
import type { RoomBoardItem, RoomBoardState } from "@/lib/room-board";

interface StateMeta {
  key: RoomBoardState;
  label: string;
  cardClass: string;
  pillClass: string;
  activePillClass: string;
  badgeClass: string;
}

const STATE_ORDER: RoomBoardState[] = [
  "disponible",
  "reservada_hoy",
  "ocupada",
  "sale_hoy",
  "limpieza",
  "mantenimiento",
];

const STATE_META: Record<RoomBoardState, StateMeta> = {
  disponible: {
    key: "disponible",
    label: "Disponible",
    cardClass:
      "border-emerald-300 border-l-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-700 dark:border-l-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-100",
    pillClass:
      "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-100 dark:hover:bg-emerald-900/60",
    activePillClass:
      "border-emerald-700 bg-emerald-700 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950",
    badgeClass:
      "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/80 dark:text-emerald-100",
  },
  reservada_hoy: {
    key: "reservada_hoy",
    label: "Reservada hoy",
    cardClass:
      "border-sky-300 border-l-sky-600 bg-sky-50 text-sky-950 dark:border-sky-700 dark:border-l-sky-400 dark:bg-sky-950/60 dark:text-sky-100",
    pillClass:
      "border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-950/50 dark:text-sky-100 dark:hover:bg-sky-900/60",
    activePillClass:
      "border-sky-700 bg-sky-700 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950",
    badgeClass: "bg-sky-100 text-sky-900 dark:bg-sky-900/80 dark:text-sky-100",
  },
  ocupada: {
    key: "ocupada",
    label: "Ocupada",
    cardClass:
      "border-rose-300 border-l-rose-600 bg-rose-50 text-rose-950 dark:border-rose-700 dark:border-l-rose-400 dark:bg-rose-950/60 dark:text-rose-100",
    pillClass:
      "border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100 dark:border-rose-700 dark:bg-rose-950/50 dark:text-rose-100 dark:hover:bg-rose-900/60",
    activePillClass:
      "border-rose-700 bg-rose-700 text-white dark:border-rose-400 dark:bg-rose-500 dark:text-slate-950",
    badgeClass:
      "bg-rose-100 text-rose-900 dark:bg-rose-900/80 dark:text-rose-100",
  },
  sale_hoy: {
    key: "sale_hoy",
    label: "Sale hoy",
    cardClass:
      "border-purple-300 border-l-purple-600 bg-purple-50 text-purple-950 dark:border-purple-700 dark:border-l-purple-400 dark:bg-purple-950/60 dark:text-purple-100",
    pillClass:
      "border-purple-300 bg-purple-50 text-purple-900 hover:bg-purple-100 dark:border-purple-700 dark:bg-purple-950/50 dark:text-purple-100 dark:hover:bg-purple-900/60",
    activePillClass:
      "border-purple-700 bg-purple-700 text-white dark:border-purple-400 dark:bg-purple-500 dark:text-slate-950",
    badgeClass:
      "bg-purple-100 text-purple-900 dark:bg-purple-900/80 dark:text-purple-100",
  },
  limpieza: {
    key: "limpieza",
    label: "Limpieza",
    cardClass:
      "border-amber-300 border-l-amber-600 bg-amber-50 text-amber-950 dark:border-amber-700 dark:border-l-amber-400 dark:bg-amber-950/60 dark:text-amber-100",
    pillClass:
      "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-100 dark:hover:bg-amber-900/60",
    activePillClass:
      "border-amber-700 bg-amber-700 text-white dark:border-amber-400 dark:bg-amber-500 dark:text-slate-950",
    badgeClass:
      "bg-amber-100 text-amber-900 dark:bg-amber-900/80 dark:text-amber-100",
  },
  mantenimiento: {
    key: "mantenimiento",
    label: "Mantenimiento",
    cardClass:
      "border-slate-300 border-l-slate-600 bg-slate-100 text-slate-900 dark:border-slate-600 dark:border-l-slate-400 dark:bg-slate-800/80 dark:text-slate-100",
    pillClass:
      "border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700",
    activePillClass:
      "border-slate-800 bg-slate-800 text-white dark:border-slate-300 dark:bg-slate-200 dark:text-slate-950",
    badgeClass:
      "bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100",
  },
};

function StateIcon({ state, className }: { state: RoomBoardState; className?: string }) {
  switch (state) {
    case "disponible":
      return <CheckCircle2 className={className} aria-hidden="true" />;
    case "reservada_hoy":
      return <CalendarCheck className={className} aria-hidden="true" />;
    case "ocupada":
      return <UserCheck className={className} aria-hidden="true" />;
    case "sale_hoy":
      return <LogOut className={className} aria-hidden="true" />;
    case "limpieza":
      return <Sparkles className={className} aria-hidden="true" />;
    case "mantenimiento":
      return <Wrench className={className} aria-hidden="true" />;
  }
}

type ActiveModal =
  | {
      kind: "status";
      room: RoomBoardItem;
      targetStatus: "disponible" | "limpieza" | "mantenimiento";
      title: string;
      description: string;
      confirmLabel: string;
    }
  | {
      kind: "checkin";
      room: RoomBoardItem;
    }
  | {
      kind: "checkout";
      room: RoomBoardItem;
    }
  | {
      kind: "payment";
      room: RoomBoardItem;
    };

export function RoomBoard({
  initialItems,
  today,
}: {
  initialItems: RoomBoardItem[];
  today: string;
}) {
  const router = useRouter();
  const items = initialItems;
  const [filterState, setFilterState] = useState<RoomBoardState | null>(null);
  const [modal, setModal] = useState<ActiveModal | null>(null);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const [isPending, startTransition] = useTransition();

  // Check-in form fields
  const [docType, setDocType] = useState<"DNI" | "CE" | "PAS">("DNI");
  const [docNumber, setDocNumber] = useState("");

  // Payment / Checkout form fields
  const [payRemaining, setPayRemaining] = useState(true);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "efectivo" | "yape" | "plin" | "tarjeta" | "transferencia"
  >("efectivo");
  const [paymentReference, setPaymentReference] = useState("");
  const [posBrand, setPosBrand] = useState("");
  const [posLast4, setPosLast4] = useState("");
  const [posVoucher, setPosVoucher] = useState("");
  const [cashReceived, setCashReceived] = useState("");

  useEffect(() => {
    const id = setInterval(() => {
      router.refresh();
    }, 60_000);
    return () => clearInterval(id);
  }, [router]);

  const counts = useMemo(() => {
    const map: Record<RoomBoardState, number> = {
      disponible: 0,
      reservada_hoy: 0,
      ocupada: 0,
      sale_hoy: 0,
      limpieza: 0,
      mantenimiento: 0,
    };
    for (const item of items) {
      map[item.boardState] += 1;
    }
    return map;
  }, [items]);

  const floors = useMemo(() => {
    const filtered = filterState
      ? items.filter((item) => item.boardState === filterState)
      : items;
    const grouped = new Map<number, RoomBoardItem[]>();
    for (const item of filtered) {
      const list = grouped.get(item.floor) ?? [];
      list.push(item);
      grouped.set(item.floor, list);
    }
    return Array.from(grouped.entries()).sort((a, b) => a[0] - b[0]);
  }, [items, filterState]);

  function openCheckInModal(room: RoomBoardItem) {
    setFeedback(null);
    setDocType(room.activeReservation?.docType ?? "DNI");
    setDocNumber(room.activeReservation?.docNumber ?? "");
    setModal({ kind: "checkin", room });
  }

  function openCheckOutModal(room: RoomBoardItem) {
    setFeedback(null);
    const bal = room.activeReservation?.balance ?? 0;
    setPayRemaining(bal > 0);
    setPaymentAmount(bal > 0 ? bal.toFixed(2) : "0");
    setPaymentMethod("efectivo");
    setPaymentReference("");
    setModal({ kind: "checkout", room });
  }

  function openPaymentModal(room: RoomBoardItem) {
    setFeedback(null);
    const bal = room.activeReservation?.balance ?? 0;
    setPaymentAmount(bal > 0 ? bal.toFixed(2) : "");
    setPaymentMethod("efectivo");
    setPaymentReference("");
    setPosBrand("");
    setPosLast4("");
    setPosVoucher("");
    setCashReceived("");
    setModal({ kind: "payment", room });
  }

  function handleConfirmStatus() {
    if (!modal || modal.kind !== "status") return;
    const { room, targetStatus } = modal;
    startTransition(async () => {
      const res = await updateRoomStatusInlineAction(room.id, targetStatus);
      setFeedback(res);
      if (res.ok) {
        setModal(null);
        router.refresh();
      }
    });
  }

  function handleCheckInSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!modal || modal.kind !== "checkin" || !modal.room.activeReservation) return;
    const fd = new FormData();
    fd.set("reservationId", modal.room.activeReservation.reservationId);
    fd.set("docType", docType);
    fd.set("docNumber", docNumber);
    startTransition(async () => {
      const res = await checkInAction({ ok: false, message: "" }, fd);
      setFeedback(res);
      if (res.ok) {
        setModal(null);
        router.refresh();
      }
    });
  }

  function handleCheckOutSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!modal || modal.kind !== "checkout" || !modal.room.activeReservation) return;
    const fd = new FormData();
    fd.set("reservationId", modal.room.activeReservation.reservationId);
    fd.set("payRemaining", payRemaining ? "true" : "false");
    fd.set("paymentAmount", payRemaining ? paymentAmount : "0");
    fd.set("paymentMethod", paymentMethod);
    fd.set("paymentReference", paymentReference);
    startTransition(async () => {
      const res = await checkOutAction({ ok: false, message: "" }, fd);
      setFeedback(res);
      if (res.ok) {
        setModal(null);
        router.refresh();
      }
    });
  }

  function handlePaymentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!modal || modal.kind !== "payment" || !modal.room.activeReservation) return;
    const fd = new FormData();
    fd.set("reservationId", modal.room.activeReservation.reservationId);
    fd.set("amount", paymentAmount);
    fd.set("method", paymentMethod);
    fd.set("reference", paymentReference);
    fd.set("confirmIfPending", "true");
    if (paymentMethod === "tarjeta") {
      fd.set("posBrand", posBrand);
      fd.set("posLast4", posLast4);
      fd.set("posVoucher", posVoucher);
    }
    if (paymentMethod === "efectivo" && cashReceived) {
      fd.set("cashReceived", cashReceived);
    }
    startTransition(async () => {
      const res = await recordPaymentAction({ ok: false, message: "" }, fd);
      setFeedback(res);
      if (res.ok) {
        setModal(null);
        router.refresh();
      }
    });
  }

  return (
    <section className="space-y-4" aria-label="Tablero de habitaciones">
      {/* Contadores clicables */}
      <div className="flex flex-wrap items-center gap-2">
        {STATE_ORDER.map((stateKey) => {
          const meta = STATE_META[stateKey];
          const active = filterState === stateKey;
          return (
            <button
              key={stateKey}
              type="button"
              onClick={() =>
                setFilterState((prev) => (prev === stateKey ? null : stateKey))
              }
              aria-pressed={active}
              data-testid={`counter-${stateKey}`}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                active ? meta.activePillClass : meta.pillClass
              }`}
            >
              <StateIcon state={stateKey} className="h-3.5 w-3.5 shrink-0" />
              <span>{meta.label}</span>
              <span
                className="rounded-full bg-black/10 px-2 py-0.5 text-xs font-bold dark:bg-white/15"
                data-testid={`counter-value-${stateKey}`}
              >
                {counts[stateKey]}
              </span>
            </button>
          );
        })}

        {filterState ? (
          <button
            type="button"
            onClick={() => setFilterState(null)}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-border-subtle bg-white px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface dark:bg-slate-900 dark:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
            Ver todas ({items.length})
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => router.refresh()}
          title="Actualizar tablero"
          className="ml-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface dark:bg-slate-900 dark:text-slate-200"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Actualizar
        </button>
      </div>

      {feedback && !modal ? (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.ok
              ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-100"
              : "border-red-300 bg-red-50 text-red-900 dark:border-red-700 dark:bg-red-950/60 dark:text-red-100"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {floors.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-subtle bg-white p-8 text-center text-sm text-text-secondary dark:bg-slate-900">
          No hay habitaciones en estado{" "}
          <strong>{filterState ? STATE_META[filterState].label : ""}</strong>.
        </div>
      ) : (
        <div className="space-y-6">
          {floors.map(([floorNumber, floorRooms]) => (
            <div key={floorNumber} className="space-y-2.5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-text-secondary">
                Piso {floorNumber}
              </h2>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {floorRooms.map((room) => {
                  const meta = STATE_META[room.boardState];
                  const res = room.activeReservation;
                  return (
                    <article
                      key={room.id}
                      data-testid={`room-card-${room.number}`}
                      data-board-state={room.boardState}
                      className={`flex h-full flex-col justify-between rounded-xl border border-l-4 p-3.5 shadow-xs transition ${meta.cardClass}`}
                    >
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="text-lg font-extrabold leading-tight">
                              Hab. {room.number}
                            </h3>
                            <p className="text-xs font-medium opacity-85">
                              {room.shortType}
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${meta.badgeClass}`}
                          >
                            <StateIcon
                              state={room.boardState}
                              className="h-3.5 w-3.5 shrink-0"
                            />
                            {meta.label}
                          </span>
                        </div>

                        {res ? (
                          <div className="mt-3 space-y-1 border-t border-current/15 pt-2.5 text-xs">
                            <p className="truncate font-semibold">
                              {res.guestFirst} {res.guestLast}
                            </p>
                            {(room.boardState === "ocupada" ||
                              room.boardState === "sale_hoy") && (
                              <p className="opacity-90">Sale: {res.checkOut}</p>
                            )}
                            {res.balance > 0 ? (
                              <p className="font-bold">
                                Saldo: S/ {res.balance.toFixed(2)}
                              </p>
                            ) : null}
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-current/15 pt-2.5">
                        {room.boardState === "disponible" ? (
                          <>
                            <Link
                              href={`/panel/reservas/nueva?roomId=${room.id}&checkIn=${today}`}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-900 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                            >
                              <LogIn className="h-3.5 w-3.5" />
                              Registrar ingreso
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setFeedback(null);
                                setModal({
                                  kind: "status",
                                  room,
                                  targetStatus: "limpieza",
                                  title: `Enviar Hab. ${room.number} a limpieza`,
                                  description:
                                    "La habitación dejará de estar disponible para nuevas reservas hasta marcarla lista.",
                                  confirmLabel: "Confirmar",
                                });
                              }}
                              className="inline-flex min-h-[34px] items-center rounded-lg border border-current/25 bg-white/75 px-2.5 py-1 text-xs font-semibold hover:bg-white dark:bg-slate-900/60 dark:hover:bg-slate-900"
                            >
                              Limpieza
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFeedback(null);
                                setModal({
                                  kind: "status",
                                  room,
                                  targetStatus: "mantenimiento",
                                  title: `Enviar Hab. ${room.number} a mantenimiento`,
                                  description:
                                    "La habitación quedará bloqueada por mantenimiento.",
                                  confirmLabel: "Confirmar",
                                });
                              }}
                              className="inline-flex min-h-[34px] items-center rounded-lg border border-current/25 bg-white/75 px-2.5 py-1 text-xs font-semibold hover:bg-white dark:bg-slate-900/60 dark:hover:bg-slate-900"
                            >
                              Mantenimiento
                            </button>
                          </>
                        ) : null}

                        {room.boardState === "reservada_hoy" && res ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openCheckInModal(room)}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-sky-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-900 dark:bg-sky-600 dark:hover:bg-sky-500"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              Hacer check-in
                            </button>
                            <Link
                              href={`/panel/reservas/${res.reservationId}`}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-current/25 bg-white/75 px-2.5 py-1 text-xs font-semibold hover:bg-white dark:bg-slate-900/60 dark:hover:bg-slate-900"
                            >
                              Ver reserva
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          </>
                        ) : null}

                        {(room.boardState === "ocupada" ||
                          room.boardState === "sale_hoy") &&
                        res ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openCheckOutModal(room)}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
                            >
                              <LogOut className="h-3.5 w-3.5" />
                              Check-out
                            </button>
                            {res.balance > 0 ? (
                              <button
                                type="button"
                                onClick={() => openPaymentModal(room)}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-amber-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500"
                              >
                                <CreditCard className="h-3.5 w-3.5" />
                                Cobrar saldo
                              </button>
                            ) : null}
                            <Link
                              href={`/panel/reservas/${res.reservationId}`}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-current/25 bg-white/75 px-2.5 py-1 text-xs font-semibold hover:bg-white dark:bg-slate-900/60 dark:hover:bg-slate-900"
                            >
                              Ver reserva
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          </>
                        ) : null}

                        {room.boardState === "limpieza" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setFeedback(null);
                              setModal({
                                kind: "status",
                                room,
                                targetStatus: "disponible",
                                title: `Marcar Hab. ${room.number} como lista`,
                                description:
                                  "La habitación pasará a estado Disponible.",
                                confirmLabel: "Confirmar",
                              });
                            }}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-amber-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-900 dark:bg-amber-600 dark:hover:bg-amber-500"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Marcar lista
                          </button>
                        ) : null}

                        {room.boardState === "mantenimiento" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setFeedback(null);
                              setModal({
                                kind: "status",
                                room,
                                targetStatus: "disponible",
                                title: `Terminar mantenimiento de Hab. ${room.number}`,
                                description:
                                  "La habitación volverá a estado Disponible.",
                                confirmLabel: "Confirmar",
                              });
                            }}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-900 dark:bg-slate-200 dark:text-slate-950 dark:hover:bg-white"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Terminar mantenimiento
                          </button>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de acciones */}
      {modal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-white p-5 shadow-xl dark:bg-slate-900 dark:text-slate-100">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-bold text-brand-deep dark:text-white">
                {modal.kind === "status" && modal.title}
                {modal.kind === "checkin" &&
                  `Check-in · Hab. ${modal.room.number}`}
                {modal.kind === "checkout" &&
                  `Check-out · Hab. ${modal.room.number}`}
                {modal.kind === "payment" &&
                  `Cobrar saldo · Hab. ${modal.room.number}`}
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Cerrar modal"
                className="rounded-lg p-1 text-text-secondary hover:bg-surface"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {feedback && !feedback.ok ? (
              <p className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-900 dark:border-red-700 dark:bg-red-950/60 dark:text-red-100">
                {feedback.message}
              </p>
            ) : null}

            {modal.kind === "status" ? (
              <div className="mt-3 space-y-4">
                <p className="text-sm text-text-secondary dark:text-slate-300">
                  {modal.description}
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="min-h-[40px] rounded-lg border border-border-subtle px-4 py-2 text-sm font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleConfirmStatus}
                    className="min-h-[40px] rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
                  >
                    {isPending ? "Guardando..." : modal.confirmLabel}
                  </button>
                </div>
              </div>
            ) : null}

            {modal.kind === "checkin" && modal.room.activeReservation ? (
              <form onSubmit={handleCheckInSubmit} className="mt-3 space-y-3">
                <p className="text-sm text-text-secondary dark:text-slate-300">
                  Huésped:{" "}
                  <strong>
                    {modal.room.activeReservation.guestFirst}{" "}
                    {modal.room.activeReservation.guestLast}
                  </strong>
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label
                      htmlFor="board-doc-type"
                      className="mb-1 block text-xs font-semibold"
                    >
                      Documento
                    </label>
                    <select
                      id="board-doc-type"
                      value={docType}
                      onChange={(e) =>
                        setDocType(e.target.value as "DNI" | "CE" | "PAS")
                      }
                      className="w-full rounded-lg border border-border-subtle bg-white px-2.5 py-2 text-sm dark:bg-slate-800"
                    >
                      <option value="DNI">DNI</option>
                      <option value="CE">CE</option>
                      <option value="PAS">PAS</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label
                      htmlFor="board-doc-number"
                      className="mb-1 block text-xs font-semibold"
                    >
                      Número
                    </label>
                    <input
                      id="board-doc-number"
                      type="text"
                      required
                      minLength={6}
                      value={docNumber}
                      onChange={(e) => setDocNumber(e.target.value)}
                      placeholder="Ej. 45891234"
                      className="w-full rounded-lg border border-border-subtle bg-white px-3 py-2 text-sm dark:bg-slate-800"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="min-h-[40px] rounded-lg border border-border-subtle px-4 py-2 text-sm font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="min-h-[40px] rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
                  >
                    {isPending ? "Procesando..." : "Confirmar check-in"}
                  </button>
                </div>
              </form>
            ) : null}

            {modal.kind === "checkout" && modal.room.activeReservation ? (
              <form onSubmit={handleCheckOutSubmit} className="mt-3 space-y-3">
                <p className="text-sm text-text-secondary dark:text-slate-300">
                  Huésped:{" "}
                  <strong>
                    {modal.room.activeReservation.guestFirst}{" "}
                    {modal.room.activeReservation.guestLast}
                  </strong>
                </p>
                {modal.room.activeReservation.balance > 0 ? (
                  <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-700 dark:bg-amber-950/50">
                    <p className="text-xs font-bold text-amber-950 dark:text-amber-100">
                      Saldo pendiente: S/{" "}
                      {modal.room.activeReservation.balance.toFixed(2)}
                    </p>
                    <label className="flex items-center gap-2 text-xs font-medium">
                      <input
                        type="checkbox"
                        checked={payRemaining}
                        onChange={(e) => setPayRemaining(e.target.checked)}
                      />
                      Registrar pago del saldo al hacer check-out
                    </label>
                    {payRemaining ? (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor="co-amount"
                            className="mb-1 block text-xs font-semibold"
                          >
                            Monto (S/)
                          </label>
                          <input
                            id="co-amount"
                            type="number"
                            step="0.01"
                            min="0.01"
                            required
                            value={paymentAmount}
                            onChange={(e) => setPaymentAmount(e.target.value)}
                            className="w-full rounded-lg border border-border-subtle bg-white px-2.5 py-1.5 text-sm dark:bg-slate-800"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="co-method"
                            className="mb-1 block text-xs font-semibold"
                          >
                            Método
                          </label>
                          <select
                            id="co-method"
                            value={paymentMethod}
                            onChange={(e) =>
                              setPaymentMethod(
                                e.target.value as typeof paymentMethod
                              )
                            }
                            className="w-full rounded-lg border border-border-subtle bg-white px-2.5 py-1.5 text-sm dark:bg-slate-800"
                          >
                            <option value="efectivo">Efectivo</option>
                            <option value="yape">Yape</option>
                            <option value="plin">Plin</option>
                            <option value="tarjeta">Tarjeta (POS)</option>
                            <option value="transferencia">Transferencia</option>
                          </select>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-sm text-text-secondary dark:text-slate-300">
                    No tiene saldo pendiente. La habitación pasará a limpieza.
                  </p>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="min-h-[40px] rounded-lg border border-border-subtle px-4 py-2 text-sm font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="min-h-[40px] rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
                  >
                    {isPending ? "Procesando..." : "Confirmar check-out"}
                  </button>
                </div>
              </form>
            ) : null}

            {modal.kind === "payment" && modal.room.activeReservation ? (
              <form onSubmit={handlePaymentSubmit} className="mt-3 space-y-3">
                <p className="text-sm text-text-secondary dark:text-slate-300">
                  Saldo pendiente:{" "}
                  <strong>
                    S/ {modal.room.activeReservation.balance.toFixed(2)}
                  </strong>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="pay-amount"
                      className="mb-1 block text-xs font-semibold"
                    >
                      Monto (S/)
                    </label>
                    <input
                      id="pay-amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      className="w-full rounded-lg border border-border-subtle bg-white px-2.5 py-2 text-sm dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pay-method"
                      className="mb-1 block text-xs font-semibold"
                    >
                      Método
                    </label>
                    <select
                      id="pay-method"
                      value={paymentMethod}
                      onChange={(e) =>
                        setPaymentMethod(e.target.value as typeof paymentMethod)
                      }
                      className="w-full rounded-lg border border-border-subtle bg-white px-2.5 py-2 text-sm dark:bg-slate-800"
                    >
                      <option value="efectivo">Efectivo</option>
                      <option value="yape">Yape</option>
                      <option value="plin">Plin</option>
                      <option value="tarjeta">Tarjeta (POS)</option>
                      <option value="transferencia">Transferencia</option>
                    </select>
                  </div>
                </div>
                {paymentMethod === "tarjeta" ? (
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Marca"
                      value={posBrand}
                      onChange={(e) => setPosBrand(e.target.value)}
                      className="rounded-lg border border-border-subtle bg-white px-2.5 py-2 text-sm dark:bg-slate-800"
                    />
                    <input
                      type="text"
                      required
                      pattern="\d{4}"
                      maxLength={4}
                      placeholder="4 díg."
                      value={posLast4}
                      onChange={(e) => setPosLast4(e.target.value)}
                      className="rounded-lg border border-border-subtle bg-white px-2.5 py-2 text-sm dark:bg-slate-800"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Voucher"
                      value={posVoucher}
                      onChange={(e) => setPosVoucher(e.target.value)}
                      className="rounded-lg border border-border-subtle bg-white px-2.5 py-2 text-sm dark:bg-slate-800"
                    />
                  </div>
                ) : null}
                {paymentMethod === "efectivo" ? (
                  <div>
                    <label
                      htmlFor="pay-cash-received"
                      className="mb-1 block text-xs font-semibold"
                    >
                      Efectivo recibido (opcional)
                    </label>
                    <input
                      id="pay-cash-received"
                      type="number"
                      step="0.01"
                      value={cashReceived}
                      onChange={(e) => setCashReceived(e.target.value)}
                      className="w-full rounded-lg border border-border-subtle bg-white px-2.5 py-2 text-sm dark:bg-slate-800"
                    />
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="pay-ref"
                      className="mb-1 block text-xs font-semibold"
                    >
                      Referencia (opcional)
                    </label>
                    <input
                      id="pay-ref"
                      type="text"
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      className="w-full rounded-lg border border-border-subtle bg-white px-2.5 py-2 text-sm dark:bg-slate-800"
                    />
                  </div>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="min-h-[40px] rounded-lg border border-border-subtle px-4 py-2 text-sm font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="min-h-[40px] rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
                  >
                    {isPending ? "Registrando..." : "Registrar pago"}
                  </button>
                </div>
              </form>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
