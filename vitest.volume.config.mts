import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Same as vitest.db.config.mts: existing environment variables win over .env.local.
if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

// Volume tests need a real PostgreSQL that holds the volume seed (`pnpm volume:seed`); run them
// with `pnpm test:volume`. They are not part of `pnpm test` or `pnpm test:db`.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.volume.test.{ts,tsx}"],
    // EXPLAIN ANALYZE of dozens of queries, each run a few times, on 250 000 tasks.
    testTimeout: 120_000,
    hookTimeout: 120_000,
    // One file at a time: the timings must not compete with each other.
    fileParallelism: false,
  },
});
