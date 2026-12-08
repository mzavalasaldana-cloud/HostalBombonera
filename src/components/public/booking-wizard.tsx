"use client";

import { useActionState, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  CalendarDays,
  Check,
  Clock,
  Copy,
  FileText,
  Lock,
  MessageCircle,
  QrCode,
  Search,
  ShieldCheck,
  ShoppingBag,
  Upload,
  Users,
} from "lucide-react";
import {
  confirmWebPaymentAction,
  createWebHoldAction,
  previewPromoOrVoucherAction,
  type PublicBookingFeedback,
} from "@/app/reservar/actions";
import { ReferentialPhoto } from "@/components/public/referential-photo";
import { trackGaEvent } from "@/lib/analytics";
import type { DailyCalendarSlot } from "@/lib/availability";
import { resolveBookingStep, type BookingStep } from "@/lib/booking-steps";
import { prepareProofFileForUpload } from "@/lib/client-image-resize";
import { addDaysISO, formatDateLima } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { DateSuggestion } from "@/lib/public-booking";
import type { DepositRule } from "@/lib/public-constants";
import type { RoomTypeCode } from "@/db/schema";
import type { PublicProductItem } from "@/lib/store";

export interface WizardRoomType {
  roomTypeId: string;
  code: RoomTypeCode;
  name: string;
  capacity: number;
  basePrice: number;
  nights: number;
  total: number;
  availableCount: number;
  photo: string;
}

export interface HoldSummary {
  code: string;
  status: string;
  paymentReported?: boolean;
  paymentObservation?: string | null;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults?: number;
  children?: number;
  nightlyRate?: number;
  total: number;
  deposit: number;
  roomNumber: string;
  roomTypeName: string;
  roomTypePhoto?: string;
  arrivalTime: string | null;
  holdExpiresAtIso: string | null;
  initialSecondsLeft: number;
}

const initialFeedback: PublicBookingFeedback = { ok: false, error: null };

function StepIndicator({
  currentStep,
  onGoStep,
}: {
  currentStep: BookingStep | 4;
  onGoStep?: (step: BookingStep) => void;
}) {
  const t = useTranslations("booking");
  const isEn = useLocale() === "en";
  const activeStep = resolveBookingStep(currentStep);

  const steps = [
    { num: 1 as const, label: t("step1") },
    { num: 2 as const, label: t("step2") },
    { num: 3 as const, label: t("step3") },
  ];
  const currentLabel =
    steps.find((s) => s.num === activeStep)?.label ?? t("step1");
  const progressPct = activeStep === 1 ? "33.33%" : activeStep === 2 ? "66.66%" : "100%";

  return (
    <nav
      aria-label={isEn ? "Booking progress" : "Progreso de reserva"}
      className="mb-5"
    >
      {/* Celular: una sola línea + barra de progreso fina */}
      <div className="sm:hidden">
        <p className="mb-1.5 text-xs font-semibold text-brand-deep">
          {isEn
            ? `Step ${activeStep} of 3 · ${currentLabel}`
            : `Paso ${activeStep} de 3 · ${currentLabel}`}
        </p>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div
            className="h-full rounded-full bg-brand-action transition-all duration-300"
            style={{ width: progressPct }}
          />
        </div>
      </div>

      {/* Escritorio / tablet: barra de progreso simple de 3 pasos */}
      <ol className="hidden items-center sm:flex">
        {steps.map((s, idx) => {
          const isDone = s.num < activeStep;
          const isCurrent = s.num === activeStep;

          const circle = (
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                isCurrent
                  ? "bg-brand-action text-white"
                  : isDone
                    ? "bg-brand-deep text-white dark:bg-emerald-600"
                    : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
              }`}
            >
              {isDone ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : s.num}
            </span>
          );

          const labelEl = (
            <span
              className={`text-sm ${
                isCurrent
                  ? "font-bold text-brand-action"
                  : isDone
                    ? "font-semibold text-brand-deep underline-offset-4 group-hover:underline"
                    : "font-medium text-text-secondary"
              }`}
            >
              {s.label}
            </span>
          );

          return (
            <li
              key={s.num}
              aria-current={isCurrent ? "step" : undefined}
              className={`flex items-center ${idx < steps.length - 1 ? "flex-1" : ""}`}
            >
              {isDone && onGoStep ? (
                <button
                  type="button"
                  onClick={() => onGoStep(s.num)}
                  title={isEn ? "Go back to this step" : "Volver a este paso"}
                  className="group flex items-center gap-2 text-left focus:outline-none"
                >
                  {circle}
                  {labelEl}
                </button>
              ) : isDone ? (
                <Link
                  href="/reservar"
                  title={isEn ? "Go back to this step" : "Volver a este paso"}
                  className="group flex items-center gap-2"
                >
                  {circle}
                  {labelEl}
                </Link>
              ) : (
                <div className="flex items-center gap-2">
                  {circle}
                  {labelEl}
                </div>
              )}

              {idx < steps.length - 1 ? (
                <div
                  aria-hidden="true"
                  className={`mx-3 h-0.5 flex-1 rounded-full ${
                    isDone
                      ? "bg-brand-deep dark:bg-emerald-600"
                      : "bg-slate-200 dark:bg-slate-700"
                  }`}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function HoldCountdown({
  expiresAtIso,
  initialSecondsLeft,
}: {
  expiresAtIso: string;
  initialSecondsLeft: number;
}) {
  const [secondsLeft, setSecondsLeft] = useState<number>(initialSecondsLeft);

  useEffect(() => {
    const update = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [expiresAtIso]);

  if (secondsLeft <= 0) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
      >
        <p className="font-bold">Tu bloqueo temporal de 15 minutos venció.</p>
        <p className="mt-1 text-xs">
          La habitación volvió a liberarse. Vuelve a consultar disponibilidad.
        </p>
        <Link
          href="/reservar"
          className="mt-3 inline-flex min-h-[40px] items-center rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white"
        >
          Buscar nuevamente
        </Link>
      </div>
    );
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-between gap-3 rounded-xl border border-brand-light bg-brand-light/15 px-4 py-3 text-sm text-text-primary"
    >
      <span className="flex items-center gap-2 font-medium">
        <Clock className="h-4 w-4 shrink-0 text-brand-action" />
        Bloqueo temporal activo para completar tu pago:
      </span>
      <span className="rounded-lg bg-brand-action px-3 py-1 font-mono text-sm font-bold text-white">
        {mm}:{ss}
      </span>
    </div>
  );
}

const DRAFT_STORAGE_KEY = "bombonera_booking_draft";
const FUNNEL_SESSION_KEY = "bombonera_funnel_session";

function subscribeStorage(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

function getDraftUrlSnapshot(): string | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      checkIn?: string;
      checkOut?: string;
      guests?: string;
    };
    if (parsed.checkIn && parsed.checkOut) {
      const qs = new URLSearchParams({
        checkIn: parsed.checkIn,
        checkOut: parsed.checkOut,
        guests: parsed.guests ?? "2",
        step: "2",
      });
      return `/reservar?${qs.toString()}`;
    }
  } catch {
    // ignore
  }
  return null;
}

function getDraftServerSnapshot(): string | null {
  return null;
}

function emitFunnelStep(
  step: "busqueda" | "habitacion" | "datos" | "pago" | "confirmada"
) {
  if (typeof window === "undefined") return;
  try {
    let sid = window.sessionStorage.getItem(FUNNEL_SESSION_KEY);
    if (!sid) {
      sid = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem(FUNNEL_SESSION_KEY, sid);
    }
    void fetch("/api/funnel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: sid, step }),
      keepalive: true,
    });
  } catch {
    // ignore
  }
}

export function BookingWizard({
  initialStep,
  checkIn,
  checkOut,
  guestsCount,
  preselectedTypeCode,
  roomTypes,
  suggestions,
  holdSummary,
  phoneDisplay = "WhatsApp",
  whatsappNumber = "",
  calendarSlots = [],
  extras = [],
  checkInTime = "",
  checkOutTime = "",
  cancellationPolicy = "Política de cancelación por confirmar con el propietario",
  unpaidCutoffTime = "18:00",
  depositRule = { type: "first_night", value: 0 },
}: {
  initialStep: 1 | 2 | 3;
  checkIn: string;
  checkOut: string;
  guestsCount: number;
  preselectedTypeCode?: string;
  roomTypes: WizardRoomType[];
  suggestions: DateSuggestion[];
  holdSummary: HoldSummary | null;
  phoneDisplay?: string;
  whatsappNumber?: string;
  calendarSlots?: DailyCalendarSlot[];
  extras?: PublicProductItem[];
  checkInTime?: string;
  checkOutTime?: string;
  cancellationPolicy?: string;
  unpaidCutoffTime?: string;
  depositRule?: DepositRule;
}) {
  const router = useRouter();
  const tBooking = useTranslations("booking");
  const isEn = useLocale() === "en";

  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [promoOpen, setPromoOpen] = useState(false);
  const roomsSectionRef = useRef<HTMLElement | null>(null);
  const [formCheckIn, setFormCheckIn] = useState(checkIn);
  const [formCheckOut, setFormCheckOut] = useState(checkOut);
  const [formGuests, setFormGuests] = useState(String(guestsCount));
  const [liveCalendarSlots, setLiveCalendarSlots] =
    useState<DailyCalendarSlot[]>(calendarSlots);

  async function handleGuestsChange(nextGuests: string) {
    setFormGuests(nextGuests);
    try {
      const res = await fetch(
        `/api/availability/calendar?guests=${encodeURIComponent(nextGuests)}`
      );
      if (res.ok) {
        const data = (await res.json()) as { slots?: DailyCalendarSlot[] };
        if (Array.isArray(data.slots)) {
          setLiveCalendarSlots(data.slots);
        }
      }
    } catch {
      // Mantiene el calendario actual si falla la red
    }
  }
  const [selectedExtras, setSelectedExtras] = useState<Record<string, number>>({});
  const savedDraftUrl = useSyncExternalStore(
    subscribeStorage,
    getDraftUrlSnapshot,
    getDraftServerSnapshot
  );

  const availableTypes = roomTypes.filter((rt) => rt.availableCount > 0);
  const initialSelectedType =
    availableTypes.find((rt) => rt.code === preselectedTypeCode) ??
    availableTypes[0] ??
    null;

  const [selectedRoomTypeId, setSelectedRoomTypeId] = useState<string>(
    initialSelectedType?.roomTypeId ?? ""
  );
  const [invoiceType, setInvoiceType] = useState<"boleta" | "factura">(
    "boleta"
  );
  const [paymentMode, setPaymentMode] = useState<"yape_plin" | "recepcion">(
    "yape_plin"
  );
  const [payMethod, setPayMethod] = useState<"yape" | "plin" | "transferencia">(
    "yape"
  );
  const [amountChoice, setAmountChoice] = useState<"deposit" | "total">(
    "deposit"
  );
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);
  const [promoInput, setPromoInput] = useState("");
  const [appliedCode, setAppliedCode] = useState<{
    kind: "promo" | "voucher";
    code: string;
    discount: number;
    message: string;
  } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoChecking, setPromoChecking] = useState(false);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [proofFileName, setProofFileName] = useState<string | null>(null);
  const [proofIsPdf, setProofIsPdf] = useState(false);
  const [proofClientError, setProofClientError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [holdState, holdAction, holdPending] = useActionState(
    createWebHoldAction,
    initialFeedback
  );
  const [payState, payAction, payPending] = useActionState(
    confirmWebPaymentAction,
    initialFeedback
  );

  const selectedRoomType =
    availableTypes.find((rt) => rt.roomTypeId === selectedRoomTypeId) ??
    availableTypes[0] ??
    null;

  const extrasTotalSoles = useMemo(() => {
    return extras.reduce((sum, ex) => {
      const qty = selectedExtras[ex.id] ?? 0;
      return sum + (qty * ex.priceCents) / 100;
    }, 0);
  }, [extras, selectedExtras]);

  const extraItemsPayload = useMemo(() => {
    return Object.entries(selectedExtras)
      .filter(([, qty]) => qty > 0)
      .map(([productId, quantity]) => ({ productId, quantity }));
  }, [selectedExtras]);

  useEffect(() => {
    const stepMap: Record<1 | 2 | 3, "habitacion" | "datos" | "pago"> = {
      1: "habitacion",
      2: "datos",
      3: "pago",
    };
    emitFunnelStep(stepMap[step]);
    if (step === 1 && availableTypes.length > 0) {
      trackGaEvent("view_item", {
        item_name: availableTypes[0].name,
        value: availableTypes[0].total,
        currency: "PEN",
      });
    } else if (step === 2 && selectedRoomType) {
      trackGaEvent("begin_checkout", {
        currency: "PEN",
        value: selectedRoomType.total + extrasTotalSoles,
      });
    } else if (step === 3 && holdSummary) {
      trackGaEvent("purchase", {
        transaction_id: holdSummary.code,
        value: holdSummary.total,
        currency: "PEN",
      });
    }
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (step === 1 || step === 2) {
      try {
        window.localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({
            checkIn: formCheckIn,
            checkOut: formCheckOut,
            guests: formGuests,
          })
        );
      } catch {
        // ignore
      }
    }
  }, [step, formCheckIn, formCheckOut, formGuests]);

  function handleSearchAvailability(e: React.FormEvent) {
    e.preventDefault();
    const qs = new URLSearchParams({
      checkIn: formCheckIn,
      checkOut: formCheckOut,
      guests: formGuests,
    });
    if (preselectedTypeCode) qs.set("type", preselectedTypeCode);
    router.push(`/reservar?${qs.toString()}`, { scroll: false });
    setStep(1);
    setTimeout(() => {
      roomsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  }

  // Paso 3 (si ya existe el hold en BD)
  if (step === 3 && holdSummary) {
    const isActiveHold =
      holdSummary.status === "pendiente_pago" &&
      !holdSummary.paymentReported &&
      holdSummary.holdExpiresAtIso !== null &&
      holdSummary.initialSecondsLeft > 0;

    const depositExplain =
      depositRule.type === "fixed" && depositRule.value > 0
        ? `Regla de adelanto: monto fijo de ${formatMoney(depositRule.value)}`
        : depositRule.type === "percent" && depositRule.value > 0
          ? `Regla de adelanto: ${depositRule.value}% del total`
          : "Regla de adelanto: equivalente a la primera noche";

    const waDigits = whatsappNumber.replace(/\D/g, "") || phoneDisplay.replace(/\D/g, "") || "15550000000";
    const waFinishMsg = `Hola, deseo terminar el pago de mi reserva ${holdSummary.code} (${holdSummary.roomTypeName}, del ${formatDateLima(holdSummary.checkIn)} al ${formatDateLima(holdSummary.checkOut)}).`;
    const waFinishUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(waFinishMsg)}`;
    const payNowAmount =
      paymentMode === "recepcion"
        ? 0
        : amountChoice === "total"
          ? holdSummary.total
          : holdSummary.deposit;
    const payAtHostelAmount = Math.max(0, holdSummary.total - payNowAmount);

    const copyText = async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        setCopiedLabel(label);
        window.setTimeout(() => setCopiedLabel(null), 2000);
      } catch {
        // ignore clipboard denial
      }
    };

    const handleProofFileChange = async (
      e: React.ChangeEvent<HTMLInputElement>
    ) => {
      setProofClientError(null);
      const selected = e.target.files?.[0];
      if (!selected) {
        setProofFileName(null);
        setProofPreviewUrl(null);
        setProofIsPdf(false);
        return;
      }
      try {
        const prepared = await prepareProofFileForUpload(selected);
        if (fileInputRef.current) {
          const dt = new DataTransfer();
          dt.items.add(prepared.file);
          fileInputRef.current.files = dt.files;
        }
        setProofFileName(prepared.file.name);
        setProofPreviewUrl(prepared.previewUrl);
        setProofIsPdf(prepared.isPdf);
      } catch (err) {
        setProofClientError(
          err instanceof Error ? err.message : "Archivo no válido."
        );
        e.target.value = "";
        setProofFileName(null);
        setProofPreviewUrl(null);
        setProofIsPdf(false);
      }
    };

    const summaryCard = (
      <div className="space-y-4 rounded-2xl border border-border-subtle bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <ReferentialPhoto
            src={holdSummary.roomTypePhoto ?? "/fotos/matrimonial-1.jpg"}
            alt={holdSummary.roomTypeName}
            className="h-16 w-20 shrink-0 rounded-xl"
          />
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-brand-action">
              Resumen de tu reserva
            </p>
            <h3 className="text-base font-bold text-brand-deep">
              {holdSummary.roomTypeName}
            </h3>
            <p className="text-xs text-text-secondary">
              Código <strong className="font-mono">{holdSummary.code}</strong> ·
              Hab. {holdSummary.roomNumber}
            </p>
          </div>
        </div>

        <div className="space-y-2 border-t border-border-subtle pt-3 text-xs">
          <div className="flex justify-between">
            <span className="text-text-secondary">
              {checkInTime ? `Check-in (${checkInTime})` : "Check-in"}
            </span>
            <strong className="text-text-primary">
              {formatDateLima(holdSummary.checkIn)}
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">
              {checkOutTime ? `Check-out (${checkOutTime})` : "Check-out"}
            </span>
            <strong className="text-text-primary">
              {formatDateLima(holdSummary.checkOut)}
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Estancia</span>
            <strong className="text-text-primary">
              {holdSummary.nights} noche{holdSummary.nights === 1 ? "" : "s"} ·{" "}
              {holdSummary.adults ?? guestsCount} huésped(es)
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">
              {formatMoney(holdSummary.nightlyRate ?? holdSummary.deposit)} ×{" "}
              {holdSummary.nights} noche{holdSummary.nights === 1 ? "" : "s"}
            </span>
            <span>{formatMoney(holdSummary.total)}</span>
          </div>
          <p className="text-[11px] font-medium text-emerald-800">
            Impuestos incluidos
          </p>
        </div>

        <div className="space-y-1.5 border-t border-border-subtle pt-3">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-bold text-brand-deep">TOTAL</span>
            <span className="text-2xl font-bold text-brand-deep">
              {formatMoney(holdSummary.total)}
            </span>
          </div>
          <p className="text-[11px] text-text-secondary">{depositExplain}</p>
          <div className="flex justify-between rounded-lg bg-surface px-3 py-1.5 text-xs font-bold text-brand-action">
            <span>Pagas ahora:</span>
            <span>{formatMoney(payNowAmount)}</span>
          </div>
          <div className="flex justify-between rounded-lg bg-surface px-3 py-1.5 text-xs font-semibold text-text-primary">
            <span>Pagas en el hostal:</span>
            <span>{formatMoney(payAtHostelAmount)}</span>
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface p-3 text-[11px] text-text-secondary">
          <strong className="block text-brand-deep">
            Política de cancelación
          </strong>
          {cancellationPolicy}
        </div>
      </div>
    );

    const canSubmitOnlineProof = Boolean(proofFileName);

    return (
      <div>
        <StepIndicator currentStep={3} />

        {isActiveHold && holdSummary.holdExpiresAtIso ? (
          <div className="mb-5">
            <HoldCountdown
              expiresAtIso={holdSummary.holdExpiresAtIso}
              initialSecondsLeft={holdSummary.initialSecondsLeft}
            />
          </div>
        ) : null}

        {/* Móvil: resumen plegable arriba */}
        <details className="mb-5 rounded-2xl border border-border-subtle bg-white p-4 lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-bold text-brand-deep">
            <span>
              Resumen de tu reserva ·{" "}
              <span className="text-brand-action">
                {formatMoney(holdSummary.total)}
              </span>
            </span>
            <span aria-hidden="true" className="text-xs text-text-secondary">
              ▾
            </span>
          </summary>
          <div className="mt-4">{summaryCard}</div>
        </details>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Columna izquierda: opciones de pago */}
          <div className="space-y-5 lg:col-span-7">
            <section className="rounded-2xl border border-border-subtle bg-white p-5 shadow-xs sm:p-6">
              <h2 className="text-xl font-bold text-brand-deep">
                ¿Cómo quieres pagar?
              </h2>

              <div className="mt-4 grid gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMode("yape_plin")}
                  className={`flex items-start justify-between gap-3 rounded-xl border-2 p-4 text-left transition ${
                    paymentMode === "yape_plin"
                      ? "border-brand-action bg-surface"
                      : "border-border-subtle bg-white hover:bg-surface/60"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-brand-deep">
                        Asegura tu habitación ahora
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                        Habitación garantizada
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-text-secondary">
                      Yape, Plin o transferencia bancaria al titular del hostal.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMode("recepcion")}
                  className={`flex items-start justify-between gap-3 rounded-xl border-2 p-4 text-left transition ${
                    paymentMode === "recepcion"
                      ? "border-brand-action bg-surface"
                      : "border-border-subtle bg-white hover:bg-surface/60"
                  }`}
                >
                  <div>
                    <span className="text-base font-bold text-brand-deep">
                      Paga al llegar
                    </span>
                    <p className="mt-1 text-xs text-text-secondary">
                      Efectivo, Yape, Plin o tarjeta Visa / Mastercard en
                      recepción (POS).
                    </p>
                  </div>
                </button>
              </div>

              {payState.error ? (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <span>{payState.error}</span>
                </div>
              ) : null}

              <form
                action={payAction}
                onSubmit={() => {
                  trackGaEvent("add_payment_info", {
                    currency: "PEN",
                    value: payNowAmount,
                    payment_type:
                      paymentMode === "recepcion" ? "recepcion" : payMethod,
                  });
                }}
                className="mt-5 space-y-5"
              >
                <input type="hidden" name="code" value={holdSummary.code} />
                <input type="hidden" name="mode" value={paymentMode} />
                <input type="hidden" name="payMethod" value={payMethod} />
                <input
                  type="hidden"
                  name="declaredAmount"
                  value={payNowAmount.toFixed(2)}
                />

                {paymentMode === "yape_plin" ? (
                  <div className="space-y-5">
                    {/* Monto a pagar ahora */}
                    <div>
                      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Elige el monto a pagar ahora
                      </p>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => setAmountChoice("deposit")}
                          className={`min-h-[46px] rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                            amountChoice === "deposit"
                              ? "border-brand-action bg-brand-action text-white"
                              : "border-border-subtle bg-white text-brand-deep"
                          }`}
                        >
                          Adelanto (1 noche) {formatMoney(holdSummary.deposit)}
                        </button>
                        <button
                          type="button"
                          onClick={() => setAmountChoice("total")}
                          className={`min-h-[46px] rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                            amountChoice === "total"
                              ? "border-brand-action bg-brand-action text-white"
                              : "border-border-subtle bg-white text-brand-deep"
                          }`}
                        >
                          Total {formatMoney(holdSummary.total)}
                        </button>
                      </div>
                    </div>

                    {/* Método */}
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: "yape", label: "Yape" },
                          { id: "plin", label: "Plin" },
                          { id: "transferencia", label: "Transferencia" },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPayMethod(m.id)}
                          className={`min-h-[42px] rounded-lg border px-2 text-xs font-bold ${
                            payMethod === m.id
                              ? "border-brand-action bg-surface text-brand-action"
                              : "border-border-subtle bg-white text-text-primary"
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {/* 3 pasos numerados */}
                    <ol className="space-y-4">
                      <li className="rounded-xl border border-border-subtle bg-surface p-4">
                        <p className="text-xs font-bold text-brand-deep">
                          1){" "}
                          {payMethod === "yape"
                            ? "Yapea"
                            : payMethod === "plin"
                              ? "Plinea"
                              : "Transfiere"}{" "}
                          {formatMoney(payNowAmount)}
                        </p>
                        {payMethod === "transferencia" ? (
                          <div className="mt-2 space-y-2 text-xs text-text-primary">
                            <p>
                              Transferencia bancaria directa a nombre de{" "}
                              <strong>Hostal La Bombonera</strong>. Solicita los
                              datos de cuenta por WhatsApp o en recepción.
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(holdSummary.code, "código")
                                }
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-brand-action bg-white px-3 text-xs font-semibold text-brand-action"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                {copiedLabel === "cuenta"
                                  ? "¡Copiado!"
                                  : "Copiar cuenta"}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText("000-000-000000000000-00", "cci")
                                }
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-brand-action bg-white px-3 text-xs font-semibold text-brand-action"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                {copiedLabel === "cci"
                                  ? "¡Copiado!"
                                  : "Copiar CCI"}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(payNowAmount.toFixed(2), "monto")
                                }
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-brand-action bg-white px-3 text-xs font-semibold text-brand-action"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                {copiedLabel === "monto"
                                  ? "¡Copiado!"
                                  : "Copiar monto"}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-center">
                            <div className="flex-1 space-y-2 text-xs text-text-primary">
                              <p>
                                Yapea o plinea{" "}
                                <strong>{formatMoney(payNowAmount)}</strong> a:{" "}
                                <strong>999 999 999</strong> — Titular:{" "}
                                <strong>Hostal La Bombonera</strong> (número de
                                ejemplo — pago simulado)
                              </p>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyText("999999999", "numero")
                                  }
                                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-brand-action bg-white px-3 text-xs font-semibold text-brand-action"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                  {copiedLabel === "numero"
                                    ? "¡Número copiado!"
                                    : "Copiar número"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyText(payNowAmount.toFixed(2), "monto")
                                  }
                                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-brand-action bg-white px-3 text-xs font-semibold text-brand-action"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                  {copiedLabel === "monto"
                                    ? "¡Monto copiado!"
                                    : "Copiar monto"}
                                </button>
                              </div>
                            </div>
                            <div className="qr-always-white hidden h-28 w-28 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-brand-action bg-white p-2 text-center lg:flex">
                              <QrCode className="h-16 w-16 text-[#1E6FA8]" />
                              <span className="text-[9px] font-bold text-[#1E6FA8]">
                                QR YAPE / PLIN
                              </span>
                            </div>
                          </div>
                        )}
                      </li>

                      <li className="rounded-xl border border-border-subtle bg-surface p-4 text-xs text-text-primary">
                        <p className="font-bold text-brand-deep">
                          2) En el mensaje del Yape escribe tu código{" "}
                          <span className="font-mono">{holdSummary.code}</span>
                        </p>
                      </li>

                      <li className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4">
                        <p className="text-xs font-bold text-brand-deep">
                          3) Envíanos tu comprobante (captura obligatoria)
                        </p>

                        <div>
                          <span className="mb-1.5 block text-xs font-semibold text-text-secondary">
                            Captura del pago *
                          </span>
                          <input
                            ref={fileInputRef}
                            id="proofFile"
                            name="proofFile"
                            type="file"
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            required
                            onChange={handleProofFileChange}
                            className="sr-only"
                          />
                          {!proofFileName ? (
                            <label
                              htmlFor="proofFile"
                              className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border-subtle bg-white px-4 py-5 text-center transition hover:border-brand-action hover:bg-surface/60"
                            >
                              <Upload
                                className="h-6 w-6 text-brand-action"
                                aria-hidden="true"
                              />
                              <span className="text-sm font-semibold text-brand-deep">
                                Subir captura del pago
                              </span>
                              <span className="text-xs text-text-secondary">
                                JPG, PNG, WEBP o PDF · máx. 5 MB
                              </span>
                            </label>
                          ) : (
                            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border-subtle bg-white p-3">
                              {proofPreviewUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={proofPreviewUrl}
                                  alt="Vista previa del comprobante"
                                  className="h-16 w-16 rounded-lg object-cover"
                                />
                              ) : proofIsPdf ? (
                                <FileText className="h-8 w-8 text-brand-action" />
                              ) : null}
                              <div className="min-w-0 flex-1 text-xs">
                                <p className="truncate font-semibold text-brand-deep">
                                  {proofFileName}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => fileInputRef.current?.click()}
                                  className="mt-1 inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-border-subtle px-2.5 py-1 font-semibold text-brand-action hover:bg-surface"
                                >
                                  <Upload className="h-3 w-3" />
                                  Cambiar
                                </button>
                              </div>
                            </div>
                          )}
                          {proofClientError ? (
                            <p className="mt-1.5 text-xs font-semibold text-red-700">
                              {proofClientError}
                            </p>
                          ) : null}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="payerName"
                              className="mb-1 block text-xs font-semibold text-text-secondary"
                            >
                              Nombre que aparece en tu Yape/Plin *
                            </label>
                            <input
                              id="payerName"
                              name="payerName"
                              type="text"
                              required
                              placeholder="Ej. Valeria Mendoza"
                              className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="paymentTime"
                              className="mb-1 block text-xs font-semibold text-text-secondary"
                            >
                              Hora del pago *
                            </label>
                            <input
                              id="paymentTime"
                              name="paymentTime"
                              type="time"
                              required
                              defaultValue="14:00"
                              className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="operationRef"
                            className="mb-1 block text-xs font-semibold text-text-secondary"
                          >
                            N.° de operación (opcional)
                          </label>
                          <input
                            id="operationRef"
                            name="operationRef"
                            type="text"
                            placeholder="Ej. 849201"
                            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
                          />
                        </div>
                      </li>
                    </ol>

                    <button
                      type="submit"
                      disabled={payPending || !canSubmitOnlineProof}
                      className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-brand-action px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-action-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {payPending
                        ? "Enviando comprobante..."
                        : !canSubmitOnlineProof
                          ? "Adjunta la captura de tu pago"
                          : "Enviar comprobante"}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-border-subtle bg-surface p-4 text-xs text-text-primary">
                      <p className="font-bold text-brand-deep">
                        Reserva sin pago anticipado
                      </p>
                      <p className="mt-1">
                        Tu reserva queda registrada sin pago; la mantenemos
                        hasta las <strong>{unpaidCutoffTime}</strong> del día
                        de llegada. En recepción podrás pagar con efectivo,
                        Yape, Plin o tarjeta Visa / Mastercard (POS).
                      </p>
                      <div className="mt-3 max-w-xs">
                        <label
                          htmlFor="pay-arrivalTime"
                          className="mb-1 block font-semibold text-text-secondary"
                        >
                          Hora estimada de llegada *
                        </label>
                        <input
                          id="pay-arrivalTime"
                          name="arrivalTime"
                          type="text"
                          required
                          defaultValue={holdSummary.arrivalTime ?? "14:00"}
                          placeholder="Ej. 15:30"
                          className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={payPending}
                      className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-brand-action px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-action-hover disabled:opacity-60"
                    >
                      {payPending
                        ? "Confirmando..."
                        : "Confirmar reserva sin pago ahora"}
                    </button>
                  </div>
                )}
              </form>

              <div className="mt-4 flex flex-col gap-2 rounded-xl border border-border-subtle bg-surface p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-text-secondary">
                  ¿Prefieres coordinar o completar tu pago más tarde?
                </p>
                <a
                  href={waFinishUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackGaEvent("click_whatsapp", {
                      reservation_code: holdSummary.code,
                      item_name: holdSummary.roomTypeName,
                    })
                  }
                  className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg border-2 border-emerald-700 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-100 dark:hover:bg-emerald-900/70"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Terminar por WhatsApp
                </a>
              </div>

              <div className="mt-5 space-y-3 border-t border-border-subtle pt-4 text-xs text-text-secondary">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-brand-action" />
                    Pago directo al hostal, sin intermediarios
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="h-4 w-4 text-brand-action" />
                    No pedimos datos de tarjeta en la web
                  </span>
                </div>
                <div className="rounded-xl bg-surface p-3 text-[11px] leading-relaxed">
                  <strong className="text-brand-deep">Quién vende:</strong>{" "}
                  {[
                    "Hostal La Bombonera",
                    "Calle Arequipa 712, Chepén",
                    phoneDisplay ? `Tel. ${phoneDisplay}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}{" "}
                  ·{" "}
                  <Link
                    href="/legal/cancelacion-y-reembolsos"
                    target="_blank"
                    className="font-semibold text-brand-action underline"
                  >
                    Cancelación y reembolsos
                  </Link>
                </div>
              </div>
            </section>
          </div>

          {/* Columna derecha fija en escritorio */}
          <aside className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-24">{summaryCard}</div>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div>
        <StepIndicator
          currentStep={step}
          onGoStep={(target) => {
            if (target === 1) setStep(1);
          }}
        />

      {/* Borrador guardado (C.10) */}
      {step === 1 && savedDraftUrl ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-light bg-surface px-4 py-3 text-xs text-brand-deep">
          <span>
            {isEn
              ? "You have a recent booking search saved in this browser."
              : "Tienes una búsqueda reciente guardada en este navegador."}
          </span>
          <Link
            href={savedDraftUrl}
            className="font-bold text-brand-action underline hover:text-brand-action-hover"
          >
            {tBooking("continueDraft")}
          </Link>
        </div>
      ) : null}

      {/* Paso 1: Habitación (buscador + calendario 1 fila + tarjetas) */}
      {step === 1 ? (
        <>
          <form
            onSubmit={handleSearchAvailability}
            className="mb-4 grid gap-3 rounded-2xl border border-border-subtle bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <label
                htmlFor="res-checkIn"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-text-secondary"
              >
                <CalendarDays className="h-3.5 w-3.5 text-brand-action" />
                {tBooking("checkIn")}
              </label>
              <input
                id="res-checkIn"
                type="date"
                required
                value={formCheckIn}
                onChange={(e) => setFormCheckIn(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
              />
            </div>

            <div>
              <label
                htmlFor="res-checkOut"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-text-secondary"
              >
                <CalendarDays className="h-3.5 w-3.5 text-brand-action" />
                {tBooking("checkOut")}
              </label>
              <input
                id="res-checkOut"
                type="date"
                required
                value={formCheckOut}
                onChange={(e) => setFormCheckOut(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
              />
            </div>

            <div>
              <label
                htmlFor="res-guests"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-text-secondary"
              >
                <Users className="h-3.5 w-3.5 text-brand-action" />
                {tBooking("guests")}
              </label>
              <select
                id="res-guests"
                value={formGuests}
                onChange={(e) => handleGuestsChange(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
              >
                <option value="1">{isEn ? "1 guest" : "1 persona"}</option>
                <option value="2">{isEn ? "2 guests" : "2 personas"}</option>
                <option value="3">{isEn ? "3 guests" : "3 personas"}</option>
                <option value="4">{isEn ? "4 guests" : "4 personas"}</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
              >
                <Search className="h-4 w-4" />
                {tBooking("search")}
              </button>
            </div>
          </form>

          {/* Calendario de 14 días en UNA sola fila con desplazamiento horizontal */}
          {liveCalendarSlots.length > 0 ? (
            <section
              data-testid="calendario-14-dias"
              aria-label={
                isEn
                  ? "14-day availability calendar"
                  : "Calendario de disponibilidad de 14 días"
              }
              className="mb-5 rounded-2xl border border-border-subtle bg-white px-3 py-2 shadow-xs"
            >
              <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1.5">
                {liveCalendarSlots.map((slot) => {
                  const count = slot.availableCount;
                  const disabled = count === 0;
                  const isFew = count >= 1 && count <= 3;
                  const selected = formCheckIn === slot.date;
                  const stateStyle = disabled
                    ? "cursor-not-allowed border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200"
                    : selected
                      ? "border-brand-action bg-brand-action text-white ring-2 ring-brand-light"
                      : isFew
                        ? "border-amber-300 bg-amber-50 text-amber-950 hover:border-amber-500 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-100"
                        : "border-emerald-300 bg-emerald-50 text-emerald-950 hover:border-emerald-600 dark:border-emerald-700/70 dark:bg-emerald-950/50 dark:text-emerald-100";

                  return (
                    <button
                      key={slot.date}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setFormCheckIn(slot.date);
                        setFormCheckOut(addDaysISO(slot.date, 1));
                      }}
                      className={`flex min-w-[74px] shrink-0 snap-start flex-col items-center rounded-xl border px-2 py-1.5 text-center text-[11px] leading-tight transition ${stateStyle}`}
                    >
                      <span className="font-bold">
                        {formatDateLima(slot.date).slice(0, 5)}
                      </span>
                      {!disabled ? (
                        <span className="mt-0.5 font-semibold">
                          {formatMoney(slot.minNightlyRate).replace(",00", "")}
                        </span>
                      ) : null}
                      <span className="mt-0.5 text-[10px] font-semibold">
                        {disabled
                          ? isEn
                            ? "Full"
                            : "Lleno"
                          : isFew
                            ? isEn
                              ? `${count} left`
                              : `Quedan ${count}`
                            : isEn
                              ? `${count} free`
                              : `${count} libres`}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-[10px] text-text-secondary">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-600" />
                  {isEn ? "Available (4+)" : "Disponible"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  {isEn ? "Few left (1–3)" : "Pocas"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-slate-500" />
                  {isEn ? "Full" : "Lleno"}
                </span>
              </div>
            </section>
          ) : null}

          <section
            ref={roomsSectionRef}
            id="habitaciones-disponibles"
            className="scroll-mt-20 space-y-4"
          >
          <h2 className="text-xl font-bold text-brand-deep">
            Habitaciones disponibles ({formatDateLima(checkIn)} al{" "}
            {formatDateLima(checkOut)})
          </h2>

          {availableTypes.length === 0 ? (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-950">
              <p className="font-bold">
                No tenemos habitaciones disponibles para esas fechas y capacidad.
              </p>
              {suggestions.length > 0 ? (
                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-action">
                    Fechas alternativas cercanas con disponibilidad:
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {suggestions.map((s) => (
                      <Link
                        key={`${s.checkIn}-${s.checkOut}`}
                        href={`/reservar?checkIn=${s.checkIn}&checkOut=${s.checkOut}&guests=${guestsCount}&step=2`}
                        className="inline-flex min-h-[42px] items-center rounded-lg border border-brand-action bg-white px-3.5 py-2 text-xs font-semibold text-brand-action hover:bg-brand-action hover:text-white"
                      >
                        {formatDateLima(s.checkIn)} al{" "}
                        {formatDateLima(s.checkOut)}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-xs">
                  Prueba ampliando tu búsqueda o escríbenos por WhatsApp al{" "}
                  {phoneDisplay}.
                </p>
              )}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {availableTypes.map((rt) => (
                <article
                  key={rt.roomTypeId}
                  className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-xs"
                >
                  <ReferentialPhoto
                    src={rt.photo}
                    alt={`${rt.name} disponible en Hostal La Bombonera`}
                    className="h-48 w-full"
                  />
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-bold text-brand-deep">
                          {rt.name}
                        </h3>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
                          {rt.availableCount} disponible(s)
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-text-secondary">
                        Hasta {rt.capacity} personas ·{" "}
                        {formatMoney(rt.basePrice)} / noche
                      </p>

                      <div className="mt-4 rounded-xl bg-surface p-3 text-sm">
                        <div className="flex justify-between">
                          <span>
                            {rt.nights} noche{rt.nights === 1 ? "" : "s"} ×{" "}
                            {formatMoney(rt.basePrice)}
                          </span>
                          <strong className="text-brand-action">
                            {formatMoney(rt.total)}
                          </strong>
                        </div>
                        <p className="mt-1 text-xs text-text-secondary">
                          Adelanto de reserva (1 noche):{" "}
                          {formatMoney(rt.basePrice)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        trackGaEvent("select_item", {
                          currency: "PEN",
                          value: rt.total,
                          items: [
                            {
                              item_id: rt.code,
                              item_name: rt.name,
                              price: rt.basePrice,
                            },
                          ],
                        });
                        setSelectedRoomTypeId(rt.roomTypeId);
                        setStep(2);
                      }}
                      className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-brand-action px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-action-hover"
                    >
                      <Check className="h-4 w-4" />
                      Elegir {rt.name}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* ¿Tienes un código promocional o vale de regalo? (plegado) */}
          {availableTypes.length > 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-surface p-4">
              <button
                type="button"
                aria-expanded={promoOpen || appliedCode !== null}
                onClick={() => setPromoOpen((v) => !v)}
                className="text-sm font-semibold text-brand-action underline underline-offset-4 hover:text-brand-action-hover"
              >
                {isEn
                  ? "Have a promo code?"
                  : "¿Tienes un código promocional?"}
              </button>
              {promoOpen || appliedCode !== null ? (
                <div className="mt-3">
                  <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder={isEn ? "e.g. CHEPEN10 or VALE-..." : "Ej. CHEPEN10 o VALE-..."}
                  className="min-h-[42px] flex-1 rounded-lg border border-border-subtle bg-white px-3 font-mono text-sm uppercase outline-none focus:border-brand-action"
                />
                <button
                  type="button"
                  disabled={promoChecking || !selectedRoomType}
                  onClick={async () => {
                    if (!selectedRoomType) return;
                    setPromoError(null);
                    setPromoChecking(true);
                    try {
                      const res = await previewPromoOrVoucherAction({
                        code: promoInput,
                        baseAmount: selectedRoomType.total,
                      });
                      if (!res.ok) {
                        setAppliedCode(null);
                        setPromoError(res.message);
                      } else {
                        setAppliedCode({
                          kind: res.kind,
                          code: res.code,
                          discount: res.discount,
                          message: res.message,
                        });
                      }
                    } finally {
                      setPromoChecking(false);
                    }
                  }}
                  className="min-h-[42px] rounded-lg border border-brand-action bg-white px-4 text-xs font-semibold text-brand-action hover:bg-brand-action hover:text-white disabled:opacity-50"
                >
                  {promoChecking
                    ? "..."
                    : isEn
                      ? "Apply"
                      : "Aplicar"}
                </button>
              </div>
              {appliedCode ? (
                <p className="mt-2 text-xs font-semibold text-emerald-800">
                  {appliedCode.message}
                </p>
              ) : null}
              {promoError ? (
                <p className="mt-2 text-xs font-semibold text-red-700">
                  {promoError}
                </p>
              ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Extras opcionales al reservar (C.5) */}
          {availableTypes.length > 0 && extras.length > 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-surface p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-brand-deep">
                <ShoppingBag className="h-4 w-4 text-brand-action" />
                Extras opcionales para tu habitación
              </h3>
              <p className="mt-1 text-xs text-text-secondary">
                Se agregan a la cuenta de tu reserva al confirmar.
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {extras.map((ex) => {
                  const checked = (selectedExtras[ex.id] ?? 0) > 0;
                  return (
                    <label
                      key={ex.id}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-xs"
                    >
                      <span className="flex items-center gap-2 font-medium text-text-primary">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSelectedExtras((prev) => ({
                              ...prev,
                              [ex.id]: e.target.checked ? 1 : 0,
                            }))
                          }
                          className="h-4 w-4 accent-brand-action"
                        />
                        {ex.name}
                      </span>
                      <span className="font-bold text-brand-action">
                        +{formatMoney(ex.priceCents / 100)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ) : null}
        </section>
        </>
      ) : null}

      {/* Paso 2: Tus datos */}
      {step === 2 && selectedRoomType ? (
        <section className="space-y-5 rounded-2xl border border-border-subtle bg-white p-5 shadow-xs sm:p-6">
          {/* Barra-resumen compacta */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-xs">
            <p className="font-medium text-brand-deep">
              <strong>{selectedRoomType.name}</strong> ·{" "}
              {formatDateLima(checkIn).slice(0, 5)} →{" "}
              {formatDateLima(checkOut).slice(0, 5)} ({selectedRoomType.nights}{" "}
              noche{selectedRoomType.nights === 1 ? "" : "s"}) · {guestsCount}{" "}
              persona{guestsCount === 1 ? "" : "s"} ·{" "}
              <strong className="text-brand-action">
                {formatMoney(
                  Math.max(
                    0,
                    selectedRoomType.total -
                      (appliedCode?.discount ?? 0) +
                      extrasTotalSoles
                  )
                )}
              </strong>
            </p>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="min-h-[34px] shrink-0 rounded-lg border border-border-subtle bg-white px-3 text-xs font-semibold text-brand-action hover:bg-brand-action hover:text-white"
            >
              Cambiar
            </button>
          </div>

          <h2 className="text-xl font-bold text-brand-deep">Tus datos</h2>

          {holdState.error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{holdState.error}</span>
            </div>
          ) : null}

          <form action={holdAction} className="space-y-5">
            <input
              type="hidden"
              name="roomTypeId"
              value={selectedRoomType.roomTypeId}
            />
            <input type="hidden" name="checkIn" value={checkIn} />
            <input type="hidden" name="checkOut" value={checkOut} />
            <input type="hidden" name="adults" value={guestsCount} />
            <input type="hidden" name="children" value="0" />
            <input
              type="hidden"
              name="extraItems"
              value={JSON.stringify(extraItemsPayload)}
            />
            {appliedCode?.kind === "promo" ? (
              <input type="hidden" name="promoCode" value={appliedCode.code} />
            ) : null}
            {appliedCode?.kind === "voucher" ? (
              <input
                type="hidden"
                name="giftVoucherCode"
                value={appliedCode.code}
              />
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="firstName"
                  className="mb-1 block text-xs font-semibold text-text-secondary"
                >
                  Nombre *
                </label>
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  required
                  placeholder="Tu nombre"
                  className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
                />
              </div>

              <div>
                <label
                  htmlFor="lastName"
                  className="mb-1 block text-xs font-semibold text-text-secondary"
                >
                  Apellido *
                </label>
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  required
                  placeholder="Tu apellido"
                  className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="mb-1 block text-xs font-semibold text-text-secondary"
                >
                  Celular (WhatsApp) *
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  placeholder="906849277"
                  className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
                />
              </div>

              <div>
                <label
                  htmlFor="arrivalTime"
                  className="mb-1 block text-xs font-semibold text-text-secondary"
                >
                  Hora estimada de llegada
                </label>
                <input
                  id="arrivalTime"
                  name="arrivalTime"
                  type="text"
                  defaultValue="14:00"
                  placeholder="Ej. 14:00"
                  className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="mb-1 block text-xs font-semibold text-text-secondary"
                >
                  Correo electrónico (opcional)
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="nombre@correo.com"
                  className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
                />
              </div>

              <div>
                <label
                  htmlFor="invoiceType"
                  className="mb-1 block text-xs font-semibold text-text-secondary"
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
                  className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm outline-none focus:border-brand-action"
                >
                  <option value="boleta">Boleta electrónica</option>
                  <option value="factura">Factura electrónica</option>
                </select>
              </div>

              {invoiceType === "boleta" ? (
                <div className="sm:col-span-2">
                  <label
                    htmlFor="invoiceDni"
                    className="mb-1 block text-xs font-semibold text-text-secondary"
                  >
                    DNI para boleta (8 dígitos, opcional)
                  </label>
                  <input
                    id="invoiceDni"
                    name="invoiceDni"
                    type="text"
                    maxLength={8}
                    pattern="\d{8}"
                    placeholder="Ej. 71234567"
                    className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="ruc"
                      className="mb-1 block text-xs font-semibold text-text-secondary"
                    >
                      RUC (11 dígitos) *
                    </label>
                    <input
                      id="ruc"
                      name="ruc"
                      type="text"
                      required
                      inputMode="numeric"
                      minLength={11}
                      maxLength={11}
                      pattern="\d{11}"
                      title="Ingresa 11 dígitos numéricos"
                      placeholder="20601234567"
                      className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="invoiceBusinessName"
                      className="mb-1 block text-xs font-semibold text-text-secondary"
                    >
                      Razón social *
                    </label>
                    <input
                      id="invoiceBusinessName"
                      name="invoiceBusinessName"
                      type="text"
                      required
                      placeholder="Empresa S.A.C."
                      className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="invoiceAddress"
                      className="mb-1 block text-xs font-semibold text-text-secondary"
                    >
                      Dirección fiscal *
                    </label>
                    <input
                      id="invoiceAddress"
                      name="invoiceAddress"
                      type="text"
                      required
                      placeholder="Av. Principal 123, Chepén"
                      className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm outline-none focus:border-brand-action"
                    />
                  </div>
                </>
              )}

              <p className="text-xs text-text-secondary sm:col-span-2">
                Tu comprobante (simulado) se podrá descargar en{" "}
                <strong>Mi reserva</strong> cuando se registre el pago.
              </p>
            </div>

            {/* Consentimientos obligatorios separados sin premarcar (Ley N.° 29733) */}
            <div className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4 text-xs text-text-primary">
              <label className="flex min-h-[40px] cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  name="acceptPrivacy"
                  required
                  defaultChecked={false}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-brand-action"
                />
                <span>
                  Acepto la{" "}
                  <Link
                    href="/legal/privacidad"
                    target="_blank"
                    className="font-semibold text-brand-action underline"
                  >
                    Política de Privacidad
                  </Link>{" "}
                  y los{" "}
                  <Link
                    href="/legal/terminos"
                    target="_blank"
                    className="font-semibold text-brand-action underline"
                  >
                    Términos de Reserva
                  </Link>{" "}
                  para gestionar mi alojamiento (obligatorio).
                </span>
              </label>

              <label className="flex min-h-[40px] cursor-pointer items-start gap-2.5 border-t border-border-subtle pt-3">
                <input
                  type="checkbox"
                  name="acceptPromotions"
                  defaultChecked={false}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-brand-action"
                />
                <span>
                  Deseo recibir promociones y descuentos por WhatsApp (máximo 2
                  al mes, opcional; puedo responder «BAJA» en cualquier momento).
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={holdPending}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-brand-action px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-action-hover disabled:opacity-60"
            >
              {holdPending
                ? "Bloqueando habitación por 15 min..."
                : "Continuar al pago"}
            </button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
