import { test, expect } from "@playwright/test";

test.describe("Página /servicios con 8 tarjetas e imágenes únicas", () => {
  for (const width of [390, 768, 1280]) {
    test(`8 tarjetas iguales, 8 fotos distintas, sin desborde y enlace Bar y tienda a ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/es/servicios");
      await page.waitForLoadState("networkidle");

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

      const cards = page.locator("article");
      await expect(cards).toHaveCount(8);

      const imgs = page.locator("article img");
      await expect(imgs).toHaveCount(8);

      const srcs = await imgs.evaluateAll((els) =>
        els.map((el) => el.getAttribute("src") ?? "")
      );
      expect(new Set(srcs).size).toBe(8);

      const barLink = page.getByRole("link", { name: /Ver productos/i });
      await expect(barLink).toBeVisible();
      await expect(barLink).toHaveAttribute("href", "/bar-y-tienda");
    });
  }
});
