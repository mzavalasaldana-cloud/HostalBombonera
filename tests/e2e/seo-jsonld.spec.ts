import { test, expect } from "@playwright/test";

function extractJsonLdTypes(scripts: string[]): string[] {
  const types: string[] = [];
  for (const raw of scripts) {
    try {
      const parsed = JSON.parse(raw) as { "@type"?: string };
      if (parsed["@type"]) types.push(parsed["@type"]);
    } catch {
      // Ignore malformed JSON-LD
    }
  }
  return types;
}

test.describe("JSON-LD único por página", () => {
  test("inicio (/es) emite exactamente 1 Hotel JSON-LD", async ({ page }) => {
    await page.goto("/es");
    await page.waitForLoadState("networkidle");

    const scripts = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    const types = extractJsonLdTypes(scripts);
    expect(types.filter((t) => t === "Hotel")).toHaveLength(1);
  });

  for (const slug of ["matrimonial", "doble"]) {
    test(`/es/habitaciones/${slug} emite exactamente 1 HotelRoom JSON-LD`, async ({
      page,
    }) => {
      await page.goto(`/es/habitaciones/${slug}`);
      await page.waitForLoadState("networkidle");

      const scripts = await page
        .locator('script[type="application/ld+json"]')
        .allTextContents();
      const types = extractJsonLdTypes(scripts);
      expect(types.filter((t) => t === "HotelRoom")).toHaveLength(1);
    });
  }
});
