/**
 * Utilidades de formato monetario para soles peruanos (S/).
 * Formato obligatorio según SPEC §1: "S/ 1 234,50"
 */

export function toNumber(value: number | string | null | undefined): number {
  if (value === null || value === undefined || value === "") {
    return 0;
  }
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : 0;
}

export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Formatea un monto en soles peruanos con separador de miles por espacio
 * y separador decimal por coma: `S/ 1 234,50`.
 */
export function formatMoney(value: number | string | null | undefined): string {
  const num = roundMoney(toNumber(value));
  const isNegative = num < 0;
  const abs = Math.abs(num);

  const fixed = abs.toFixed(2);
  const [intPart, decPart] = fixed.split(".");
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");

  return `${isNegative ? "-" : ""}S/ ${groupedInt},${decPart}`;
}

/**
 * Formatea un porcentaje con coma decimal y espacio antes de % (ej. `14,8 %`).
 */
export function formatPercentPe(
  value: number | string | null | undefined,
  decimals: number = 1
): string {
  const num = toNumber(value);
  const fixed = num.toFixed(decimals).replace(".", ",");
  return `${fixed} %`;
}
