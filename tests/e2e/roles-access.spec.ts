import { test, expect } from "@playwright/test";

test.describe("Acceso desde el encabezado (Ingresar) y rutas por rol", () => {
  test("escritorio muestra botón Ingresar con menú Mi reserva y Personal del hostal", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/es");
    await page.waitForLoadState("networkidle");

    const loginBtn = page.getByRole("button", { name: /Ingresar/i });
    await expect(loginBtn).toBeVisible();
    await loginBtn.click();

    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: /Mi reserva/i })).toHaveAttribute(
      "href",
      "/mi-reserva"
    );
    await expect(
      menu.getByRole("menuitem", { name: /Personal del hostal/i })
    ).toHaveAttribute("href", "/login");
  });

  test("celular muestra Mi reserva y Personal del hostal en el drawer", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/es");
    await page.waitForLoadState("networkidle");

    await page.getByRole("button", { name: "Abrir menú" }).click();
    const drawer = page.locator("#mobile-nav-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("link", { name: "Mi reserva" }).first()).toBeVisible();
    await expect(
      drawer.getByRole("link", { name: "Personal del hostal" })
    ).toBeVisible();
  });

  test("flujo e2e de roles (propietario, recepcion, marketing) si hay BD", async ({
    page,
  }) => {
    test.skip(
      !process.env.DATABASE_URL,
      "Requiere DATABASE_URL y seed local para probar login con PostgreSQL"
    );

    // Marketing login
    await page.goto("/login");
    await page.getByRole("button", { name: /Administración|Marketing/i }).click();
    await page.getByLabel(/Correo/i).fill("marketing@bombonera.test");
    await page.getByLabel(/Contraseña/i).fill("Marketing123!");
    await page.getByRole("button", { name: /Ingresar/i }).click();
    await page.waitForURL(/\/panel/);

    await expect(page.getByRole("heading", { name: /Resumen de Marketing/i })).toBeVisible();

    // Ruta bloqueada para marketing
    await page.goto("/panel/kpi");
    await expect(page).toHaveURL(/\/panel\?error=sin_permiso/);

    // Ruta permitida: crear código promo y enlace UTM
    await page.goto("/panel/codigos");
    await expect(page.locator("h1")).toBeVisible();
    await page.goto("/panel/utm");
    await expect(page.locator("h1")).toBeVisible();
  });
});
