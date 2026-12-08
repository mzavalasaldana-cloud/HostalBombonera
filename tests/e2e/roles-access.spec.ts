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

  for (const width of [360, 375, 768, 905, 1100, 1280]) {
    test(`botón Ingresar visible junto a Reservar sin desborde a ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/es");
      await page.waitForLoadState("networkidle");

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

      const loginBtn = page.getByRole("button", { name: /^Ingresar$/i });
      const bookLink = page.locator('header a[href="/reservar"]');
      await expect(loginBtn).toBeVisible();
      await expect(bookLink).toBeVisible();

      const loginBox = await loginBtn.boundingBox();
      const bookBox = await bookLink.boundingBox();
      expect(loginBox).not.toBeNull();
      expect(bookBox).not.toBeNull();
      expect(loginBox!.x + loginBox!.width).toBeLessThanOrEqual(bookBox!.x + 4);

      if (width < 640) {
        expect(loginBox!.width).toBeGreaterThanOrEqual(44);
        expect(loginBox!.height).toBeGreaterThanOrEqual(44);
      }

      await loginBtn.click();
      const menu = page.getByRole("menu");
      await expect(menu).toBeVisible();
      await expect(menu.getByRole("menuitem", { name: /Mi reserva/i })).toBeVisible();
      await expect(
        menu.getByRole("menuitem", { name: /Personal del hostal/i })
      ).toBeVisible();
      const menuBox = await menu.boundingBox();
      expect(menuBox).not.toBeNull();
      expect(menuBox!.x).toBeGreaterThanOrEqual(0);
      expect(menuBox!.x + menuBox!.width).toBeLessThanOrEqual(width);
    });
  }

  for (const width of [390, 905]) {
    test(`/reservar botón Ver disponibilidad no está tapado por WhatsApp a ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/es/reservar");
      await page.waitForLoadState("networkidle");

      const submitBtn = page.getByRole("button", { name: /Ver disponibilidad/i });
      if ((await submitBtn.count()) === 0) {
        test.skip(true, "Requiere DATABASE_URL para renderizar paso 1 de /reservar");
        return;
      }

      await submitBtn.scrollIntoViewIfNeeded();
      const box = await submitBtn.boundingBox();
      expect(box).not.toBeNull();

      const isTopTarget = await page.evaluate(
        ({ x, y }) => {
          const el = document.elementFromPoint(x, y);
          return Boolean(
            el &&
              (el.tagName === "BUTTON"
                ? el.textContent?.includes("Ver disponibilidad")
                : el.closest("button")?.textContent?.includes("Ver disponibilidad"))
          );
        },
        { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 }
      );
      expect(isTopTarget).toBe(true);
    });
  }

  test("flujo e2e con los 3 roles (marketing, recepcion, propietario)", async ({
    browser,
  }) => {
    test.skip(
      !process.env.DATABASE_URL,
      "Requiere DATABASE_URL para probar login con PostgreSQL"
    );

    // 1. MARKETING
    const mktCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const mktPage = await mktCtx.newPage();
    await mktPage.goto("/login");
    await mktPage.getByRole("button", { name: "Marketing Blog, landings," }).click();
    await mktPage.getByLabel(/Correo/i).fill("marketing@bombonera.test");
    await mktPage.getByLabel(/Contraseña/i).fill("Marketing123!");
    await mktPage.getByRole("button", { name: /Ingresar/i }).click();
    await mktPage.waitForURL(/\/panel/);

    await expect(
      mktPage.getByRole("heading", { name: /Resumen de Marketing/i })
    ).toBeVisible();

    // Rutas bloqueadas para marketing
    for (const blocked of ["/panel/kpi", "/panel/ajustes", "/panel/caja"]) {
      await mktPage.goto(blocked);
      await expect(mktPage).toHaveURL(/\/panel\?error=sin_permiso/);
    }

    // Rutas permitidas + crear código promo y enlace UTM
    await mktPage.goto("/panel/resenas");
    await expect(mktPage.locator("h1")).toBeVisible();

    await mktPage.goto("/panel/codigos");
    const uniqueCode = `E2E${Date.now().toString().slice(-5)}`;
    await mktPage.getByLabel(/^Código/i).fill(uniqueCode);
    await mktPage.getByLabel(/Valor/i).fill("10");
    await mktPage.getByRole("button", { name: /Crear código|Guardar/i }).first().click();
    await expect(mktPage.getByText(uniqueCode).first()).toBeVisible();

    await mktPage.goto("/panel/utm");
    await mktPage.getByLabel(/Nombre/i).fill(`Campana ${uniqueCode}`);
    await mktPage.getByLabel(/Campaña/i).fill(`camp_${uniqueCode.toLowerCase()}`);
    await mktPage.getByRole("button", { name: /Guardar enlace/i }).first().click();
    await expect(mktPage.getByText(`Campana ${uniqueCode}`).first()).toBeVisible();
    await mktCtx.close();

    // 2. RECEPCIÓN
    const recCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const recPage = await recCtx.newPage();
    await recPage.goto("/login");
    await recPage.getByRole("button", { name: "Recepción Reservas, pagos," }).click();
    await recPage.getByLabel(/Correo/i).fill("recepcion@bombonera.test");
    await recPage.getByLabel(/Contraseña/i).fill("Recepcion123!");
    await recPage.getByRole("button", { name: /Ingresar/i }).click();
    await recPage.waitForURL(/\/panel/);

    await recPage.goto("/panel/reservas");
    await expect(recPage.locator("h1")).toBeVisible();
    await recPage.goto("/panel/kpi");
    await expect(recPage).toHaveURL(/\/panel\?error=sin_permiso/);
    await recCtx.close();

    // 3. PROPIETARIO
    const ownCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const ownPage = await ownCtx.newPage();
    await ownPage.goto("/login");
    await ownPage.getByRole("button", { name: /^Administración/ }).click();
    await ownPage.getByLabel(/Correo/i).fill("propietario@bombonera.test");
    await ownPage.getByLabel(/Contraseña/i).fill("Propietario123!");
    await ownPage.getByRole("button", { name: /Ingresar/i }).click();
    await ownPage.waitForURL(/\/panel/);

    await ownPage.goto("/panel/kpi");
    await expect(ownPage.locator("h1")).toBeVisible();
    await ownPage.goto("/panel/ajustes");
    await expect(ownPage.locator("h1")).toBeVisible();
    await ownCtx.close();
  });
});
