import type { UserRole } from "@/db/schema";
import type { SessionPayload } from "@/lib/auth-token";

export class PermissionError extends Error {
  readonly code: "UNAUTHENTICATED" | "FORBIDDEN";

  constructor(code: "UNAUTHENTICATED" | "FORBIDDEN", message: string) {
    super(message);
    this.name = "PermissionError";
    this.code = code;
  }
}

export const OWNER_ONLY_ROUTES = [
  "/panel/kpi",
  "/panel/ajustes",
  "/panel/blog",
  "/panel/promociones",
  "/panel/huespedes/duplicados",
] as const;

export const RECEPTION_ALLOWED_ROUTES = [
  "/panel",
  "/panel/calendario",
  "/panel/reservas",
  "/panel/habitaciones",
  "/panel/huespedes",
  "/panel/caja",
  "/panel/pagos-por-verificar",
  "/panel/productos",
  "/panel/pedidos",
  "/panel/reclamaciones",
  "/panel/whatsapp",
  "/panel/resenas",
] as const;

/**
 * Verifica si un rol puede acceder a una ruta del panel (SPEC §4).
 */
export function canAccessPanelRoute(role: UserRole, pathname: string): boolean {
  const isOwnerOnly = OWNER_ONLY_ROUTES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (isOwnerOnly) {
    return role === "propietario";
  }
  return role === "propietario" || role === "recepcion";
}

/**
 * Regla 10 (SPEC §6): Recepción no puede borrar pagos ni reservas.
 */
export function canDeleteFinancialOrReservationRecord(role: UserRole): boolean {
  return role === "propietario";
}

/**
 * Verifica sesión y rol en el servidor para Server Actions y endpoints (SPEC §11).
 */
export function assertAuthorizedSession(
  session: SessionPayload | null,
  allowedRoles: readonly UserRole[] = ["propietario", "recepcion"]
): SessionPayload {
  if (!session) {
    throw new PermissionError(
      "UNAUTHENTICATED",
      "Tu sesión ha expirado. Inicia sesión nuevamente."
    );
  }
  if (!allowedRoles.includes(session.role)) {
    throw new PermissionError(
      "FORBIDDEN",
      "No tienes permisos para realizar esta acción."
    );
  }
  return session;
}
