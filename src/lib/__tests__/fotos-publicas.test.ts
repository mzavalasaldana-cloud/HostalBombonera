import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  PRODUCT_PHOTOS,
  defaultProductPhoto,
  isPlaceholderProductPhoto,
  resolveProductPhoto,
} from "@/lib/product-photos";
import { GUIDE_PLACES, GUIDE_SOURCES } from "@/lib/guide-places";
import { SAMPLE_PRODUCTS } from "@/lib/store-data";

const script = readFileSync(
  path.join(process.cwd(), "scripts", "descargar-fotos.mjs"),
  "utf8"
);

describe("fotos de productos", () => {
  it("usa la foto subida desde el panel si existe", () => {
    expect(resolveProductPhoto("/api/products/abc/photo?v=1", "galletas-oreo")).toBe(
      "/api/products/abc/photo?v=1"
    );
  });

  it("usa la imagen por defecto cuando no hay foto o es de habitación", () => {
    expect(resolveProductPhoto("", "cerveza-pilsen-355")).toBe(
      "/fotos/productos/cerveza-pilsen.jpg"
    );
    expect(resolveProductPhoto("/fotos/matrimonial-1.jpg", "mani-salado-50g")).toBe(
      "/fotos/productos/mani-salado.jpg"
    );
  });

  it("Inca Kola y Pack de bienvenida no tienen foto de stock (ícono)", () => {
    expect(defaultProductPhoto("gaseosa-inca-kola-500")).toBe("");
    expect(defaultProductPhoto("pack-bienvenida")).toBe("");
  });

  it("las imágenes por defecto no se tratan como marcador", () => {
    expect(isPlaceholderProductPhoto("/fotos/productos/kit-dental.jpg")).toBe(false);
    expect(isPlaceholderProductPhoto("/fotos/recepcion.jpg")).toBe(true);
    expect(isPlaceholderProductPhoto("")).toBe(true);
  });

  it("13 de los 15 productos de muestra tienen imagen, sin repetirse", () => {
    const photos = SAMPLE_PRODUCTS.map((p) => defaultProductPhoto(p.slug)).filter(Boolean);
    expect(photos).toHaveLength(13);
    expect(new Set(photos).size).toBe(13);
  });

  it("el script de descarga tiene las mismas fotos de productos", () => {
    for (const entry of PRODUCT_PHOTOS) {
      expect(script).toContain(`["${entry.file}", "${entry.unsplashId}"]`);
    }
  });
});

describe("Guía de Chepén", () => {
  it("tiene 12 lugares con foto y crédito distintos", () => {
    expect(GUIDE_PLACES).toHaveLength(12);
    expect(new Set(GUIDE_PLACES.map((p) => p.file)).size).toBe(12);
    expect(new Set(GUIDE_PLACES.map((p) => p.commonsFile)).size).toBe(12);
    for (const place of GUIDE_PLACES) {
      expect(place.author.trim()).not.toBe("");
      expect(place.text.es.trim()).not.toBe("");
      expect(place.text.en.trim()).not.toBe("");
    }
  });

  it("el script de descarga tiene las mismas fotos de la guía", () => {
    for (const place of GUIDE_PLACES) {
      expect(script).toContain(`["${place.file}", "${place.commonsFile}"]`);
    }
  });

  it("cita sus fuentes", () => {
    expect(GUIDE_SOURCES.length).toBeGreaterThanOrEqual(8);
    for (const s of GUIDE_SOURCES) expect(s.url).toMatch(/^https:\/\//);
  });
});
