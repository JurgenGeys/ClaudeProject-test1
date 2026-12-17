import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

import { AUDIT_ACTIONS } from "./events";

/**
 * Guard for ADR-0007: every Server Action and every route handler writes to the audit log, or is
 * on the list of exceptions below with a motivation. A new action that forgets the log would
 * silently leave a hole in the trace, so this test fails when an exported function of a
 * `"use server"` file, or a `GET`/`POST`/`PUT`/`PATCH`/`DELETE` of a `route.ts`, contains no call
 * of `recordAuditEvent`, `recordAuditEvents` or `tryRecordAuditEvent`.
 *
 * `recordAccessDenied` alone is not enough: it only notes a refused caller, not what an allowed
 * caller did. It reads the source text, so it is a safety net and not a proof: it cannot see a
 * call that sits in a helper function (the call has to be in the exported function itself), and
 * it cannot tell whether the call is on the right path. The action tests prove the behaviour.
 * Test files are not checked.
 *
 * Adding an exception needs a good reason and the approval of Jurgen (ADR-0007).
 */

type Exception = { file: string; name: string; motivation: string };

export const EXCEPTIONS: Exception[] = [
  {
    file: "src/app/(backoffice)/customers/actions.ts",
    name: "searchCustomers",
    motivation:
      "Only reads (autocomplete while typing in the task form): it changes nothing and fires on " +
      "every key press, so a success event would drown the log. A refused caller is still noted " +
      "as access_denied.",
  },
  {
    file: "src/app/(technician)/my-tasks/actions.ts",
    name: "pickUpTask",
    motivation:
      "Picking up a task is not in the event list of ADR-0007 (an own, small step of the " +
      "technician with no effect on invoicing or on data of customers). A refused caller is " +
      "still noted as access_denied.",
  },
  {
    file: "src/app/auth/actions.ts",
    name: "signOut",
    motivation:
      "Signing out changes no data and is allowed for everybody, also without a session; the " +
      "ADR lists no event for it.",
  },
  {
    file: "src/app/set-password/actions.ts",
    name: "cancelPasswordReset",
    motivation:
      "Leaving the screen 'wachtwoord instellen' changes nothing of value (it only ends a " +
      "restricted session and removes its own row); the ADR lists no event for it.",
  },
  {
    file: "src/app/auth/inactive/route.ts",
    name: "GET",
    motivation:
      "Only ends the local session of a deactivated user and redirects; the refusal itself is " +
      "noted at the sign-in (login_refused_inactive). Anybody can call it, so an event would " +
      "let the log be flooded.",
  },
  {
    file: "src/app/auth/clear-session/route.ts",
    name: "GET",
    motivation:
      "Only removes the session cookies of the caller and redirects; nothing is changed or read. " +
      "Anybody can call it, so an event would let the log be flooded.",
  },
  {
    file: "src/app/auth/reset-expired/route.ts",
    name: "GET",
    motivation:
      "Only ends an expired recovery session and redirects; nothing of value changes. Anybody " +
      "can call it, so an event would let the log be flooded.",
  },
  {
    file: "src/app/auth/invite-expired/route.ts",
    name: "GET",
    motivation:
      "Only ends an expired invitation session and redirects; nothing of value changes. Anybody " +
      "can call it, so an event would let the log be flooded.",
  },
];

const ROOT = process.cwd();
const WRITERS = /\b(recordAuditEvents?|tryRecordAuditEvent)\s*\(/;
const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

function filesIn(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? filesIn(path) : [path];
  });
}

function isApplicationCode(path: string): boolean {
  return /\.(ts|tsx|mts|js|mjs)$/.test(path) && !/\.(test|spec)\.|\.d\.ts$/.test(path);
}

/** Leaves out comments, so a sentence that names a function is not seen as a call. */
function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:'"`])\/\/.*$/gm, "$1");
}

/**
 * The start and end of the body of `function name(...)` in comment-free code, or `null`. Braces are
 * matched by counting, which is enough for this code base.
 */
function functionBody(code: string, name: string): { start: number; end: number } | null {
  const declaration = new RegExp(`function\\s+${name}\\s*\\(`).exec(code);
  if (!declaration) {
    return null;
  }
  let index = declaration.index + declaration[0].length;
  for (let parens = 1; parens > 0 && index < code.length; index++) {
    parens += code[index] === "(" ? 1 : code[index] === ")" ? -1 : 0;
  }
  let angles = 0;
  for (; index < code.length; index++) {
    const char = code[index];
    if (char === "<") angles++;
    else if (char === ">" && code[index - 1] !== "=") angles--;
    else if (char === "{" && angles <= 0) break;
  }
  const start = index;
  for (let braces = 0; index < code.length; index++) {
    braces += code[index] === "{" ? 1 : code[index] === "}" ? -1 : 0;
    if (braces === 0) {
      return { start, end: index };
    }
  }
  return null;
}

const USE_SERVER_DIRECTIVE = /(^|[{;])[ \t]*["']use server["']/m;

/** The names of the exported functions of a file, in comment-free code. */
function exportedFunctions(code: string): string[] {
  return [...code.matchAll(/\bexport\s+(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(/g)].map(
    (match) => match[1]!,
  );
}

/** Which functions of this file have to write to the log: actions of a "use server" file, HTTP methods of a route. */
export function entryPointsOf(file: string, source: string): string[] {
  const code = withoutComments(source);
  if (/(^|\/)route\.tsx?$/.test(file)) {
    return exportedFunctions(code).filter((name) => HTTP_METHODS.includes(name));
  }
  if (USE_SERVER_DIRECTIVE.test(code)) {
    return exportedFunctions(code);
  }
  return [];
}

/** The entry points of one file that neither write to the log nor have an exception. */
export function findUnloggedEntryPoints(
  file: string,
  source: string,
  exceptions: Exception[] = EXCEPTIONS,
): string[] {
  const code = withoutComments(source);
  return entryPointsOf(file, source).flatMap((name) => {
    if (exceptions.some((exception) => exception.file === file && exception.name === name)) {
      return [];
    }
    const body = functionBody(code, name);
    if (!body) {
      return [`${file}: cannot find the body of ${name}()`];
    }
    return WRITERS.test(code.slice(body.start, body.end))
      ? []
      : [`${file}: ${name}() does not write to the audit log`];
  });
}

/** How often a function is called in comment-free code. */
function callsOf(code: string, name: string): number {
  return [...code.matchAll(new RegExp(`\\b${name}\\s*\\(`, "g"))].length;
}

const files = filesIn(join(ROOT, "src")).filter(isApplicationCode);
const sources = files.map((path) => ({
  file: relative(ROOT, path).replaceAll("\\", "/"),
  source: readFileSync(path, "utf8"),
}));
const entryFiles = sources.filter(({ file, source }) => entryPointsOf(file, source).length > 0);

describe("every Server Action and route handler writes to the audit log (ADR-0007)", () => {
  it("finds the actions and route handlers (the scan itself works)", () => {
    expect(entryFiles.map(({ file }) => file)).toEqual(
      expect.arrayContaining([
        "src/app/login/actions.ts",
        "src/app/forgot-password/actions.ts",
        "src/app/auth/confirm/actions.ts",
        "src/app/set-password/actions.ts",
        "src/app/(backoffice)/tasks/actions.ts",
        "src/app/(backoffice)/tasks/cancel-actions.ts",
        "src/app/(backoffice)/tasks/invoice-actions.ts",
        "src/app/(backoffice)/customers/actions.ts",
        "src/app/(backoffice)/technicians/actions.ts",
        "src/app/(technician)/my-tasks/actions.ts",
        "src/app/(backoffice)/tasks/export/download/route.ts",
        "src/app/auth/inactive/route.ts",
      ]),
    );
    const all = entryFiles.flatMap(({ file, source }) => entryPointsOf(file, source));
    expect(all.length).toBeGreaterThan(25);
  });

  it("finds no action or route handler that skips the log", () => {
    const problems = entryFiles.flatMap(({ file, source }) =>
      findUnloggedEntryPoints(file, source),
    );
    expect(
      problems,
      "write the event in the action itself (src/lib/audit, ADR-0007), or ask Jurgen for an exception",
    ).toEqual([]);
  });

  it("keeps the exceptions honest: each one exists, has a motivation and is not logging anyway", () => {
    for (const exception of EXCEPTIONS) {
      const found = sources.find(({ file }) => file === exception.file);
      expect(found, `${exception.file} no longer exists: remove the exception`).toBeDefined();
      expect(
        entryPointsOf(found!.file, found!.source),
        `${exception.file} has no entry point ${exception.name}: remove the exception`,
      ).toContain(exception.name);
      expect(exception.motivation.length).toBeGreaterThan(40);
      const body = functionBody(withoutComments(found!.source), exception.name)!;
      expect(
        WRITERS.test(withoutComments(found!.source).slice(body.start, body.end)),
        `${exception.name} writes to the log now: remove the exception`,
      ).toBe(false);
    }
  });

  it("notes a refused role wherever a role is required: one access_denied per requireRole", () => {
    for (const { file, source } of entryFiles) {
      const code = withoutComments(source);
      expect(
        callsOf(code, "recordAccessDenied"),
        `${file}: every requireRole(...) needs a recordAccessDenied(...) in its catch`,
      ).toBe(callsOf(code, "requireRole"));
    }
  });
});

describe("every event of the log is used, and described", () => {
  const adr = readFileSync(join(ROOT, "docs/adr/0007-auditlogboek.md"), "utf8");
  const readme = readFileSync(join(ROOT, "README.md"), "utf8");
  const production = sources.filter(
    ({ file }) => !file.startsWith("src/lib/audit/events.ts") && !file.startsWith("src/db/"),
  );

  it.each(AUDIT_ACTIONS.map((action) => [action]))(
    "%s is written by application code, and is in the ADR and the README",
    (action) => {
      const used = production.some(({ source }) =>
        new RegExp(`["']${action}["']`).test(withoutComments(source)),
      );
      expect(used, `${action} is never written: remove it or write it`).toBe(true);
      expect(adr, `${action} is not in ADR-0007`).toContain(action);
      expect(readme, `${action} is not in the README ("Het auditlogboek raadplegen")`).toContain(
        action,
      );
    },
  );
});

describe("the scan itself", () => {
  const ACTION_FILE = "src/app/x/actions.ts";
  const noExceptions: Exception[] = [];

  it("fails for an action without a call", () => {
    const source = `"use server";\nexport async function doIt() {\n  await save();\n}\n`;
    expect(findUnloggedEntryPoints(ACTION_FILE, source, noExceptions)).toEqual([
      `${ACTION_FILE}: doIt() does not write to the audit log`,
    ]);
  });

  it.each(["recordAuditEvent", "recordAuditEvents", "tryRecordAuditEvent"])(
    "passes for an action that calls %s",
    (writer) => {
      const source = `"use server";\nexport async function doIt() {\n  await ${writer}(db, {});\n}\n`;
      expect(findUnloggedEntryPoints(ACTION_FILE, source, noExceptions)).toEqual([]);
    },
  );

  it("does not accept recordAccessDenied alone, nor a call in a comment, nor a call in another function", () => {
    const source = [
      `"use server";`,
      `async function helper() { await recordAuditEvent(db, {}); }`,
      `export async function doIt() {`,
      `  // await recordAuditEvent(db, {});`,
      `  await recordAccessDenied(db, error, {});`,
      `}`,
    ].join("\n");
    expect(findUnloggedEntryPoints(ACTION_FILE, source, noExceptions)).toHaveLength(1);
  });

  it("checks every exported function, not only the first", () => {
    const source = [
      `"use server";`,
      `export async function first() { await recordAuditEvent(db, {}); }`,
      `export async function second() { await save(); }`,
    ].join("\n");
    expect(findUnloggedEntryPoints(ACTION_FILE, source, noExceptions)).toEqual([
      `${ACTION_FILE}: second() does not write to the audit log`,
    ]);
  });

  it("checks the HTTP methods of a route handler, and nothing else in it", () => {
    const file = "src/app/x/route.ts";
    const source = [
      `export function helperOfTheRoute() { return 1; }`,
      `export async function GET() { return new Response("x"); }`,
    ].join("\n");
    expect(findUnloggedEntryPoints(file, source, noExceptions)).toEqual([
      `${file}: GET() does not write to the audit log`,
    ]);
  });

  it("lets a listed exception pass, for that file and function only", () => {
    const source = `"use server";\nexport async function doIt() { await save(); }\n`;
    const exception = { file: ACTION_FILE, name: "doIt", motivation: "x".repeat(50) };
    expect(findUnloggedEntryPoints(ACTION_FILE, source, [exception])).toEqual([]);
    expect(findUnloggedEntryPoints("src/app/y/actions.ts", source, [exception])).toHaveLength(1);
  });

  it("ignores a file that is neither a 'use server' file nor a route", () => {
    expect(entryPointsOf("src/lib/x.ts", `export async function a() {}`)).toEqual([]);
  });
});
