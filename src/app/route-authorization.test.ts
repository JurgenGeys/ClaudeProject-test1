import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

/**
 * A layout does not protect the page below it (Next.js docs: it does not re-render on
 * navigation and does not stop the page from rendering), so every page and route handler in
 * a role-bound route group must check the role itself (ADR-0002, rule 3).
 */
const GROUPS = ["(backoffice)", "(invoicing)", "(technician)"];
const APP_DIR = join(process.cwd(), "src", "app");
const CHECKS = /\b(checkRoleAccess|requireRole|requireInvoicingAccess)\s*\(/;
/** An invoicing page must not tell a technician that it exists (US-62 AC-6). */
const INVOICING_PAGE_CHECK = /await requireInvoicingAccess\(\)/;

function filesIn(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? filesIn(path) : [path];
  });
}

const guarded = GROUPS.flatMap((group) => filesIn(join(APP_DIR, group))).filter((file) =>
  /(^|[\\/])(page|route)\.tsx?$/.test(file),
);

describe("authorization per page and route handler", () => {
  it("finds the pages of the route groups", () => {
    const names = guarded.map((file) => relative(APP_DIR, file).replaceAll("\\", "/"));
    expect(names).toContain("(backoffice)/tasks/page.tsx");
    expect(names).toContain("(backoffice)/technicians/page.tsx");
    expect(names).toContain("(technician)/my-tasks/page.tsx");
    expect(names).toContain("(invoicing)/invoicing/prices/page.tsx");
  });

  it.each(guarded.map((file) => [relative(APP_DIR, file).replaceAll("\\", "/"), file]))(
    "%s checks the role itself",
    (_name, file) => {
      expect(readFileSync(file, "utf8")).toMatch(CHECKS);
    },
  );

  const invoicingPages = guarded
    .map((file) => [relative(APP_DIR, file).replaceAll("\\", "/"), file])
    .filter(([name]) => name.startsWith("(invoicing)/") && name.endsWith("page.tsx"));

  it.each(invoicingPages)("%s answers another role with 'niet gevonden'", (_name, file) => {
    expect(readFileSync(file, "utf8")).toMatch(INVOICING_PAGE_CHECK);
  });
});

/**
 * The same for Server Actions: they are public endpoints that anybody can post to, so every
 * exported function of a "use server" file (any name) must start with an authorization check of its own.
 * - In the two role-bound route groups that is `requireRole`.
 * - Outside them, every such file is listed here with the check it uses and why, so a new
 *   file cannot be added without somebody deciding what protects it.
 */
const SRC_DIR = join(process.cwd(), "src");

const OTHER_ACTIONS: Record<string, { check: RegExp; why: string }> = {
  "app/login/actions.ts": {
    check: /signInWithPassword\(/,
    why: "public by design: it is the sign-in; the password and the profile are checked in it",
  },
  "app/auth/actions.ts": {
    check: /signOut\(/,
    why: "everybody, also a deactivated or pending user, must be able to sign out",
  },
  "app/forgot-password/actions.ts": {
    check: /resetPasswordForEmail\(/,
    why: "public by design: anybody may ask for a mail; the answer never depends on the address, and the mail only goes to an active profile",
  },
  "app/auth/confirm/actions.ts": {
    check: /verifyOtp\(/,
    why: "the one-time token of the invitation link is the credential",
  },
  "app/set-password/actions.ts": {
    check: /getAuthState\(/,
    why: "only a session in the state `password-pending` or `reset-pending` may choose a password; cancelling a reset reads the same state",
  },
};

/**
 * The `"use server"` directive as a statement: at the start of a line (also indented) or right after
 * `{` or `;` (inline in a function body). A mention in a comment or a string does not match.
 */
const USE_SERVER_DIRECTIVE = /(^|[{;])[ \t]*["']use server["']/gm;

/** All directive statements in a source text (a fresh regex each time: a global regex keeps its `lastIndex`). */
function directivesIn(source: string): RegExpMatchArray[] {
  return [...source.matchAll(new RegExp(USE_SERVER_DIRECTIVE))];
}

/**
 * Every non-test source file below `dir` that contains the directive anywhere: at the top, indented, or
 * inline in a function. A file such as `cancel-actions.ts` is just as public as `actions.ts`, and so is an
 * action in `src/lib` (audit finding L1, issue #111).
 */
function findUseServerFiles(dir: string): string[] {
  return filesIn(dir)
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .filter((file) => directivesIn(readFileSync(file, "utf8")).length > 0);
}

/**
 * What is wrong with the shape of a "use server" file, as readable messages (empty = fine):
 * - the directive must be the very first statement; an indented or inline one is a second directive
 *   (or a function-level action) that the per-function checks below do not see;
 * - re-exports and export lists (`export { x } from "…"`, `export * from "…"`, `export { x }`) make a
 *   function public without this test seeing its body, so every action is declared in place as
 *   `export async function`. `export type` is erased at build time and is fine.
 */
function useServerProblems(source: string): string[] {
  const problems: string[] = [];
  if (!/^["']use server["'];?/.test(source)) {
    problems.push("the directive is not the first statement of the file");
  }
  const directives = directivesIn(source);
  if (directives.length > 1 || (directives.length === 1 && !/^["']use server["']/.test(source))) {
    problems.push("the directive also appears indented or inline in a function");
  }
  if (/^export\s+(?!type\b)(\*|\{)/m.test(source)) {
    problems.push(
      "re-exports and export lists are not allowed: declare each action as `export async function` in this file",
    );
  }
  return problems;
}

const actionFiles = findUseServerFiles(SRC_DIR).map((file) => ({
  file,
  name: relative(SRC_DIR, file).replaceAll("\\", "/"),
}));

/** The exported functions of a "use server" file with their bodies (up to the next export). */
function exportedFunctions(source: string): { name: string; body: string }[] {
  const parts = source.split(/^export async function /m).slice(1);
  return parts.map((part) => ({ name: /^(\w+)/.exec(part)![1], body: part }));
}

/**
 * Returns the first thing that happens before the role check in an action, or null when the
 * check comes first. "Before" means: any `await` other than the check itself, any read of
 * `formData`, and any use of `getDb`, `cookies` or `headers`.
 *
 * Limitation: this is a textual check, not a data-flow analysis. It does not see work that is
 * hidden in a helper called before the check, nor a check that sits in a branch and is not
 * always reached. The tests per action (unauthorized caller gets an error and nothing is
 * written) cover that; this only guards the common mistake of reading or writing first.
 */
function workBeforeCheck(body: string): string | null {
  const match = CHECKS.exec(body);
  if (!match) return "no check";
  const before = body.slice(0, match.index).replace(/\bawait\s+$/, "");
  const work = /\bawait\b|\bformData\s*\.|\bgetDb\s*\(|\bcookies\s*\(|\bheaders\s*\(/.exec(before);
  return work ? work[0] : null;
}

describe("authorization per Server Action", () => {
  it("finds the action files of the app", () => {
    const names = actionFiles.map((entry) => entry.name);
    expect(names).toContain("app/(backoffice)/technicians/actions.ts");
    expect(names).toContain("app/set-password/actions.ts");
    expect(names).toContain("app/auth/confirm/actions.ts");
    expect(names).toContain("app/forgot-password/actions.ts");
    // Files that do not end in plain `actions.ts` must be found too (audit finding L1).
    expect(names).toContain("app/(backoffice)/tasks/cancel-actions.ts");
    expect(names).toContain("app/(backoffice)/tasks/invoice-actions.ts");
  });

  it.each(actionFiles.map(({ file, name }) => [name, file]))(
    "%s only exports async functions that check who is calling",
    (name, file) => {
      const source = readFileSync(file, "utf8");
      // A "use server" file turns every export into a public endpoint; anything but an async function would be a mistake.
      expect(source, "needs 'use server'").toMatch(/^"use server";/);
      expect(useServerProblems(source), `${name} has an unchecked export or directive`).toEqual([]);
      expect(source).not.toMatch(/^export (const|let|var|default|function)\b/m);

      const functions = exportedFunctions(source);
      expect(functions.length).toBeGreaterThan(0);

      const inGroup = GROUPS.some((group) => name.startsWith(`app/${group}/`));
      const check = inGroup ? CHECKS : OTHER_ACTIONS[name]?.check;
      expect(
        check,
        `${name} is not in a role-bound route group: list it in OTHER_ACTIONS`,
      ).toBeDefined();
      for (const { name: functionName, body } of functions) {
        expect(body, `${functionName} must check who is calling`).toMatch(check!);
        if (inGroup) {
          expect(
            workBeforeCheck(body),
            `${functionName} must check the role before it reads the input or touches the database`,
          ).toBeNull();
        }
      }
    },
  );

  it("has a reason for every file in OTHER_ACTIONS that exists", () => {
    for (const [name, { why }] of Object.entries(OTHER_ACTIONS)) {
      expect(why.length).toBeGreaterThan(10);
      expect(actionFiles.map((entry) => entry.name)).toContain(name);
    }
  });
});

describe("finding and judging use-server files", () => {
  const dir = mkdtempSync(join(tmpdir(), "use-server-guard-"));
  const write = (name: string, content: string) => {
    const path = join(dir, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
    return path;
  };

  const top = write("lib/top.ts", '"use server";\n\nexport async function a() {}\n');
  const indented = write("lib/indented.ts", 'export const x = 1;\n  "use server";\n');
  const inline = write(
    "lib/inline.ts",
    'export async function b() {\n  async function c() { "use server"; }\n}\n',
  );
  const nested = write("deep/er/nested.tsx", "'use server'\nexport async function d() {}\n");
  write("lib/comment.ts", '// the "use server" directive is explained here\nexport const y = 1;\n');
  write("lib/other.ts", "export const z = 1;\n");
  write("lib/top.test.ts", '"use server";\n');

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("finds the directive at the top, indented, inline and in a nested folder, but not in tests or comments", () => {
    expect(findUseServerFiles(dir).sort()).toEqual([indented, inline, nested, top].sort());
  });

  it("accepts a plain action file", () => {
    expect(useServerProblems(readFileSync(top, "utf8"))).toEqual([]);
  });

  it("fails on an indented directive", () => {
    expect(useServerProblems(readFileSync(indented, "utf8")).join(" ")).toMatch(/not the first/);
  });

  it("fails on an inline directive in a function", () => {
    expect(useServerProblems(readFileSync(inline, "utf8")).join(" ")).toMatch(/indented or inline/);
  });

  it("fails on a second directive in a file that starts with one", () => {
    const source = '"use server";\nexport async function e() {\n  "use server";\n}\n';
    expect(useServerProblems(source).join(" ")).toMatch(/indented or inline/);
  });

  it.each([
    ['export { helper } from "./helper";'],
    ['export * from "./helper";'],
    ['export * as helpers from "./helper";'],
    ["async function f() {}\nexport { f };"],
  ])("fails on a re-export or export list: %s", (line) => {
    expect(useServerProblems(`"use server";\n${line}\n`).join(" ")).toMatch(/re-exports/);
  });

  it("allows `export type`", () => {
    const source =
      '"use server";\nexport type State = { ok: boolean };\nexport type { X } from "./x";\n';
    expect(useServerProblems(source)).toEqual([]);
  });
});

/** The body of a route handler (`export async function GET(...) {...}`), up to the next export. */
function routeHandlers(source: string): { name: string; body: string }[] {
  const parts = source.split(/^export async function /m).slice(1);
  return parts
    .map((part) => ({ name: /^(\w+)/.exec(part)?.[1] ?? "", body: part.split(/^export /m)[0] }))
    .filter(({ name }) => /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/.test(name));
}

describe("order of the steps in a route handler", () => {
  const routes = guarded.filter((file) => /(^|[\\/])route\.tsx?$/.test(file));

  it("finds the export route", () => {
    expect(routes.map((file) => relative(APP_DIR, file).replaceAll("\\", "/"))).toContain(
      "(backoffice)/tasks/export/download/route.ts",
    );
  });

  it.each(routes.map((file) => [relative(APP_DIR, file).replaceAll("\\", "/"), file]))(
    "%s checks the role before it reads the request or the database",
    (_name, file) => {
      const handlers = routeHandlers(readFileSync(file, "utf8"));
      expect(handlers.length).toBeGreaterThan(0);
      for (const { name, body } of handlers) {
        expect(workBeforeCheck(body), `${name} must check the role first`).toBeNull();
      }
    },
  );
});

describe("workBeforeCheck", () => {
  it("accepts an action that checks first", () => {
    const body =
      'save(prev: State, formData: FormData) {\n  try {\n    await requireRole("backoffice");\n    formData.get("a");\n  }';
    expect(workBeforeCheck(body)).toBeNull();
  });

  it.each([
    [
      "reads the form first",
      'save(formData: FormData) {\n  const a = formData.get("a");\n  await requireRole("backoffice");',
    ],
    [
      "touches the database first",
      'save() {\n  const db = getDb();\n  await requireRole("backoffice");',
    ],
    [
      "awaits something else first",
      'save() {\n  await other();\n  await requireRole("backoffice");',
    ],
  ])("rejects an action that %s", (_name, body) => {
    expect(workBeforeCheck(body)).not.toBeNull();
  });
});
