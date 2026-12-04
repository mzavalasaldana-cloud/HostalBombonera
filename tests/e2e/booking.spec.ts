import { test, expect } from "@playwright/test";

test.describe("Flujo completo de reserva web (375px mobile)", () => {
  test("permite buscar fechas con UTM, completar los 4 pasos y confirmar en /reservar/confirmacion", async ({
    page,
    browser,
  }) => {
    // 1. Entrar desde móvil con parámetros UTM
    await page.goto(
      "/?utm_source=facebook&utm_medium=social&utm_campaign=chepen_2026"
    );
    await expect(
      page.getByRole("heading", { level: 1, name: /Hostal La Bombonera/i })
    ).toBeVisible();

    // Verificar botón flotante de WhatsApp
    await expect(
      page.getByRole("link", {
        name: /Escribir por WhatsApp al Hostal La Bombonera/i,
      })
    ).toBeVisible();

    // 2. Ir a /reservar con fechas futuras (evitando colisiones)
    const futureIn = "2027-06-10";
    const futureOut = "2027-06-12";
    await page.locator("#home-checkIn").fill(futureIn);
    await page.locator("#home-checkOut").fill(futureOut);
    await page.locator("#home-guests").selectOption("2");
    await page.getByRole("button", { name: /Ver disponibilidad/i }).click();

    // Paso 2: Elegir tipo de habitación disponible
    await expect(page).toHaveURL(/\/reservar\?/);
    const chooseBtn = page
      .getByRole("button", { name: /Elegir Habitación/i })
      .first();
    await expect(chooseBtn).toBeVisible();
    await chooseBtn.click();

    // Paso 3: Datos mínimos y consentimientos sin premarcar
    const privacyCheckbox = page.locator('input[name="acceptPrivacy"]');
    const promoCheckbox = page.locator('input[name="acceptPromotions"]');
    await expect(privacyCheckbox).not.toBeChecked();
    await expect(promoCheckbox).not.toBeChecked();

    await page.locator("#firstName").fill("Valeria");
    await page.locator("#lastName").fill("Mendoza");
    await page.locator("#phone").fill("987654321");
    await page.locator("#arrivalTime").fill("15:00");
    await privacyCheckbox.check();

    await page.getByRole("button", { name: /Continuar al pago/i }).click();

    // Paso 4: Bloqueo temporal de 15 min y pago simulado Yape/Plin
    await expect(page).toHaveURL(/\/reservar\?step=4&code=LB-/);
    await expect(
      page.getByText(/Bloqueo temporal activo/i)
    ).toBeVisible();

    await page
      .getByRole("button", { name: /Ya pagué \(enviar a verificación\)/i })
      .click();

    // Confirmación final (en la misma sesión verificada)
    await expect(page).toHaveURL(/\/reservar\/confirmacion\?codigo=LB-/);
    await expect(
      page.getByRole("heading", { level: 1, name: /Código LB-/i })
    ).toBeVisible();
    await expect(
      page.getByText(/pendiente de verificación de pago/i)
    ).toBeVisible();

    // Verificar en un contexto nuevo sin cookie que exige los últimos 4 dígitos del celular
    const confirmUrl = page.url();
    const anonContext = await browser.newContext({
      viewport: { width: 375, height: 812 },
    });
    const anonPage = await anonContext.newPage();
    await anonPage.goto(confirmUrl);
    await expect(
      anonPage.getByLabel(/Últimos 4 dígitos de tu celular/i)
    ).toBeVisible();
    await anonPage.getByLabel(/Últimos 4 dígitos de tu celular/i).fill("4321");
    await anonPage
      .getByRole("button", { name: /Verificar y ver reserva/i })
      .click();
    await expect(
      anonPage.getByRole("heading", { level: 1, name: /Código LB-/i })
    ).toBeVisible();
    await anonContext.close();
    // Verificar que /bar-y-tienda muestra advertencias Ley 28681
    await page.goto("/bar-y-tienda");
    await expect(
      page.getByText(/PROHIBIDA LA VENTA DE BEBIDAS ALCOHÓLICAS A MENORES DE 18 AÑOS/i)
    ).toBeVisible();
  });
});
