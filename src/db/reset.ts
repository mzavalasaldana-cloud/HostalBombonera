import { config } from "dotenv";
import path from "node:path";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { runSeed } from "./seed";

config({ path: ".env.local" });
config({ path: ".env" });

export async function resetDatabase(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL no está configurada.");
  }

  const client = postgres(databaseUrl, { max: 1, prepare: false });

  try {
    await client.unsafe("DROP SCHEMA IF EXISTS public CASCADE;");
    await client.unsafe("CREATE SCHEMA public;");
    await client.unsafe("DROP SCHEMA IF EXISTS drizzle CASCADE;");

    const db = drizzle(client);
    await migrate(db, {
      migrationsFolder: path.resolve(process.cwd(), "drizzle"),
    });
    console.log("Esquema reiniciado y migraciones aplicadas.");
  } finally {
    await client.end();
  }

  await runSeed();
}

const isMain =
  typeof process !== "undefined" &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith("reset.ts");

if (isMain) {
  resetDatabase().catch((err) => {
    console.error("Error al reiniciar la base de datos:", err);
    process.exit(1);
  });
}
