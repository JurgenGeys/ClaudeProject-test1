import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Same as drizzle.config.ts: existing environment variables win over .env.local.
if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

// Database tests need a real PostgreSQL (local Supabase); run them with `pnpm test:db`.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.db.test.{ts,tsx}"],
    // The files run side by side on one database. A test must therefore only look at its own
    // rows: most run in a transaction that is rolled back, and the race tests commit their rows
    // and remove them afterwards. A test that counts over a whole table uses a repeatable read
    // transaction (see the count test in `src/db/task-overview.db.test.ts`).
  },
});
