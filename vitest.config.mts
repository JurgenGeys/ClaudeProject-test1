import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.mts"],
    // Database tests need a real database; they run via `pnpm test:db`. Volume tests need the
    // volume seed on top of that; they run via `pnpm test:volume`.
    exclude: [
      ...configDefaults.exclude,
      "src/**/*.db.test.{ts,tsx}",
      "src/**/*.volume.test.{ts,tsx}",
    ],
    // Only measured with `pnpm test:coverage` (CI); `pnpm test` stays fast.
    coverage: {
      provider: "v8",
      include: ["src/**", "scripts/**"],
      exclude: ["**/*.test.{ts,tsx,mts}", "**/*.d.ts"],
      reporter: ["text-summary", "html", "json-summary"],
      // Measured on 2026-12-06: statements 86.62, branches 85.65, functions 87.76, lines 86.43.
      // The floor sits just under that, so coverage cannot drop unnoticed. Raise it when
      // coverage rises; never lower it to make a build pass.
      thresholds: {
        statements: 85,
        branches: 84,
        functions: 86,
        lines: 85,
      },
    },
  },
});
