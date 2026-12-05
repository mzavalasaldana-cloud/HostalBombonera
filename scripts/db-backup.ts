import { config } from "dotenv";
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";

config({ path: ".env.local" });
config({ path: ".env" });

const TABLES = [
  "settings",
  "users",
  "room_types",
  "rooms",
  "guests",
  "consents",
  "reservations",
  "payments",
  "benefits",
  "wa_conversations",
  "wa_messages",
  "audit_log",
  "complaints",
  "posts",
  "reviews",
  "product_categories",
  "products",
  "orders",
  "order_items",
  "stock_movements",
  "promotions",
  "booking_funnel_events",
  "payment_proofs",
  "invoices",
] as const;

async function runBackup() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL no está configurada en .env.local ni en .env."
    );
  }

  const sql = postgres(databaseUrl, { max: 1, prepare: false });
  const data: Record<string, unknown[]> = {};
  const counts: Record<string, number> = {};

  try {
    for (const table of TABLES) {
      const rows = await sql.unsafe(`SELECT * FROM "${table}"`);
      data[table] = rows;
      counts[table] = rows.length;
    }
  } finally {
    await sql.end();
  }

  const backupsDir = path.resolve(process.cwd(), "backups");
  fs.mkdirSync(backupsDir, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `backup-${stamp}.json`;
  const outputPath = path.join(backupsDir, filename);

  const payload = {
    generatedAt: new Date().toISOString(),
    tables: counts,
    data,
  };

  fs.writeFileSync(outputPath, JSON.stringify(payload, null, 2), "utf8");
  console.log(`Respaldo generado: ${outputPath}`);
  console.log("Registros por tabla:", counts);
}

runBackup().catch((err) => {
  console.error("Error al generar respaldo:", err);
  process.exit(1);
});
