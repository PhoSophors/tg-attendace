import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Load .env.local first (Next.js / Neon CLI convention), then fall back to .env.
config({ path: ".env.local" });
config({ path: ".env" });

// Per Neon best practices, Drizzle Kit migrations use the direct (unpooled) connection string.
const migrationUrl =
  process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "";

export default defineConfig({
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: migrationUrl,
  },
  strict: true,
  verbose: true,
});
