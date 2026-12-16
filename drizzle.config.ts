import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

import { resolveDatabaseCredentials } from "./src/db/database-ssl.ts";

// drizzle-kit does not read .env.local itself. Existing environment variables win.
if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

// `generate` only compares the schema with earlier migrations and needs no database.
const needsDatabase = !process.argv.includes("generate");
const url = process.env.DATABASE_URL;

if (needsDatabase && !url) {
  throw new Error(
    "DATABASE_URL is not set. Copy .env.example to .env.local and fill in the connection string.",
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  // Only manage `public`. The `auth` schema belongs to Supabase Auth (profiles only
  // references `auth.users`), so drizzle-kit must never create or change it.
  schemaFilter: ["public"],
  // A non-local database is verified against the built-in Supabase CA (ADR-0006); drizzle-kit
  // takes TLS options only next to separate host and user fields, so the URL is split.
  // Throws for a non-local database whose URL disables TLS.
  ...(url ? { dbCredentials: resolveDatabaseCredentials(url) } : {}),
});
