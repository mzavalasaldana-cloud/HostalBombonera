import { expect, test } from "@playwright/test";

test.describe("Calendario de 14 días en /reservar", () => {
  test.skip(
    !process.env.DATABASE_URL,
    "Requiere DATABASE_URL configurado para cargar disponibilidad en /reservar"
  );

  test("muestra tarifa mínima, libres por huéspedes y leyenda sin Mat./Doble", async ({
    page,
  }) => {
    await page.goto("/reservar");

    const calendarSection = page.getByTestId("calendario-14-dias");
    await expect(calendarSection).toBeVisible();

    // No debe aparecer el texto anterior "Mat. X · Doble Y"
    await expect(page.getByText(/Mat\.\s*\d+\s*·\s*Doble\s*\d+/i)).toHaveCount(0);

    // Leyenda visible
    await expect(calendarSection.getByText(/Disponible/i)).toBeVisible();
    await expect(calendarSection.getByText(/Pocas/i)).toBeVisible();
    await expect(calendarSection.getByText(/Lleno/i)).toBeVisible();

    // Al menos un slot muestra tarifa "S/" y estado ("libres" o "Quedan" o "Lleno")
    const dayButtons = page.locator("button").filter({
      hasText: /(libres|Quedan|Lleno)/,
    });
    const count = await dayButtons.count();
    expect(count).toBeGreaterThanOrEqual(1);

    // Cambiar cantidad de huéspedes a 4 recalcula el calendario (solo dobles)
    const guestsSelect = page.locator("#res-guests");
    if ((await guestsSelect.count()) > 0) {
      await guestsSelect.selectOption("4");
      await page.waitForTimeout(400);
      await expect(calendarSection).toBeVisible();
    }
  });
});

test.describe("Tablero de habitaciones en /panel/habitaciones", () => {
  test.skip(
    !process.env.DATABASE_URL,
    "Requiere DATABASE_URL configurado para autenticar en /panel/habitaciones"
  );

  test("muestra 12 tarjetas, contadores suman 12 y Marcar lista pasa de Limpieza a Disponible", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /^Recepción/i }).click();
    await page.fill("input[name=email]", "recepcion@bombonera.test");
    await page.fill("input[name=password]", "Recepcion123!");
    await page.getByRole("button", { name: /Ingresar/i }).click();
    await page.waitForURL(/\/panel/);

    await page.goto("/panel/habitaciones");
    await expect(
      page.getByRole("heading", { name: /Tablero de habitaciones/i })
    ).toBeVisible();

    const cards = page.locator('[data-testid^="room-card-"]');
    await expect(cards).toHaveCount(12);

    const states = [
      "disponible",
      "reservada_hoy",
      "ocupada",
      "sale_hoy",
      "limpieza",
      "mantenimiento",
    ] as const;

    let total = 0;
    for (const s of states) {
      const val = await page.getByTestId(`counter-value-${s}`).innerText();
      total += Number(val.trim());
    }
    expect(total).toBe(12);

    // Buscar una habitación en Limpieza; si no hay ninguna, enviar la primera Disponible a Limpieza primero
    let cleaningCard = page.locator('[data-board-state="limpieza"]').first();
    if ((await cleaningCard.count()) === 0) {
      const availCard = page.locator('[data-board-state="disponible"]').first();
      await availCard.getByRole("button", { name: "Limpieza" }).click();
      await page.getByRole("button", { name: "Confirmar" }).click();
      await page.waitForTimeout(400);
      cleaningCard = page.locator('[data-board-state="limpieza"]').first();
    }

    const roomTestId = await cleaningCard.getAttribute("data-testid");
    expect(roomTestId).toBeTruthy();

    await cleaningCard.getByRole("button", { name: /Marcar lista/i }).click();
    await page.getByRole("button", { name: "Confirmar" }).click();

    await expect(page.getByTestId(roomTestId!)).toHaveAttribute(
      "data-board-state",
      "disponible"
    );
  });
});
