import { test, expect } from "@playwright/test";

test.describe("Mobile 360px layout sin desbordamiento horizontal", () => {
  test.use({ viewport: { width: 360, height: 800 } });

  for (const route of [
    "/es",
    "/es/reservar",
    "/es/bar-y-tienda",
    "/es/hospedaje-en-chepen",
    "/es/mi-reserva",
    "/es/regala-una-noche",
  ]) {
    test(`${route} no desborda en 360 px (scrollWidth <= clientWidth)`, async ({
      page,
    }) => {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });
  }
});
