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
  "/panel/reputacion",
  "/panel/mensajes-del-dia",
  "/panel/vales",
] as const;

export const MARKETING_ALLOWED_ROUTES = [
  "/panel",
  "/panel/blog",
  "/panel/landings",
  "/panel/promociones",
  "/panel/codigos",
  "/panel/utm",
  "/panel/productos",
  "/panel/resenas",
  "/panel/reputacion",
  "/panel/paquetes",
  "/panel/vales",
  "/panel/abandonadas",
] as const;

function matchesRouteList(
  pathname: string,
  routes: readonly string[]
): boolean {
  return routes.some((prefix) =>
    prefix === "/panel"
      ? pathname === "/panel"
      : pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Verifica si un rol puede acceder a una ruta del panel (SPEC §4 + Marketing).
 */
export function canAccessPanelRoute(role: UserRole, pathname: string): boolean {
  if (role === "propietario") return true;
  if (role === "marketing") {
    return matchesRouteList(pathname, MARKETING_ALLOWED_ROUTES);
  }
  if (role === "recepcion") {
    const isOwnerOnly = OWNER_ONLY_ROUTES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
    if (isOwnerOnly) return false;
    return matchesRouteList(pathname, RECEPTION_ALLOWED_ROUTES);
  }
  return false;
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
