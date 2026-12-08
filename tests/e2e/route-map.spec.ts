import { test, expect } from "@playwright/test";

test.describe("Ruta al hostal con Leaflet + OSRM en /ubicacion", () => {
  test("dibuja la ruta y muestra km y minutos con geolocalización y OSRM simulados", async ({
    context,
    page,
  }) => {
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: -7.235, longitude: -79.44 });

    await page.route("**/router.project-osrm.org/**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: "Ok",
          routes: [
            {
              distance: 1850,
              duration: 360,
              geometry: {
                type: "LineString",
                coordinates: [
                  [-79.44, -7.235],
                  [-79.435, -7.231],
                  [-79.4292, -7.2266],
                ],
              },
              legs: [
                {
                  steps: [
                    {
                      distance: 900,
                      duration: 180,
                      name: "Av. 28 de Julio",
                      maneuver: { type: "depart" },
                    },
                    {
                      distance: 950,
                      duration: 180,
                      name: "Calle Arequipa",
                      maneuver: { type: "turn", modifier: "left" },
                    },
                    {
                      distance: 0,
                      duration: 0,
                      maneuver: { type: "arrive" },
                    },
                  ],
                },
              ],
            },
          ],
        }),
      });
    });

    await page.goto("/es/ubicacion");
    await page.waitForLoadState("networkidle");

    const routeBtn = page.getByRole("button", {
      name: /Ver ruta desde mi ubicación/i,
    });
    if ((await routeBtn.count()) === 0) {
      test.skip(
        true,
        "Requiere lat/lng configurados en settings.hostel_info para activar el mapa Leaflet"
      );
      return;
    }

    await routeBtn.click();
    await expect(page.getByText(/1,9 km|1\.9 km/i)).toBeVisible();
    await expect(page.getByText(/6 min/i)).toBeVisible();
    await expect(
      page.getByText(/Girar a la izquierda hacia Calle Arequipa/i)
    ).toBeVisible();
    await expect(page.locator("path.leaflet-interactive")).toBeVisible();
  });
});
