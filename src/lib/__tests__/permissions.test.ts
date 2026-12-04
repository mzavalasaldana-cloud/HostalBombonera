import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth-token";
import {
  assertAuthorizedSession,
  canAccessPanelRoute,
  canDeleteFinancialOrReservationRecord,
  PermissionError,
} from "@/lib/permissions";
import { proxy } from "@/proxy";

describe("permisos por rol (SPEC §4, §6.10 y §11)", () => {
  it("recepcion no puede acceder a KPI ni Ajustes; propietario accede a todo", () => {
    expect(canAccessPanelRoute("recepcion", "/panel")).toBe(true);
    expect(canAccessPanelRoute("recepcion", "/panel/calendario")).toBe(true);
    expect(canAccessPanelRoute("recepcion", "/panel/reservas")).toBe(true);
    expect(canAccessPanelRoute("recepcion", "/panel/habitaciones")).toBe(true);
    expect(canAccessPanelRoute("recepcion", "/panel/huespedes")).toBe(true);
    expect(canAccessPanelRoute("recepcion", "/panel/caja")).toBe(true);
    expect(canAccessPanelRoute("recepcion", "/panel/whatsapp")).toBe(true);
    expect(canAccessPanelRoute("recepcion", "/panel/resenas")).toBe(true);

    expect(canAccessPanelRoute("recepcion", "/panel/kpi")).toBe(false);
    expect(canAccessPanelRoute("recepcion", "/panel/kpi/detalle")).toBe(false);
    expect(canAccessPanelRoute("recepcion", "/panel/ajustes")).toBe(false);
    expect(canAccessPanelRoute("recepcion", "/panel/blog")).toBe(false);
    expect(canAccessPanelRoute("recepcion", "/panel/huespedes/duplicados")).toBe(false);

    expect(canAccessPanelRoute("propietario", "/panel/kpi")).toBe(true);
    expect(canAccessPanelRoute("propietario", "/panel/ajustes")).toBe(true);
    expect(canAccessPanelRoute("propietario", "/panel/blog")).toBe(true);
    expect(canAccessPanelRoute("propietario", "/panel/resenas")).toBe(true);
    expect(canAccessPanelRoute("propietario", "/panel/huespedes/duplicados")).toBe(true);
  });

  it("recepcion no puede borrar pagos ni reservas (Regla 10)", () => {
    expect(canDeleteFinancialOrReservationRecord("recepcion")).toBe(false);
    expect(canDeleteFinancialOrReservationRecord("propietario")).toBe(true);
  });

  it("assertAuthorizedSession bloquea sesiones nulas o roles no permitidos", () => {
    expect(() => assertAuthorizedSession(null)).toThrowError(PermissionError);

    const recepcionSession = {
      userId: "u-rec",
      email: "recepcion@bombonera.test",
      name: "Lucía",
      role: "recepcion" as const,
    };

    expect(
      assertAuthorizedSession(recepcionSession, ["propietario", "recepcion"])
    ).toEqual(recepcionSession);

    expect(() =>
      assertAuthorizedSession(recepcionSession, ["propietario"])
    ).toThrowError(PermissionError);
  });

  it("proxy protege /panel/** y bloquea /panel/kpi para recepcion", async () => {
    const anonReq = new NextRequest("http://localhost:3000/panel/reservas");
    const anonRes = await proxy(anonReq);
    expect(anonRes.status).toBe(307);
    expect(anonRes.headers.get("location")).toContain("/login?next=%2Fpanel%2Freservas");

    const recToken = await signSessionToken({
      userId: "u-rec",
      email: "recepcion@bombonera.test",
      name: "Lucía",
      role: "recepcion",
    });

    const recKpiReq = new NextRequest("http://localhost:3000/panel/kpi", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${recToken}` },
    });
    const recKpiRes = await proxy(recKpiReq);
    expect(recKpiRes.status).toBe(307);
    expect(recKpiRes.headers.get("location")).toContain("/panel?error=sin_permiso");

    const recOkReq = new NextRequest("http://localhost:3000/panel/reservas", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${recToken}` },
    });
    const recOkRes = await proxy(recOkReq);
    expect(recOkRes.status).toBe(200);

    const ownerToken = await signSessionToken({
      userId: "u-own",
      email: "propietario@bombonera.test",
      name: "Carlos",
      role: "propietario",
    });
    const ownerKpiReq = new NextRequest("http://localhost:3000/panel/kpi", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${ownerToken}` },
    });
    const ownerKpiRes = await proxy(ownerKpiReq);
    expect(ownerKpiRes.status).toBe(200);
  });
});
