#!/usr/bin/env node
/**
 * Descarga las fotos libres de la web pública (productos del Bar y tienda y Guía de Chepén).
 *
 * Uso (desde la raíz del proyecto, con internet):
 *   node scripts/descargar-fotos.mjs          → descarga solo las que faltan
 *   node scripts/descargar-fotos.mjs --force  → vuelve a descargar todas
 *
 * - Productos: Unsplash (licencia Unsplash, sin atribución obligatoria) → public/fotos/productos
 * - Guía: Wikimedia Commons (dominio público / CC BY / CC BY-SA, crédito visible en la web)
 *   → public/fotos/guia
 * Las listas deben coincidir con src/lib/product-photos.ts y src/lib/guide-places.ts
 * (lo verifica src/lib/__tests__/fotos-publicas.test.ts).
 */
import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PRODUCT_DOWNLOADS = [
  ["cerveza-pilsen.jpg", "UErWoQEoMrc"],
  ["cerveza-cusquena.jpg", "nZvTEtAc024"],
  ["vino-tinto.jpg", "KKv5cgmhyRg"],
  ["agua-mineral.jpg", "edBR3b2JAuA"],
  ["desayuno-norteno.jpg", "MtVZpNTmqB8"],
  ["papas-lays.jpg", "S4PC4SeKwKg"],
  ["galletas-oreo.jpg", "DMqNZdCdKRE"],
  ["mani-salado.jpg", "8LbcvCZnmyw"],
  ["sandwich-mixto.jpg", "87HPR8VlDfg"],
  ["kit-dental.jpg", "dWEK4oRZfy0"],
  ["rasuradora.jpg", "D4p-eJcnNpQ"],
  ["shampoo-sachet.jpg", "eIM4FWocz2E"],
  ["desodorante.jpg", "Eh6iapfqDzA"],
];

export const GUIDE_DOWNLOADS = [
  ["plaza-de-armas.jpg", "Chepen_plaza_de_armas.jpg"],
  ["cerro-chepen.jpg", "Cerro_Chepén.JPG"],
  ["capilla-inmaculada.jpg", "CAPILLA_ACTUAL_1970.JPG"],
  ["lurifico.jpg", "LURIFICO_CHEPEN.jpg"],
  ["san-jose-de-moro.jpg", "3_sacerdotiza_de_san_jose_del_moro_perfil_by_chepen_ruta_ddxcwek-414w-2x.jpg"],
  ["guadalupe.jpg", "Guadalupe_1.jpg"],
  ["pacatnamu.jpg", "Pacatnamu_walls.jpg"],
  ["pacasmayo.jpg", "Pacasmayo_pier_from_foreshoreway.JPG"],
  ["puemape.jpg", "Sunset_en_Puémape.jpg"],
  ["canoncillo.jpg", "Laguna_Cañoncillo,_Pacasmayo,_Perú.jpg"],
  ["mercado-central.jpg", "Marché_Chepén.JPG"],
  ["arroz-con-pato.jpg", "Arroz_con_pato_(Perú).JPG"],
];

const USER_AGENT =
  "HostalBomboneraAcademico/1.0 (proyecto académico UNT; https://github.com/mzavalasaldana-cloud/HostalBombonera)";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function exists(file) {
  try {
    const s = await stat(file);
    return s.size > 5000;
  } catch {
    return false;
  }
}

async function download(url, dest, useCustomUa) {
  const headers = { Accept: "image/jpeg,image/*" };
  if (useCustomUa) {
    headers["User-Agent"] = USER_AGENT;
  }
  const res = await fetch(url, {
    redirect: "follow",
    headers,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) throw new Error(`no es imagen (${type})`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 5000) throw new Error(`archivo muy pequeño (${buf.length} bytes)`);
  await writeFile(dest, buf);
  return buf.length;
}

async function main() {
  const force = process.argv.includes("--force");
  const jobs = [
    ...PRODUCT_DOWNLOADS.map(([file, id]) => ({
      dest: path.join(ROOT, "public", "fotos", "productos", file),
      url: `https://unsplash.com/photos/${id}/download?force=true&w=800&q=75&fm=jpg`,
      label: `productos/${file}`,
      useCustomUa: false,
    })),
    ...GUIDE_DOWNLOADS.map(([file, commonsFile]) => ({
      dest: path.join(ROOT, "public", "fotos", "guia", file),
      url: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(commonsFile)}?width=1200`,
      label: `guia/${file}`,
      useCustomUa: true,
    })),
  ];

  await mkdir(path.join(ROOT, "public", "fotos", "productos"), { recursive: true });
  await mkdir(path.join(ROOT, "public", "fotos", "guia"), { recursive: true });

  let ok = 0;
  const failed = [];
  for (const job of jobs) {
    if (!force && (await exists(job.dest))) {
      console.log(`= ${job.label} (ya existe)`);
      ok++;
      continue;
    }
    try {
      const bytes = await download(job.url, job.dest, job.useCustomUa);
      console.log(`✓ ${job.label} (${Math.round(bytes / 1024)} KB)`);
      ok++;
    } catch (err) {
      console.error(`✗ ${job.label}: ${err.message}`);
      failed.push(job.label);
    }
    // Pausa corta entre descargas (buenas prácticas con Wikimedia y Unsplash).
    await new Promise((r) => setTimeout(r, 400));
  }

  console.log(`\n${ok}/${jobs.length} fotos listas.`);
  if (failed.length) {
    console.error(`Fallaron: ${failed.join(", ")}. Vuelve a correr el script.`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
