import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.APP_URL || "http://127.0.0.1:3000";
const OUT_DIR = path.resolve(process.cwd(), "docs", "capturas");

async function waitForServer(url, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {
      // esperar arranque
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`El servidor no respondió en ${url}`);
}

function findFallbackChromium() {
  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) return undefined;
  const cacheDir = path.join(localAppData, "ms-playwright");
  if (!fs.existsSync(cacheDir)) return undefined;
  for (const entry of fs.readdirSync(cacheDir)) {
    if (entry.startsWith("chromium-")) {
      const candidate = path.join(cacheDir, entry, "chrome-win64", "chrome.exe");
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

async function launchBrowser() {
  try {
    return await chromium.launch({ headless: true });
  } catch {
    const fallback = findFallbackChromium();
    if (!fallback) throw new Error("No se encontró Chromium en ms-playwright. Ejecuta: npx playwright install chromium");
    return await chromium.launch({ headless: true, executablePath: fallback });
  }
}

async function run() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const nextBin = path.resolve(
    process.cwd(),
    "node_modules",
    "next",
    "dist",
    "bin",
    "next"
  );
  const server = spawn(
    process.execPath,
    [nextBin, "start", "-p", "3000", "-H", "127.0.0.1"],
    {
      stdio: "ignore",
      env: { ...process.env },
    }
  );

  try {
    await waitForServer(BASE_URL);
    const browser = await launchBrowser();

    try {
      // 1. Vistas públicas estáticas (no requieren BD)
      const desktop = await browser.newContext({
        viewport: { width: 1280, height: 800 },
      });
      const page = await desktop.newPage();

      const publicTargets = [
        { route: "/", file: "01-inicio-desktop.png" },
        { route: "/habitaciones", file: "03-habitaciones.png" },
        { route: "/servicios", file: "04-servicios.png" },
        { route: "/libro-de-reclamaciones", file: "05-libro-reclamaciones.png" },
        { route: "/login", file: "06-login.png" },
      ];

      for (const item of publicTargets) {
        await page.goto(`${BASE_URL}${item.route}`, { waitUntil: "networkidle" });
        await page.screenshot({
          path: path.join(OUT_DIR, item.file),
          fullPage: true,
        });
        console.log(`Captura guardada: docs/capturas/${item.file}`);
      }

      // 2. Vista móvil (375 px)
      const mobile = await browser.newContext({
        viewport: { width: 375, height: 812 },
      });
      const mPage = await mobile.newPage();
      await mPage.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
      await mPage.screenshot({
        path: path.join(OUT_DIR, "02-inicio-movil.png"),
        fullPage: false,
      });
      console.log("Captura guardada: docs/capturas/02-inicio-movil.png");
      await mobile.close();

      // 3. Vistas que requieren PostgreSQL (reservar + panel)
      const resReservar = await page.goto(`${BASE_URL}/reservar`, {
        waitUntil: "networkidle",
      });
      if (resReservar && resReservar.status() === 200) {
        const hasHeading = await page
          .getByRole("heading", { name: /Reserva en línea/i })
          .count()
          .catch(() => 0);
        if (hasHeading > 0) {
          await page.screenshot({
            path: path.join(OUT_DIR, "07-reservar.png"),
            fullPage: true,
          });
          console.log("Captura guardada: docs/capturas/07-reservar.png");
        }
      }

      // Intentar login como propietario para capturar panel y KPI
      await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
      await page.fill("#email", "propietario@bombonera.test");
      await page.fill("#password", "Propietario123!");
      await page.getByRole("button", { name: /Ingresar/i }).click();
      await page.waitForTimeout(1500);

      if (page.url().includes("/panel")) {
        const panelTargets = [
          { route: "/panel", file: "08-panel-hoy.png" },
          { route: "/panel/calendario", file: "09-panel-calendario.png" },
          { route: "/panel/whatsapp/simulador", file: "10-whatsapp-simulador.png" },
          { route: "/panel/kpi", file: "11-panel-kpi.png" },
        ];
        for (const item of panelTargets) {
          await page.goto(`${BASE_URL}${item.route}`, {
            waitUntil: "networkidle",
          });
          await page.screenshot({
            path: path.join(OUT_DIR, item.file),
            fullPage: true,
          });
          console.log(`Captura guardada: docs/capturas/${item.file}`);
        }
      } else {
        console.log(
          "Base de datos no conectada: capturas del panel (/panel/*) omitidas hasta ejecutar npm run db:up && npm run db:reset."
        );
      }

      await desktop.close();
    } finally {
      await browser.close();
    }
  } finally {
    server.kill();
  }
}

run().catch((err) => {
  console.error("Error capturando pantallas:", err);
  process.exit(1);
});
