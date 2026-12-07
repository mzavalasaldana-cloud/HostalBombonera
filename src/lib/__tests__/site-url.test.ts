import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getSiteUrl } from "@/lib/public-constants";

describe("getSiteUrl y build sin localhost", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prioriza NEXT_PUBLIC_SITE_URL > VERCEL_PROJECT_PRODUCTION_URL > VERCEL_URL > dev localhost", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://hostallabombonera.pe/");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "prod.vercel.app");
    vi.stubEnv("VERCEL_URL", "preview.vercel.app");
    expect(getSiteUrl()).toBe("https://hostallabombonera.pe");

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    expect(getSiteUrl()).toBe("https://prod.vercel.app");

    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    expect(getSiteUrl()).toBe("https://preview.vercel.app");

    vi.stubEnv("VERCEL_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(getSiteUrl()).not.toContain("localhost");

    vi.stubEnv("NODE_ENV", "development");
    expect(getSiteUrl()).toBe("http://localhost:3000");
  });

  it("en build de producción (.next/server/app) ninguna página pública contiene localhost", () => {
    const appDir = path.join(process.cwd(), ".next", "server", "app");
    if (!fs.existsSync(appDir)) {
      return;
    }

    const publicHtmlFiles = [
      "index.html",
      "habitaciones.html",
      path.join("habitaciones", "matrimonial.html"),
      path.join("habitaciones", "doble.html"),
      "servicios.html",
      "ubicacion.html",
      "bar-y-tienda.html",
      "resenas.html",
      "blog.html",
    ];

    for (const rel of publicHtmlFiles) {
      const full = path.join(appDir, rel);
      if (fs.existsSync(full)) {
        const html = fs.readFileSync(full, "utf8");
        expect(html, `${rel} no debe contener localhost`).not.toContain(
          "localhost"
        );
      }
    }
  });
});
