import postgres from "postgres";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";

export type Database = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __pgClient?: postgres.Sql;
  __drizzleDb?: Database;
};

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL no está configurada. Revisa tu archivo .env.local o variables de entorno."
    );
  }
  return url;
}

export function createPgClient(connectionString = getDatabaseUrl()): postgres.Sql {
  return postgres(connectionString, {
    prepare: false,
    max: process.env.NODE_ENV === "production" ? 5 : 10,
  });
}

export function getDb(): Database {
  if (globalForDb.__drizzleDb) {
    return globalForDb.__drizzleDb;
  }
  const client = globalForDb.__pgClient ?? createPgClient();
  const db = drizzle(client, { schema });
  if (process.env.NODE_ENV !== "production") {
    globalForDb.__pgClient = client;
    globalForDb.__drizzleDb = db;
  }
  return db;
}

export const db: Database = new Proxy({} as Database, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export { schema };
