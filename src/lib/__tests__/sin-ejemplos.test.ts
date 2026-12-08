import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * La web pública y el panel no deben mostrar textos de prueba:
 * "de ejemplo", "simulado/a", "precio referencial", "demostración",
 * correos .test, el RUC inventado ni el número 999 999 999.
 * (Los nombres internos de funciones y los comentarios no cuentan.)
 */
const ROOTS = ["src/app", "src/components", "src/lib", "messages"];
const SKIP = /__tests__|\.test\.|\/db\/seed\.ts$/;
const FORBIDDEN =
  /["'`>][^"'`<]*(de ejemplo|simulad[oa]s?\b|precio referencial|demostraci[oó]n|bombonera\.test|20601234567|999 ?999 ?999)[^"'`<]*["'`<]/i;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(tsx?|json)$/.test(name) && !SKIP.test(full)) out.push(full);
  }
  return out;
}

function visibleLines(file: string): string[] {
  return readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => {
      const t = line.trim();
      return !t.startsWith("//") && !t.startsWith("*") && !t.startsWith("/*") && !t.startsWith("{/*");
    });
}

describe("sin textos de ejemplo o simulados", () => {
  it("ningún texto visible usa palabras de prueba", () => {
    const hits: string[] = [];
    for (const root of ROOTS) {
      for (const file of walk(path.join(process.cwd(), root))) {
        for (const line of visibleLines(file)) {
          // La clave i18n "referentialPrice" y el interruptor del panel son configurables, no texto fijo.
          if (/referentialPrice"|Etiqueta &quot;precio referencial&quot;|console\.error/.test(line)) continue;
          if (FORBIDDEN.test(line)) hits.push(`${path.relative(process.cwd(), file)}: ${line.trim().slice(0, 120)}`);
        }
      }
    }
    expect(hits).toEqual([]);
  });
});
