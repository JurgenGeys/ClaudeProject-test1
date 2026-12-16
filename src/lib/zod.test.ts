import { describe, expect, it } from "vitest";

import { z } from "./zod";

// That nothing else imports zod directly is enforced by ESLint (`no-restricted-imports` in eslint.config.mjs).
describe("zod without JIT", () => {
  it("switches the JIT compiler off, so no `new Function` probe violates the CSP", () => {
    expect(z.core.globalConfig.jitless).toBe(true);
  });

  it("still validates", () => {
    const schema = z.object({ name: z.string().min(1), age: z.number().int() });
    expect(schema.safeParse({ name: "Eva", age: 3 }).success).toBe(true);
    expect(schema.safeParse({ name: "", age: 3.5 }).success).toBe(false);
  });
});
