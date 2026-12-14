import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

import { z } from "./zod";

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) {
      return sourceFiles(path);
    }
    return /\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("zod without JIT", () => {
  it("switches the JIT compiler off, so no `new Function` probe violates the CSP", () => {
    expect(z.core.globalConfig.jitless).toBe(true);
  });

  it("still validates", () => {
    const schema = z.object({ name: z.string().min(1), age: z.number().int() });
    expect(schema.safeParse({ name: "Eva", age: 3 }).success).toBe(true);
    expect(schema.safeParse({ name: "", age: 3.5 }).success).toBe(false);
  });

  it("is the only place that imports zod at runtime (production code uses ./zod)", () => {
    const root = join(__dirname, "..");
    const offenders = sourceFiles(root)
      .filter((file) => relative(root, file) !== join("lib", "zod.ts"))
      .filter((file) =>
        /^import (?!type )[^;]*from "zod(\/[^"]*)?";/m.test(readFileSync(file, "utf8")),
      )
      .map((file) => relative(root, file));
    expect(offenders).toEqual([]);
  });
});
