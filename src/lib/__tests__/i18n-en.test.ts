import React from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import esMessages from "../../../messages/es.json";
import enMessages from "../../../messages/en.json";
import { PublicHeader } from "@/components/public/public-header";
import { BookingSearchBar } from "@/components/public/booking-search-bar";
import { StoreCatalog } from "@/components/public/store-catalog";
import { ReviewsCarousel } from "@/components/public/reviews-carousel";
import { ReviewForm } from "@/components/public/review-form";
import { MobileStickyBar } from "@/components/public/mobile-sticky-bar";
import { WhatsAppFloat } from "@/components/public/whatsapp-float";
import { LegalTranslationNotice } from "@/components/public/legal-translation-notice";
import { SAMPLE_PRODUCT_CATEGORIES, SAMPLE_PRODUCTS } from "@/lib/store-data";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/en",
}));

const FORBIDDEN_SPANISH_UI_KEYWORDS = [
  "Reservar ahora",
  "Habitaciones",
  "Servicios incluidos",
  "Guía de Chepén",
  "Preguntas frecuentes",
  "Bar y tienda",
  "Mostrador y servicio a la habitación",
  "Pedir a mi habitación",
  "Cargar a mi habitación",
  "Pedir por WhatsApp",
  "Ver disponibilidad",
  "Deja tu reseña",
  "Enviar reseña",
  "Aún no hay reseñas",
  "Imagen referencial",
  "Agotado",
  "precio referencial",
  "Rechazar",
  "Aceptar",
  "Más info",
  "Acceso personal",
];

function collectLeaves(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectLeaves(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys;
}

function renderInEn(node: React.ReactNode): string {
  return renderToStaticMarkup(
    React.createElement(
      NextIntlClientProvider,
      {
        locale: "en",
        messages: enMessages,
        timeZone: "America/Lima",
      } as unknown as React.ComponentProps<typeof NextIntlClientProvider>,
      node
    )
  );
}

describe("i18n /en completeness & no Spanish UI leaks", () => {
  it("messages/es.json y messages/en.json tienen exactamente las mismas claves", () => {
    const esKeys = collectLeaves(esMessages).sort();
    const enKeys = collectLeaves(enMessages).sort();
    expect(enKeys).toEqual(esKeys);
  });

  it("messages/en.json no contiene palabras clave de UI en español sin traducir", () => {
    const serialized = JSON.stringify(enMessages);
    for (const kw of FORBIDDEN_SPANISH_UI_KEYWORDS) {
      expect(serialized).not.toContain(kw);
    }
  });

  it("los componentes públicos principales renderizados en /en no filtran textos de UI en español", () => {
    const categories = SAMPLE_PRODUCT_CATEGORIES.map((c, idx) => ({
      id: `cat-${idx}`,
      name: c.name,
      slug: c.slug,
      sortOrder: c.sortOrder,
    }));
    const products = SAMPLE_PRODUCTS.slice(0, 3).map((p, idx) => ({
      id: `prod-${idx}`,
      categoryId: "cat-0",
      categoryName: "Bar",
      categorySlug: p.categorySlug,
      name: p.name,
      nameEn: p.name,
      slug: p.slug,
      description: p.description,
      descriptionEn: "English product description",
      priceCents: p.priceCents,
      stock: p.stock,
      minStock: p.minStock,
      photo: "",
      isAlcohol: p.isAlcohol,
      isReservationExtra: p.isReservationExtra,
      isReferentialPrice: p.isReferentialPrice,
      active: true,
    }));

    const htmlOutputs = [
      renderInEn(React.createElement(PublicHeader)),
      renderInEn(React.createElement(BookingSearchBar)),
      renderInEn(
        React.createElement(StoreCatalog, {
          categories,
          products,
          whatsappNumber: "51999999999",
        })
      ),
      renderInEn(
        React.createElement(ReviewsCarousel, { reviews: [], average: null })
      ),
      renderInEn(React.createElement(ReviewForm)),
      renderInEn(React.createElement(MobileStickyBar)),
      renderInEn(React.createElement(WhatsAppFloat)),
      renderInEn(React.createElement(LegalTranslationNotice)),
    ];

    const combinedHtml = htmlOutputs.join("\n");
    for (const kw of FORBIDDEN_SPANISH_UI_KEYWORDS) {
      expect(combinedHtml).not.toContain(kw);
    }

    // Verifica además que en /en los avisos de Ley 28681 incluyan la traducción al inglés
    expect(combinedHtml).toContain(
      "SALE OF ALCOHOLIC BEVERAGES TO MINORS UNDER 18 IS PROHIBITED"
    );
    expect(combinedHtml).toContain("Bar &amp; Store");
  });
});
