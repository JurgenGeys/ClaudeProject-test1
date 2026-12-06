import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");

describe("seed-backoffice under plain Node", () => {
  // The deploy workflow runs the script with plain Node (type stripping, no bundler), where
  // extensionless imports, `@/` aliases and `server-only` do not resolve. Importing must succeed
  // without a database and must not run the main code.
  it("loads with its whole import chain and does nothing on import", { timeout: 30_000 }, () => {
    const output = execFileSync(
      process.execPath,
      [
        "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
        "--input-type=module",
        "-e",
        "await import('./scripts/seed-backoffice.mts')",
      ],
      { cwd: root, encoding: "utf8", timeout: 30_000 },
    );
    expect(output).toBe("");
  });
});
