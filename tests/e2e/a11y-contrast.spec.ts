import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ROUTES = [
  "/es",
  "/es/habitaciones",
  "/es/servicios",
  "/es/bar-y-tienda",
  "/es/resenas",
  "/es/reservar",
];

for (const theme of ["light", "dark"] as const) {
  test.describe(`WCAG AA color-contrast (${theme})`, () => {
    for (const route of ROUTES) {
      test(`${route} sin violaciones de color-contrast en modo ${theme}`, async ({
        page,
      }) => {
        await page.addInitScript((t) => {
          window.localStorage.setItem("hb_theme", t);
        }, theme);

        await page.goto(route);
        await page.waitForLoadState("networkidle");

        if (theme === "dark") {
          await page.evaluate(() =>
            document.documentElement.classList.add("dark")
          );
        } else {
          await page.evaluate(() =>
            document.documentElement.classList.remove("dark")
          );
        }

        const results = await new AxeBuilder({ page })
          .withRules(["color-contrast"])
          .analyze();

        expect(
          results.violations,
          `Violaciones en ${route} (${theme}): ${JSON.stringify(
            results.violations.map((v) => ({
              id: v.id,
              nodes: v.nodes.map((n) => ({
                html: n.html,
                failureSummary: n.failureSummary,
              })),
            })),
            null,
            2
          )}`
        ).toEqual([]);
      });
    }
  });
}
