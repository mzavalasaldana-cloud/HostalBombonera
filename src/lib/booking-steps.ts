export type BookingStep = 1 | 2 | 3;

/**
 * Resuelve el paso actual del flujo de 3 pasos (1: Habitación, 2: Tus datos, 3: Pago).
 * Mantiene compatibilidad con enlaces antiguos `?step=4`.
 */
export function resolveBookingStep(
  rawStep: number | string | undefined | null,
  hasHold = false
): BookingStep {
  if (hasHold) return 3;
  const num =
    typeof rawStep === "number"
      ? rawStep
      : typeof rawStep === "string"
        ? Number.parseInt(rawStep, 10)
        : 1;
  if (num === 3 || num === 4) return 3;
  if (num === 2) return 2;
  return 1;
}
