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
    // That goes for shared IP addresses and time windows too: the limiter counts `auth_attempts`
    // per e-mail address OR per IP address over the whole table, and its 24-hour clean-up is
    // table-wide. So every file that commits rows there has its own IP range (documentation ranges
    // RFC 5737: `attempt-limiter.db.test.ts` 192.0.2.0/24, `login-blocks.db.test.ts`
    // 198.51.100.0/24; 203.0.113.0/24 is left for `rls.db.test.ts`, which rolls back) and the same
    // moment T0, so none of them deletes or counts the rows of another.
  },
});
