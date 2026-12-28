import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  deriveRoutes,
  deriveServerActions,
  findInlineServerActions,
} from "../../e2e/support/app-structure";
import { ACTIONS, ROUTES, STATES } from "../../e2e/support/authorization-matrix";

/**
 * The authorization matrix (`e2e/support/authorization-matrix.ts`) must list every page, route
 * handler and Server Action of the application, and must agree with the route group each file is
 * in. This test derives the lists from the file tree, so a new route or action that nobody
 * classified fails here (and `e2e/authorization-matrix.spec.ts` then walks through the matrix).
 */
const SRC_DIR = join(process.cwd(), "src");
const found = deriveRoutes(join(SRC_DIR, "app"));
const actions = deriveServerActions(SRC_DIR);

describe("the matrix lists every page and route handler", () => {
  it("finds a plausible number of routes (the derivation itself works)", () => {
    expect(found.length).toBeGreaterThanOrEqual(20);
    expect(found.map((route) => route.pattern)).toEqual(
      expect.arrayContaining(["/tasks/[number]", "/my-tasks", "/tasks/export/download", "/"]),
    );
  });

  it("has an entry for every route in the file tree", () => {
    const missing = found.filter(
      (route) => !ROUTES.some((entry) => entry.pattern === route.pattern),
    );
    expect(
      missing.map((route) => route.file),
      "add these routes to ROUTES in e2e/support/authorization-matrix.ts",
    ).toEqual([]);
  });

  it("has no entry for a route that does not exist", () => {
    const unknown = ROUTES.filter(
      (entry) => !found.some((route) => route.pattern === entry.pattern),
    );
    expect(unknown.map((entry) => entry.pattern)).toEqual([]);
  });

  it("lists every route once", () => {
    const patterns = ROUTES.map((entry) => entry.pattern);
    expect(new Set(patterns).size).toBe(patterns.length);
  });

  it("has an expectation for every state of every route", () => {
    for (const entry of ROUTES) {
      expect(Object.keys(entry.outcomes).sort(), entry.pattern).toEqual([...STATES].sort());
    }
  });

  it("agrees with the route group of the file and with its kind", () => {
    for (const route of found) {
      const entry = ROUTES.find((candidate) => candidate.pattern === route.pattern)!;
      expect(entry.kind, route.pattern).toBe(route.kind);
      if (route.group) {
        // A file in a role-bound group may not be classified as public or as the other role.
        expect(entry.access, route.pattern).toBe(route.group);
      } else {
        expect(entry.access, route.pattern).not.toBe("technician");
      }
    }
  });

  it("refuses the other role on every role-bound page, and nobody else gets in", () => {
    for (const entry of ROUTES.filter(
      (route) => route.access !== "public" && route.kind === "page",
    )) {
      const other = entry.access === "backoffice" ? "technician" : "backoffice";
      // The invoicing does not tell a technician that a page exists (US-62 AC-6).
      const refusal = entry.pattern.startsWith("/invoicing") ? "not-found" : "not-for-you";
      expect(entry.outcomes[other].type, `${entry.pattern} for ${other}`).toBe(refusal);
      expect(entry.outcomes[entry.access as "backoffice" | "technician"].type).toBe("page");
      for (const state of [
        "anonymous",
        "disabled",
        "invited",
        "reset-pending",
        "reset-expired",
      ] as const) {
        expect(entry.outcomes[state].type, `${entry.pattern} for ${state}`).toBe("redirect");
      }
    }
  });
});

describe("the matrix lists every Server Action", () => {
  it("finds the actions (the derivation itself works)", () => {
    const keys = actions.map((action) => action.key);
    expect(keys).toEqual(
      expect.arrayContaining([
        "app/(backoffice)/tasks/cancel-actions.ts#cancelTask",
        "app/(backoffice)/tasks/invoice-actions.ts#markInvoiced",
        "app/(technician)/my-tasks/actions.ts#pickUpTask",
      ]),
    );
    expect(actions.length).toBeGreaterThanOrEqual(23);
  });

  it("has an entry for every exported function of every 'use server' file", () => {
    const missing = actions.filter((action) => !ACTIONS.some((entry) => entry.key === action.key));
    expect(
      missing.map((action) => action.key),
      "add these actions to ACTIONS in e2e/support/authorization-matrix.ts",
    ).toEqual([]);
  });

  it("has no Server Action written inside a component or function (the matrix could not list it)", () => {
    expect(findInlineServerActions(SRC_DIR)).toEqual([]);
  });

  it("notices an indented 'use server' in a file that is not a test", () => {
    const dir = mkdtempSync(join(tmpdir(), "inline-action-"));
    try {
      mkdirSync(join(dir, "app"));
      writeFileSync(
        join(dir, "app", "form.tsx"),
        'export function Form() {\n  async function save() {\n    "use server";\n  }\n}\n',
      );
      writeFileSync(
        join(dir, "app", "form.test.tsx"),
        'async function save() {\n  "use server";\n}\n',
      );
      writeFileSync(
        join(dir, "app", "actions.ts"),
        '"use server";\n\nexport async function a() {}\n',
      );
      expect(findInlineServerActions(dir)).toEqual(["app/form.tsx"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("has no entry for an action that does not exist", () => {
    const unknown = ACTIONS.filter((entry) => !actions.some((action) => action.key === entry.key));
    expect(unknown.map((entry) => entry.key)).toEqual([]);
  });

  it("has an expectation for every state of every action", () => {
    for (const entry of ACTIONS) {
      expect(Object.keys(entry.outcomes).sort(), entry.key).toEqual([...STATES].sort());
    }
  });

  it("refuses every other role for the actions of a role-bound group", () => {
    for (const entry of ACTIONS) {
      const folder = /^app\/\((backoffice|invoicing|technician)\)\//.exec(entry.key)?.[1];
      // The invoicing is a route group of its own for the back office.
      const group = folder === "invoicing" ? "backoffice" : folder;
      if (!group) {
        expect(entry.access, entry.key).not.toMatch(/^(backoffice|technician)$/);
        continue;
      }
      expect(entry.access, entry.key).toBe(group);
      const own = group as "backoffice" | "technician";
      const other = own === "backoffice" ? "technician" : "backoffice";
      expect(entry.outcomes[other], `${entry.key} for ${other}`).toMatchObject({
        type: "refused",
        message: "Je hebt geen toegang om dit te doen.",
      });
      expect(entry.outcomes[own].type, entry.key).toBe("gate-passed");
      expect(entry.outcomes.anonymous.type, entry.key).toBe("proxy-login");
      // A recovery session may only be used to choose a password, not for any other action.
      for (const state of ["invited", "reset-pending", "reset-expired", "disabled"] as const) {
        expect(entry.outcomes[state].type, `${entry.key} for ${state}`).toBe("refused");
      }
    }
  });
});
