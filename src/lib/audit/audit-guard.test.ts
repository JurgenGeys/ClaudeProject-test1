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
    file: "src/app/(technician)/my-tasks/actions.ts",
    name: "searchMaterialsForCompletion",
    motivation:
      "Only reads (search while typing in the dialog of T3): it changes nothing and fires on " +
      "every key press, so a success event would drown the log. A refused caller is still noted.",
  },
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
    file: "src/app/(technician)/api/offline/v1/snapshot/route.ts",
    name: "GET",
    motivation:
      "The technician's phone fetches his own data to keep for offline use, like opening Mijn " +
      "taken (decision Jurgen, 23/12/2026, K-O5 b): it changes nothing and runs at every sync. " +
      "A refused caller is still noted as access_denied, and an expired session as " +
      "session_expired (through `endExpiredSession`, ADR-0008).",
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
    file: "src/app/auth/finish-sign-out/route.ts",
    name: "GET",
    motivation:
      "The same voluntary sign-out as `signOut`, completed for a technician's phone (design " +
      "offline 8.5): it only ends the caller's own session and changes no data. Edge case: " +
      "signing out with a session older than 7 days counts as voluntary and writes no " +
      "`session_expired` (approved by Jurgen on 25/12/2026, #325).",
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

type Span = { start: number; end: number };

/** From just after the opening `(` of the parameters: skips them and the return type, and finds the `{...}` of the body. */
function bodyAfterParameters(code: string, afterOpenParen: number): Span | null {
  let index = afterOpenParen;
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
  return matchingBraces(code, index);
}

/** The span from the `{` at `start` to its matching `}`, or `null`. Braces are counted, which is enough for this code base. */
function matchingBraces(code: string, start: number): Span | null {
  if (code[start] !== "{") {
    return null;
  }
  for (let index = start, braces = 0; index < code.length; index++) {
    braces += code[index] === "{" ? 1 : code[index] === "}" ? -1 : 0;
    if (braces === 0) {
      return { start, end: index };
    }
  }
  return null;
}

/** The body of `function name(...)` in comment-free code, or `null`. */
function functionBody(code: string, name: string): Span | null {
  const declaration = new RegExp(`function\\s+${name}\\s*\\(`).exec(code);
  return declaration ? bodyAfterParameters(code, declaration.index + declaration[0].length) : null;
}

/**
 * The body of `const name = async (...) => {...}`, `const name = async function (...) {...}` or
 * `const name = async () => expression;` (the expression is the body), or `null`.
 */
function constBody(code: string, name: string): Span | null {
  const declaration = new RegExp(`\\b(?:const|let|var)\\s+${name}\\b[^=]*=\\s*`).exec(code);
  if (!declaration) {
    return null;
  }
  const from = declaration.index + declaration[0].length;
  const asFunction = /^(?:async\s+)?function\b[^(]*\(/.exec(code.slice(from));
  if (asFunction) {
    return bodyAfterParameters(code, from + asFunction[0].length);
  }
  const arrow = code.indexOf("=>", from);
  if (arrow === -1) {
    return null;
  }
  // Only an arrow function that is the initializer itself: `async`, a parameter list or one name, and
  // optionally a return type. Anything else (`realWipe;`, `wrap(async function () {...})`) is not
  // followed, so a later arrow in the file cannot stand in for it.
  const head = code.slice(from, arrow);
  if (!/^(?:async\s+)?(?:\([^)]*\)|[A-Za-z0-9_$]+)\s*(?::\s*[^=;{}]+)?\s*$/.test(head)) {
    return null;
  }
  let index = arrow + 2;
  while (/\s/.test(code[index] ?? "")) index++;
  if (code[index] === "{") {
    return matchingBraces(code, index);
  }
  // An expression body: up to the end of the statement.
  const end = code.indexOf(";", index);
  return { start: index, end: end === -1 ? code.length : end };
}

/** The body of a function that is declared in this file in any of the usual ways, or `null`. */
function bodyOf(code: string, local: string): Span | null {
  return functionBody(code, local) ?? constBody(code, local);
}

/**
 * The `"use server"` directive as a statement: at the start of a line or right after `{` or `;`
 * (inline in a function body). A mention in a comment or a string does not match.
 */
const USE_SERVER_DIRECTIVE = /(^|[{;])[ \t]*["']use server["']/gm;

/** Whether the first statement of the file is the directive (the only place for it: all exports are then Server Actions). */
function hasFileLevelDirective(code: string): boolean {
  return /^\s*["']use server["']/.test(code);
}

/**
 * Inline `"use server"` is not allowed: a Server Action in the body of a component or page is not an
 * exported function, so the scan below cannot see it. Every action lives in a file that starts with
 * the directive. Asked for in every application file, not only in the ones that have actions.
 */
export function findInlineUseServer(file: string, source: string): string[] {
  const code = withoutComments(source);
  const count = [...code.matchAll(USE_SERVER_DIRECTIVE)].length;
  const allowed = hasFileLevelDirective(code) ? 1 : 0;
  return count > allowed
    ? [`${file}: an inline "use server" (put the action in a file that starts with the directive)`]
    : [];
}

/** One way in: an exported function that anybody can call. */
export type EntryPoint = {
  /** The name it is exported as (`GET`, `createTask`), which an exception uses. */
  name: string;
  /** The name in the file, when it differs (`export { wipe as POST }`). */
  local: string;
  /** Set when the scan cannot follow it (a re-export): this fails unless it has an exception. */
  unresolvable?: string;
};

/**
 * Every way in of a file, in comment-free code: `export function`, `export const/let/var`, `export {
 * a, b as c }`, `export default` and `export * from` / `export { x } from` (which cannot be followed).
 */
function exportsOf(code: string): EntryPoint[] {
  const found: EntryPoint[] = [];
  for (const match of code.matchAll(
    /\bexport\s+(?:async\s+)?function\s*\*?\s*([A-Za-z0-9_$]+)\s*[(<]/g,
  )) {
    found.push({ name: match[1]!, local: match[1]! });
  }
  for (const match of code.matchAll(/\bexport\s+(?:const|let|var)\s+([A-Za-z0-9_$]+)/g)) {
    found.push({ name: match[1]!, local: match[1]! });
  }
  for (const match of code.matchAll(/\bexport\s*\{([^}]*)\}(\s*from\s*["'][^"']+["'])?/g)) {
    for (const item of match[1]!.split(",")) {
      const [local, , exported] = item.trim().split(/\s+/);
      if (!local || local === "type") {
        continue;
      }
      found.push({
        name: exported ?? local,
        local,
        ...(match[2] ? { unresolvable: "a re-export" } : {}),
      });
    }
  }
  if (/\bexport\s+\*/.test(code)) {
    found.push({ name: "*", local: "*", unresolvable: "export *" });
  }
  const standard = /\bexport\s+default\s+(?:async\s+)?function\s*([A-Za-z0-9_$]*)\s*\(/.exec(code);
  if (standard) {
    found.push({ name: "default", local: standard[1] || "default" });
  } else if (/\bexport\s+default\b/.test(code)) {
    found.push({ name: "default", local: "default", unresolvable: "an anonymous default export" });
  }
  return found;
}

/** Which ways in of this file have to write to the log: every export of a "use server" file, the HTTP methods of a route. */
export function entryPointsOf(file: string, source: string): EntryPoint[] {
  const code = withoutComments(source);
  if (/(^|\/)route\.(ts|tsx|js|mjs)$/.test(file)) {
    return exportsOf(code).filter(
      (entry) => HTTP_METHODS.includes(entry.name) || entry.unresolvable !== undefined,
    );
  }
  return hasFileLevelDirective(code) ? exportsOf(code) : [];
}

/** The problems of one file: ways in that neither write to the log nor have an exception, and inline directives. */
export function findUnloggedEntryPoints(
  file: string,
  source: string,
  exceptions: Exception[] = EXCEPTIONS,
): string[] {
  const code = withoutComments(source);
  return entryPointsOf(file, source).flatMap((entry) => {
    if (exceptions.some((exception) => exception.file === file && exception.name === entry.name)) {
      return [];
    }
    if (entry.unresolvable) {
      return [`${file}: ${entry.name} is ${entry.unresolvable}, which this scan cannot follow`];
    }
    const body = bodyOf(code, entry.local);
    if (!body) {
      return [`${file}: cannot find the body of ${entry.name}()`];
    }
    return WRITERS.test(code.slice(body.start, body.end))
      ? []
      : [`${file}: ${entry.name}() does not write to the audit log`];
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

  it('finds no inline "use server": every action is in a file that starts with the directive', () => {
    const problems = sources.flatMap(({ file, source }) => findInlineUseServer(file, source));
    expect(problems).toEqual([]);
  });

  it("keeps the exceptions honest: each one exists, has a motivation and is not logging anyway", () => {
    for (const exception of EXCEPTIONS) {
      const found = sources.find(({ file }) => file === exception.file);
      expect(found, `${exception.file} no longer exists: remove the exception`).toBeDefined();
      expect(
        entryPointsOf(found!.file, found!.source).map((entry) => entry.name),
        `${exception.file} has no entry point ${exception.name}: remove the exception`,
      ).toContain(exception.name);
      expect(exception.motivation.length).toBeGreaterThan(40);
      const entry = entryPointsOf(found!.file, found!.source).find(
        (candidate) => candidate.name === exception.name,
      )!;
      const body = bodyOf(withoutComments(found!.source), entry.local)!;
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

  describe("every way to export an action is seen", () => {
    const logged = `await recordAuditEvent(db, {});`;

    it("an `export const` arrow function in a 'use server' file", () => {
      const source = `"use server";\nexport const wipe = async () => {\n  await wipeEverything();\n};\n`;
      expect(findUnloggedEntryPoints(ACTION_FILE, source, noExceptions)).toEqual([
        `${ACTION_FILE}: wipe() does not write to the audit log`,
      ]);
      const fixed = source.replace("await wipeEverything();", logged);
      expect(findUnloggedEntryPoints(ACTION_FILE, fixed, noExceptions)).toEqual([]);
    });

    it("an `export const` function expression, and an arrow with an expression body", () => {
      const expression = `"use server";\nexport const a = async function () { await x(); };\nexport const b = async () => x();\n`;
      expect(findUnloggedEntryPoints(ACTION_FILE, expression, noExceptions)).toHaveLength(2);
      const fixed = `"use server";\nexport const a = async function () { ${logged} };\nexport const b = async () => recordAuditEvent(db, {});\n`;
      expect(findUnloggedEntryPoints(ACTION_FILE, fixed, noExceptions)).toEqual([]);
    });

    it("an alias or a wrapped function is not mistaken for a later logged arrow function", () => {
      const later = `export const other = async () => {\n  ${logged}\n};\n`;
      const alias = `"use server";\nexport const wipe = realWipe;\n${later}`;
      expect(findUnloggedEntryPoints(ACTION_FILE, alias, noExceptions)).toEqual([
        `${ACTION_FILE}: cannot find the body of wipe()`,
      ]);
      const wrapped = `"use server";\nexport const wipe = wrap(async function () {\n  await x();\n});\n${later}`;
      expect(findUnloggedEntryPoints(ACTION_FILE, wrapped, noExceptions)).toEqual([
        `${ACTION_FILE}: cannot find the body of wipe()`,
      ]);
    });

    it("an arrow with a typed parameter list, a single parameter or a return type is still followed", () => {
      const typed = `"use server";\nexport const a = async (id: string): Promise<void> => {\n  await x();\n};\nexport const b = async id => x(id);\nexport const c = (): number => 1;\n`;
      expect(findUnloggedEntryPoints(ACTION_FILE, typed, noExceptions)).toHaveLength(3);
    });

    it("`export { wipe }` and `export { wipe as other }` after the declaration", () => {
      const plain = `"use server";\nasync function wipe() { await x(); }\nexport { wipe };\n`;
      expect(findUnloggedEntryPoints(ACTION_FILE, plain, noExceptions)).toEqual([
        `${ACTION_FILE}: wipe() does not write to the audit log`,
      ]);
      const renamed = `"use server";\nconst wipe = async () => { await x(); };\nexport { wipe as clean };\n`;
      expect(findUnloggedEntryPoints(ACTION_FILE, renamed, noExceptions)).toEqual([
        `${ACTION_FILE}: clean() does not write to the audit log`,
      ]);
      const fixed = `"use server";\nasync function wipe() { ${logged} }\nexport { wipe };\n`;
      expect(findUnloggedEntryPoints(ACTION_FILE, fixed, noExceptions)).toEqual([]);
    });

    it("a route with `export const POST = ...`, and `export { wipe as POST }`", () => {
      const file = "src/app/x/route.ts";
      const constant = `export const POST = async () => {\n  await x();\n  return new Response("x");\n};\n`;
      expect(findUnloggedEntryPoints(file, constant, noExceptions)).toEqual([
        `${file}: POST() does not write to the audit log`,
      ]);
      const alias = `async function wipe() { await x(); }\nexport { wipe as POST };\n`;
      expect(findUnloggedEntryPoints(file, alias, noExceptions)).toEqual([
        `${file}: POST() does not write to the audit log`,
      ]);
      const fixed = constant.replace("await x();", logged);
      expect(findUnloggedEntryPoints(file, fixed, noExceptions)).toEqual([]);
    });

    it("a route does not have to log what is no HTTP method (`export const dynamic`)", () => {
      const file = "src/app/x/route.ts";
      const source = `export const dynamic = "force-dynamic";\nexport async function GET() { ${logged} }\n`;
      expect(findUnloggedEntryPoints(file, source, noExceptions)).toEqual([]);
    });

    it("what the scan cannot follow fails: a re-export, `export *`, an anonymous default export", () => {
      const reexport = `"use server";\nexport { wipe } from "./elsewhere";\n`;
      expect(findUnloggedEntryPoints(ACTION_FILE, reexport, noExceptions)).toHaveLength(1);
      const star = `"use server";\nexport * from "./elsewhere";\n`;
      expect(findUnloggedEntryPoints(ACTION_FILE, star, noExceptions)).toHaveLength(1);
      const route = "src/app/x/route.ts";
      expect(
        findUnloggedEntryPoints(route, `export { GET } from "./elsewhere";\n`, noExceptions),
      ).toHaveLength(1);
      const anonymous = `"use server";\nexport default async () => { await x(); };\n`;
      expect(findUnloggedEntryPoints(ACTION_FILE, anonymous, noExceptions)).toHaveLength(1);
    });

    it("a named default export is checked like any other function", () => {
      const source = `"use server";\nexport default async function wipe() { await x(); }\n`;
      expect(findUnloggedEntryPoints(ACTION_FILE, source, noExceptions)).toEqual([
        `${ACTION_FILE}: default() does not write to the audit log`,
      ]);
    });
  });

  describe('an inline "use server" is refused', () => {
    it("in a function of a page", () => {
      const file = "src/app/x/page.tsx";
      const source = [
        `export default function Page() {`,
        `  async function wipe() {`,
        `    "use server";`,
        `    await wipeEverything();`,
        `  }`,
        `  return null;`,
        `}`,
      ].join("\n");
      expect(findInlineUseServer(file, source)).toHaveLength(1);
    });

    it("also in a file that starts with the directive (a second one is inline)", () => {
      const source = `"use server";\nexport async function a() { ${"await recordAuditEvent(db, {});"} }\nfunction b() { "use server"; }\n`;
      expect(findInlineUseServer(ACTION_FILE, source)).toHaveLength(1);
    });

    it("also after the first statement of a file, and with single quotes", () => {
      expect(findInlineUseServer(ACTION_FILE, `import x from "y";\n'use server';\n`)).toHaveLength(
        1,
      );
    });

    it("but not a directive at the top, a comment or a text that names it", () => {
      expect(
        findInlineUseServer(ACTION_FILE, `"use server";\nexport async function a() {}\n`),
      ).toEqual([]);
      expect(
        findInlineUseServer(ACTION_FILE, `// "use server" is the directive\nexport const a = 1;\n`),
      ).toEqual([]);
      expect(
        findInlineUseServer(ACTION_FILE, `const note = "do not use server code here";\n`),
      ).toEqual([]);
    });
  });
});
