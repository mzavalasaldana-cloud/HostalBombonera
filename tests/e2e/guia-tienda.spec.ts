import { expect, test } from "@playwright/test";

test.describe("Guía de Chepén y Bar y tienda con imágenes", () => {
  test("la Guía muestra 12 lugares con foto distinta y crédito", async ({ page }) => {
    await page.goto("/blog");
    const cards = page.getByTestId("guide-place-card");
    await expect(cards).toHaveCount(12);

    const srcs = await cards.locator("img").evaluateAll((imgs) =>
      imgs.map((img) => decodeURIComponent((img as HTMLImageElement).src))
    );
    const files = srcs.map((s) => s.match(/fotos\/guia\/([\w.-]+)/)?.[1] ?? s);
    expect(new Set(files).size).toBe(12);

    await expect(page.getByTestId("guide-photo-credit")).toHaveCount(12);
    await expect(page.getByTestId("guide-photo-credit").first()).toContainText(
      "Wikimedia Commons"
    );
    await expect(cards.getByRole("link", { name: /Cómo llegar/ })).toHaveCount(12);
  });

  test("cada producto del Bar y tienda tiene foto o ícono", async ({ page }) => {
    await page.goto("/bar-y-tienda");
    const products = page.locator("article").filter({ has: page.locator("h2") });
    const count = await products.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const card = products.nth(i);
      const hasImg = (await card.locator("img").count()) > 0;
      const hasIcon = (await card.locator("[aria-label] svg").count()) > 0;
      expect(hasImg || hasIcon).toBe(true);
    }
    const withPhoto = await page.locator('article img[src*="productos"]').count();
    expect(withPhoto).toBeGreaterThanOrEqual(1);
  });

  test("Ubicación muestra el mapa con el botón de ruta sin configurar Ajustes", async ({
    page,
  }) => {
    await page.goto("/ubicacion");
    await expect(page.getByRole("button", { name: /ruta/i }).first()).toBeVisible({
      timeout: 15000,
    });
    await expect(page.locator("iframe[src*='google.com/maps']")).toHaveCount(0);
  });
});
