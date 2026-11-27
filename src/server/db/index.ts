import "server-only";

import { sql } from "drizzle-orm";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";
import { env } from "@/server/config/env";
import * as schema from "./schema";

export type AppDatabase = PostgresJsDatabase<typeof schema>;

type GlobalDbCache = {
  __pgClient?: Sql;
  __drizzleDb?: AppDatabase;
};

const globalForDb = globalThis as unknown as GlobalDbCache;

function shouldRequireSsl(databaseUrl: string): boolean {
  const lower = databaseUrl.toLowerCase();
  if (lower.includes("sslmode=disable")) return false;
  if (lower.includes("sslmode=require")) return true;
  return (
    lower.includes("neon.tech") ||
    lower.includes("supabase.co") ||
    lower.includes("supabase.com")
  );
}

export function getDb(): AppDatabase {
  if (globalForDb.__drizzleDb) {
    return globalForDb.__drizzleDb;
  }

  if (!env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not configured. Open .env.local and paste your Neon or Supabase PostgreSQL connection string."
    );
  }

  // `prepare: false` keeps compatibility with Supabase / Neon transaction poolers.
  const client =
    globalForDb.__pgClient ??
    postgres(env.DATABASE_URL, {
      prepare: false,
      max: 10,
      ...(shouldRequireSsl(env.DATABASE_URL) ? { ssl: "require" } : {}),
    });

  const db = drizzle(client, { schema });

  // Cache singleton pool across both dev HMR and warm production server workers.
  globalForDb.__pgClient = client;
  globalForDb.__drizzleDb = db;

  return db;
}

export async function pingDb(): Promise<boolean> {
  const db = getDb();
  await db.execute(sql`select 1`);
  return true;
}

export { schema };
