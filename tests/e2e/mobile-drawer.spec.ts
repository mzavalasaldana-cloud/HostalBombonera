import { test, expect } from "@playwright/test";

test.describe("Mobile 390px header & drawer sin desborde", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("abre el drawer en 390 px, verifica scrollWidth <= clientWidth y cierra con Esc", async ({
    page,
  }) => {
    await page.goto("/es");
    await page.waitForLoadState("networkidle");

    const before = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(before.scrollWidth).toBeLessThanOrEqual(before.clientWidth);

    const menuBtn = page.getByRole("button", { name: "Abrir menú" });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();

    const drawer = page.locator("#mobile-nav-drawer");
    await expect(drawer).toBeVisible();

    const whileOpen = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(whileOpen.scrollWidth).toBeLessThanOrEqual(whileOpen.clientWidth);

    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
  });

  for (const width of [375, 768, 1024, 1280]) {
    test(`sin desborde horizontal en /es a ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/es");
      await page.waitForLoadState("networkidle");

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

      const menuBtn = page.getByRole("button", { name: "Abrir menú" });
      if (width < 1280) {
        await expect(menuBtn).toBeVisible();
      } else {
        await expect(menuBtn).toBeHidden();
      }
    });
  }
});
