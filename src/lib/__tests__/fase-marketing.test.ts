import React from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import esMessages from "../../../messages/es.json";
import { aggregateAttributionRows } from "@/lib/attribution";
import { buildInvoiceItemsForPayment } from "@/lib/billing";
import {
  buildUtmUrl,
  evaluateAbSample,
  isDetractorScore,
  pickAbHeadline,
  validatePromoCodeRecord,
} from "@/lib/marketing";
import { canAccessPanelRoute } from "@/lib/permissions";
import { normalizeAbVariant } from "@/lib/utm";
import { NpsSurveyForm } from "@/components/public/nps-survey-form";
import { StoreCatalog } from "@/components/public/store-catalog";
import { SAMPLE_PRODUCT_CATEGORIES } from "@/lib/store-data";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/es",
}));

describe("Fase Marketing — SEO, SEM, Analítica, Reputación, Paquetes y QR", () => {
  it("códigos promocionales rechazan vencidos, agotados o inactivos y aplican descuentos válidos", () => {
    const expired = validatePromoCodeRecord(
      {
        id: "p1",
        code: "OLD10",
        discountType: "percent",
        discountValue: "10.00",
        startsAt: "2026-01-01",
        endsAt: "2026-01-31",
        maxUses: null,
        usesCount: 0,
        active: true,
      },
      100,
      "2026-12-04"
    );
    expect(expired.ok).toBe(false);

    const exhausted = validatePromoCodeRecord(
      {
        id: "p2",
        code: "TOP5",
        discountType: "fixed",
        discountValue: "15.00",
        startsAt: "2026-12-01",
        endsAt: "2026-12-31",
        maxUses: 5,
        usesCount: 5,
        active: true,
      },
      100,
      "2026-12-04"
    );
    expect(exhausted.ok).toBe(false);

    const valid = validatePromoCodeRecord(
      {
        id: "p3",
        code: "CHEPEN10",
        discountType: "percent",
        discountValue: "10.00",
        startsAt: "2026-12-01",
        endsAt: "2026-12-31",
        maxUses: 50,
        usesCount: 3,
        active: true,
      },
      100,
      "2026-12-04"
    );
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.discount).toBe(10);
      expect(valid.finalAmount).toBe(90);
    }

    const invoiceWithPromoAndPkg = buildInvoiceItemsForPayment({
      code: "LB-PROMO001",
      roomTypeName: "Habitación Matrimonial",
      nights: 2,
      checkIn: "2026-12-04",
      checkOut: "2026-12-06",
      reservationTotal: 90,
      previousInvoicedTotal: 0,
      paymentAmount: 90,
      roomOrders: [],
      promoCode: "CHEPEN10",
      discountAmount: 10,
      packageName: "Escapada 2 noches",
    });
    expect(invoiceWithPromoAndPkg[0]?.description).toContain("CHEPEN10");
    expect(invoiceWithPromoAndPkg[0]?.description).toContain("Escapada 2 noches");
    expect(invoiceWithPromoAndPkg[0]?.total).toBe(90);
  });

  it("A/B estable por cookie y aviso de muestra insuficiente (< 100 visitas)", () => {
    expect(normalizeAbVariant("A")).toBe("A");
    expect(normalizeAbVariant("B")).toBe("B");
    expect(normalizeAbVariant("C")).toBeNull();

    expect(pickAbHeadline("A", "Default", "Titular A", "Titular B")).toBe("Titular A");
    expect(pickAbHeadline("B", "Default", "Titular A", "Titular B")).toBe("Titular B");

    expect(evaluateAbSample(40, 120).sufficient).toBe(false);
    expect(evaluateAbSample(40, 120).notice).toContain("muestra insuficiente");
    expect(evaluateAbSample(100, 105).sufficient).toBe(true);
  });

  it("atribución separa primer contacto vs último contacto", () => {
    const events = [
      {
        utmSource: "google",
        utmMedium: "cpc",
        utmCampaign: "brand",
        firstSource: "facebook",
        firstMedium: "social",
        firstCampaign: "cochera",
        step: "busqueda",
      },
    ];
    const reservations = [
      {
        utmSource: "google",
        utmMedium: "cpc",
        utmCampaign: "brand",
        firstUtmJson: {
          source: "facebook",
          medium: "social",
          campaign: "cochera",
        },
        status: "confirmada",
        total: "100.00",
      },
    ];

    const lastRows = aggregateAttributionRows(events, reservations, "last");
    expect(lastRows[0]?.source).toBe("google");
    expect(lastRows[0]?.revenue).toBe(100);

    const firstRows = aggregateAttributionRows(events, reservations, "first");
    expect(firstRows[0]?.source).toBe("facebook");
    expect(firstRows[0]?.campaign).toBe("cochera");
    expect(firstRows[0]?.revenue).toBe(100);
  });

  it("encuesta NPS genera caso interno 0-6 pero muestra el enlace Google sin filtrar", () => {
    expect(isDetractorScore(6)).toBe(true);
    expect(isDetractorScore(0)).toBe(true);
    expect(isDetractorScore(7)).toBe(false);

    const html = renderToStaticMarkup(
      React.createElement(
        NextIntlClientProvider,
        {
          locale: "es",
          messages: esMessages,
          timeZone: "America/Lima",
        } as unknown as React.ComponentProps<typeof NextIntlClientProvider>,
        React.createElement(NpsSurveyForm, {
          token: "abc123",
          alreadySubmitted: true,
          googleReviewUrl: "https://g.page/r/hostal/review",
        })
      )
    );
    expect(html).toContain("https://g.page/r/hostal/review");
    expect(html).toContain("Déjanos tu reseña en Google");
  });

  it("permisos del rol marketing permiten CMS/promos/UTM/reseñas y bloquean caja/pagos/huéspedes/KPI", () => {
    expect(canAccessPanelRoute("marketing", "/panel/blog")).toBe(true);
    expect(canAccessPanelRoute("marketing", "/panel/landings")).toBe(true);
    expect(canAccessPanelRoute("marketing", "/panel/promociones")).toBe(true);
    expect(canAccessPanelRoute("marketing", "/panel/codigos")).toBe(true);
    expect(canAccessPanelRoute("marketing", "/panel/utm")).toBe(true);
    expect(canAccessPanelRoute("marketing", "/panel/productos")).toBe(true);
    expect(canAccessPanelRoute("marketing", "/panel/resenas")).toBe(true);

    expect(canAccessPanelRoute("marketing", "/panel/caja")).toBe(false);
    expect(canAccessPanelRoute("marketing", "/panel/pagos-por-verificar")).toBe(false);
    expect(canAccessPanelRoute("marketing", "/panel/huespedes")).toBe(false);
    expect(canAccessPanelRoute("marketing", "/panel/kpi")).toBe(false);
  });

  it("UTM generator normaliza minúsculas/sin espacios y StoreCatalog precarga ?hab=304", () => {
    const utmUrl = buildUtmUrl({
      baseUrl: "https://hostallabombonera.pe",
      basePath: "/hospedaje-en-chepen",
      source: "facebook",
      medium: "paid_social",
      campaign: "Verano Chepén 2026",
    });
    expect(utmUrl).toContain("utm_campaign=verano_chepen_2026");

    const categories = SAMPLE_PRODUCT_CATEGORIES.map((c, idx) => ({
      id: `cat-${idx}`,
      name: c.name,
      slug: c.slug,
      sortOrder: c.sortOrder,
    }));
    const storeHtml = renderToStaticMarkup(
      React.createElement(
        NextIntlClientProvider,
        {
          locale: "es",
          messages: esMessages,
          timeZone: "America/Lima",
        } as unknown as React.ComponentProps<typeof NextIntlClientProvider>,
        React.createElement(StoreCatalog, {
          categories,
          products: [],
          whatsappNumber: "51999999999",
          initialRoomNumber: "304",
        })
      )
    );
    expect(storeHtml).toContain("Hab. 304");
  });
});
