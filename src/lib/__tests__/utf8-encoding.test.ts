import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const FORBIDDEN_RE = /[\u00C3\u00C2]/;

function collectFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full));
    } else if (/\.(ts|tsx|js|jsx|json|sql|md)$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe("Codificación UTF-8 limpia (sin mojibake)", () => {
  it("ningún archivo de src/, messages/ ni docs/sql contiene mojibake UTF-8", () => {
    const root = process.cwd();
    const files = [
      ...collectFiles(path.join(root, "src")),
      ...collectFiles(path.join(root, "messages")),
      ...collectFiles(path.join(root, "docs", "sql")),
    ];

    const offenders: string[] = [];
    for (const f of files) {
      const text = fs.readFileSync(f, "utf8");
      if (FORBIDDEN_RE.test(text)) {
        offenders.push(path.relative(root, f));
      }
    }

    expect(offenders).toEqual([]);
  });
});
