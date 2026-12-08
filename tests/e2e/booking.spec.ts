import { test, expect } from "@playwright/test";

// Tiny 1x1 PNG buffer for proof upload tests
const TINY_PNG_BUFFER = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

test.describe("Capas móviles en rutas de reserva (390px)", () => {
  test("oculta la barra fija Reservar/WhatsApp en /mi-reserva y /reservar/confirmacion", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto("/mi-reserva");
    await expect(
      page.locator('div[aria-label="Acciones rápidas"]')
    ).toHaveCount(0);

    await page.goto("/reservar/confirmacion");
    await expect(
      page.locator('div[aria-label="Acciones rápidas"]')
    ).toHaveCount(0);
  });
});

test.describe("Flujo completo de reserva web de 3 pasos (390px mobile)", () => {
  test.skip(
    !process.env.DATABASE_URL,
    "Requiere DATABASE_URL configurado para crear reservas y emitir comprobantes"
  );

  test("permite buscar fechas con UTM, completar los 3 pasos con Paga al llegar y confirmar", async ({
    page,
    browser,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    // 1. Entrar desde móvil con parámetros UTM
    await page.goto(
      "/?utm_source=facebook&utm_medium=social&utm_campaign=chepen_2026"
    );
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Tu descanso seguro|Reserva directo en Chepén/i,
      })
    ).toBeVisible();

    // 2. Ir a /reservar con fechas futuras (evitando colisiones)
    const futureIn = "2027-06-10";
    const futureOut = "2027-06-12";
    await page.locator("#home-checkIn").fill(futureIn);
    await page.locator("#home-checkOut").fill(futureOut);
    await page.locator("#home-guests").selectOption("2");
    await page.getByRole("button", { name: /Ver disponibilidad/i }).click();

    // Paso 1: Habitación (indicador "Paso 1 de 3 · Habitación")
    await expect(page).toHaveURL(/\/reservar\?/);
    await expect(page.getByText(/Paso 1 de 3 · Habitación/i)).toBeVisible();

    const chooseBtn = page
      .getByRole("button", { name: /Elegir Habitación/i })
      .first();
    await expect(chooseBtn).toBeVisible();
    await chooseBtn.click();

    // Paso 2: Tus datos (barra-resumen compacta + consentimientos sin premarcar)
    await expect(page.getByText(/Paso 2 de 3 · Tus datos/i)).toBeVisible();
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

    // Paso 3: Pago
    await expect(page).toHaveURL(/\/reservar\?step=3&code=LB-/);
    await expect(page.getByText(/Paso 3 de 3 · Pago/i)).toBeVisible();
    await expect(
      page.getByText(/Asegura tu habitación ahora/i)
    ).toBeVisible();

    await page.getByText(/Paga al llegar/i).click();
    await page
      .getByRole("button", { name: /Confirmar reserva sin pago ahora/i })
      .click();

    // Confirmación final con barra de estado de Paga al llegar y tarjeta "Tus comprobantes"
    await expect(page).toHaveURL(/\/reservar\/confirmacion\?codigo=LB-/);
    await expect(
      page.getByRole("heading", { level: 1, name: /Código LB-/i })
    ).toBeVisible();
    await expect(page.getByText(/Pagas al llegar/i).first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Tus comprobantes/i })
    ).toBeVisible();

    // Verificar en contexto nuevo sin cookie que exige los últimos 4 dígitos del celular
    const confirmUrl = page.url();
    const anonContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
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

    // Verificar advertencias Ley 28681 en /bar-y-tienda
    await page.goto("/bar-y-tienda");
    await expect(
      page
        .getByText(/PROHIBIDA LA VENTA DE BEBIDAS ALCOHÓLICAS A MENORES DE 18 AÑOS/i)
        .first()
    ).toBeVisible();
  });

  test("Yape con captura, pendiente -> confirmado por recepción -> descarga constancia de pago PDF en Mi reserva (390px)", async ({
    page,
    browser,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    // 1. Buscar fechas futuras distintas para evitar colisión
    await page.goto("/reservar?checkIn=2027-07-10&checkOut=2027-07-12&guests=2");
    await page.getByRole("button", { name: /Elegir Habitación/i }).first().click();

    await page.locator("#firstName").fill("Carlos");
    await page.locator("#lastName").fill("Quispe");
    await page.locator("#phone").fill("912345678");
    await page.locator('input[name="acceptPrivacy"]').check();
    await page.getByRole("button", { name: /Continuar al pago/i }).click();

    await expect(page).toHaveURL(/\/reservar\?step=3&code=LB-/);
    const url = new URL(page.url());
    const bookingCode = url.searchParams.get("code")!;

    // 2. Subir captura Yape
    await page.locator("#proofFile").setInputFiles({
      name: "captura-yape.png",
      mimeType: "image/png",
      buffer: TINY_PNG_BUFFER,
    });
    await expect(page.getByText("captura-yape.png")).toBeVisible();

    await page.locator('input[name="payerName"]').fill("Carlos Quispe");
    await page.locator('input[name="paymentTime"]').fill("14:30");
    await page.getByRole("button", { name: /Enviar comprobante/i }).click();

    // 3. Confirmación pendiente con "Tus comprobantes"
    await expect(page).toHaveURL(/\/reservar\/confirmacion\?codigo=LB-/);
    await expect(
      page.getByText(/Tu constancia de pago aparecerá aquí cuando recepción confirme tu pago/i)
    ).toBeVisible();

    // 4. Recepción confirma el pago en el panel
    const staffCtx = await browser.newContext();
    const staffPage = await staffCtx.newPage();
    await staffPage.goto("/login");
    await staffPage.getByRole("button", { name: /^Recepción/i }).click();
    await staffPage.fill("input[name=email]", "recepcion@bombonera.test");
    await staffPage.fill("input[name=password]", "Recepcion123!");
    await staffPage.getByRole("button", { name: /Ingresar/i }).click();
    await staffPage.waitForURL(/\/panel/);

    await staffPage.goto("/panel/pagos-por-verificar");
    const rowCard = staffPage.locator("article, tr, div").filter({ hasText: bookingCode }).first();
    await rowCard.getByRole("button", { name: /Confirmar pago/i }).click();
    await staffCtx.close();

    // 5. En /mi-reserva confirmada a 390px: botón "Descargar constancia de pago" visible, clicable (elementFromPoint) y PDF 200
    await page.goto(`/mi-reserva?codigo=${encodeURIComponent(bookingCode)}`);
    const downloadLink = page.getByRole("link", { name: /Descargar constancia de pago/i }).first();
    await expect(downloadLink).toBeVisible();
    await downloadLink.scrollIntoViewIfNeeded();

    const hitTestOk = await downloadLink.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const topEl = document.elementFromPoint(cx, cy);
      return topEl === el || el.contains(topEl);
    });
    expect(hitTestOk).toBe(true);

    const href = await downloadLink.getAttribute("href");
    expect(href).toBeTruthy();
    const pdfRes = await page.request.get(href!);
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()["content-type"]).toContain("application/pdf");
  });
});
