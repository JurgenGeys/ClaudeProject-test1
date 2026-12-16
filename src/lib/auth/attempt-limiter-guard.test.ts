import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Guard for ADR-0005: every way to check a password or to ask for a "wachtwoord vergeten" mail
 * goes through the counter (`attempt-limiter.ts`). A future sign-in route that forgets the
 * limiter would silently be open to guessing, so this test fails when the application code uses
 * `signInWithPassword` or `resetPasswordForEmail` anywhere that is neither
 * - preceded by a call of the limiter (every use is checked on its own: the 1st use needs one
 *   limiter call before it, the 2nd use two, and so on), nor
 * - the one use in the function named in `EXCEPTIONS`, each with a motivation.
 *
 * Every mention of the method name counts as a use, not only `.method(`: a destructured
 * (`const { signInWithPassword } = auth`) or aliased method cannot slip past. It reads the source
 * text, so it is a safety net and not a proof: it cannot see a call that is built dynamically,
 * and "first" is judged by position in the file, not by control flow. The
 * action tests prove the actual behaviour (Supabase is not called when the limiter says no).
 * Test files are not checked; they call Supabase on purpose.
 */

type Guarded = { method: string; limiter: string };

const GUARDED: Guarded[] = [
  { method: "signInWithPassword", limiter: "beginLoginAttempt" },
  { method: "resetPasswordForEmail", limiter: "reservePasswordResetRequest" },
];

/**
 * Calls that are allowed without the limiter. Adding one needs a good reason, and the approval of
 * Jurgen (ADR-0005, V-A2).
 */
type Exception = { file: string; method: string; inFunction: string };

export const EXCEPTIONS: (Exception & { motivation: string })[] = [
  {
    file: "src/app/(backoffice)/technicians/actions.ts",
    method: "resetPasswordForEmail",
    inFunction: "resendInvite",
    motivation:
      "resendInvite (V-A2): done by a signed-in backoffice user (`requireRole` first), so it is no public " +
      "path to guess or to flood with requests; it must not count towards the 3 requests per hour " +
      "of 'wachtwoord vergeten' (office could otherwise no longer resend an invitation); the mail " +
      "quota of Supabase still applies (message `tooManyMails`).",
  },
];

const ROOT = process.cwd();

function filesIn(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? filesIn(path) : [path];
  });
}

function isApplicationCode(path: string): boolean {
  return /\.(ts|tsx|mts|js|mjs)$/.test(path) && !/\.(test|spec)\.|\.d\.ts$/.test(path);
}

/** Leaves out comments, so a sentence that names a method is not seen as a call. */
function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:'"`])\/\/.*$/gm, "$1");
}

/** The positions of every use of a method name (call, destructuring, alias) in comment-free code. */
function usesOf(code: string, method: string): number[] {
  return [...code.matchAll(new RegExp(`\\b${method}\\b`, "g"))].map((match) => match.index);
}

/** The positions of every call of the limiter in comment-free code. */
function limiterCalls(code: string, limiter: string): number[] {
  return [...code.matchAll(new RegExp(`\\b${limiter}\\s*\\(`, "g"))].map((match) => match.index);
}

/**
 * The start and end of the body of `function name(...)` in comment-free code, or `null`. Braces are
 * matched by counting, which is enough for this code base (no braces in strings around calls).
 */
function functionBody(code: string, name: string): { start: number; end: number } | null {
  const declaration = new RegExp(`function\\s+${name}\\s*\\(`).exec(code);
  if (!declaration) {
    return null;
  }
  // Skip the parameters, then the return type (`Promise<...>`), up to the `{` of the body.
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

/**
 * The problems in one file: a use of a guarded method that has no limiter call before it of its
 * own, and is not the single use that an exception allows inside its function.
 */
export function findUnlimitedCalls(
  file: string,
  source: string,
  exceptions: Exception[] = EXCEPTIONS,
): string[] {
  const code = withoutComments(source);
  const problems: string[] = [];
  for (const { method, limiter } of GUARDED) {
    const uses = usesOf(code, method);
    const limiterAt = limiterCalls(code, limiter);
    let exceptionUsed = false;
    for (const [index, useAt] of uses.entries()) {
      // An exception covers one use, and only inside its function.
      const covering = exceptions.find((exception) => {
        if (exception.file !== file || exception.method !== method) {
          return false;
        }
        const body = functionBody(code, exception.inFunction);
        return body !== null && useAt > body.start && useAt < body.end;
      });
      if (covering && !exceptionUsed) {
        exceptionUsed = true;
        continue;
      }
      // The n-th use needs n limiter calls before it, so one limiter call cannot cover two uses.
      if (limiterAt.filter((at) => at < useAt).length < index + 1) {
        problems.push(`${file}: ${method}() is called without ${limiter}() before it`);
      }
    }
  }
  return problems;
}

const files = [...filesIn(join(ROOT, "src")), ...filesIn(join(ROOT, "scripts"))].filter(
  isApplicationCode,
);
const sources = files.map((path) => ({
  file: relative(ROOT, path).replaceAll("\\", "/"),
  source: readFileSync(path, "utf8"),
}));

describe("every sign-in and password-reset call goes through the limiter (ADR-0005)", () => {
  it("finds the application code (the scan itself works)", () => {
    expect(sources.length).toBeGreaterThan(100);
    const calling = sources.filter(({ source }) =>
      GUARDED.some(({ method }) => usesOf(withoutComments(source), method).length > 0),
    );
    expect(calling.map(({ file }) => file)).toEqual(
      expect.arrayContaining([
        "src/app/login/actions.ts",
        "src/app/forgot-password/actions.ts",
        "src/app/(backoffice)/technicians/actions.ts",
      ]),
    );
  });

  it("finds no call that skips the limiter", () => {
    const problems = sources.flatMap(({ file, source }) => findUnlimitedCalls(file, source));
    expect(
      problems,
      "ask the limiter first (src/lib/auth/attempt-limiter.ts), see ADR-0005",
    ).toEqual([]);
  });

  it("keeps the exceptions honest: each one is one use, inside its function, behind requireRole", () => {
    for (const exception of EXCEPTIONS) {
      const found = sources.find(({ file }) => file === exception.file);
      expect(found, `${exception.file} no longer exists: remove the exception`).toBeDefined();
      const code = withoutComments(found!.source);
      const body = functionBody(code, exception.inFunction);
      expect(body, `${exception.file} has no function ${exception.inFunction}`).not.toBeNull();
      const uses = usesOf(code, exception.method);
      expect(uses, `${exception.file} uses ${exception.method} more than once`).toHaveLength(1);
      const useAt = uses[0]!;
      expect(useAt, `${exception.method} is not inside ${exception.inFunction}`).toBeGreaterThan(
        body!.start,
      );
      expect(useAt).toBeLessThan(body!.end);
      expect(exception.motivation.length).toBeGreaterThan(40);
      // `requireRole` must be called inside that function, before the use: one somewhere else in
      // the file does not protect it.
      const roleAt = limiterCalls(code, "requireRole").find((at) => at > body!.start);
      expect(
        roleAt,
        `${exception.inFunction}: requireRole must come before the call`,
      ).toBeDefined();
      expect(roleAt).toBeLessThan(useAt);
    }
  });

  it("keeps the limiter in the places that need it, before the call", () => {
    const login = sources.find(({ file }) => file === "src/app/login/actions.ts")!;
    const forgot = sources.find(({ file }) => file === "src/app/forgot-password/actions.ts")!;
    expect(findUnlimitedCalls(login.file, login.source, [])).toEqual([]);
    expect(findUnlimitedCalls(forgot.file, forgot.source, [])).toEqual([]);
  });

  describe("the check itself (it must fail when it should)", () => {
    const route = "src/app/api/sign-in/route.ts";

    it("fails for a sign-in without the limiter", () => {
      const source = `export async function POST() { await client.auth.signInWithPassword({ email, password }); }`;
      expect(findUnlimitedCalls(route, source)).toEqual([
        `${route}: signInWithPassword() is called without beginLoginAttempt() before it`,
      ]);
    });

    it("fails for a mail request without the limiter", () => {
      const source = `await credentials.auth.resetPasswordForEmail(email, { redirectTo });`;
      expect(findUnlimitedCalls(route, source)).toEqual([
        `${route}: resetPasswordForEmail() is called without reservePasswordResetRequest() before it`,
      ]);
    });

    it("fails when the limiter only comes after the call", () => {
      const source = `await c.auth.signInWithPassword(x); await beginLoginAttempt(e, ip);`;
      expect(findUnlimitedCalls(route, source)).toHaveLength(1);
    });

    it("does not count a limiter or a call that only appears in a comment", () => {
      const source = `// beginLoginAttempt( is mentioned here\nawait c.auth.signInWithPassword(x);`;
      expect(findUnlimitedCalls(route, source)).toHaveLength(1);
      expect(findUnlimitedCalls(route, `// c.auth.signInWithPassword(x)\nconst a = 1;`)).toEqual(
        [],
      );
    });

    it("passes when the limiter comes first", () => {
      const source = `await beginLoginAttempt(e, ip); await c.auth.signInWithPassword(x);`;
      expect(findUnlimitedCalls(route, source)).toEqual([]);
    });

    it("passes for a listed exception, and only for that file, method and function", () => {
      const source = `export async function resendInvite() { await requireRole("backoffice"); await c.auth.resetPasswordForEmail(email); }`;
      const exceptions = [
        { file: route, method: "resetPasswordForEmail", inFunction: "resendInvite" },
      ];
      expect(findUnlimitedCalls(route, source, exceptions)).toEqual([]);
      expect(findUnlimitedCalls("src/app/other.ts", source, exceptions)).toHaveLength(1);
      expect(
        findUnlimitedCalls(route, `await c.auth.signInWithPassword(x);`, exceptions),
      ).toHaveLength(1);
    });

    describe("an exception is for one call in one function, not for the whole file", () => {
      const exceptions = [
        { file: route, method: "resetPasswordForEmail", inFunction: "resendInvite" },
      ];

      it("fails for a call in another function of the same file", () => {
        const source = `export async function resendInvite(): Promise<{ ok: boolean }> { await c.auth.resetPasswordForEmail(a); return { ok: true }; }
          export async function other() { await c.auth.resetPasswordForEmail(b); }`;
        expect(findUnlimitedCalls(route, source, exceptions)).toEqual([
          `${route}: resetPasswordForEmail() is called without reservePasswordResetRequest() before it`,
        ]);
      });

      it("fails for a second call, also when it is in the same function", () => {
        const source = `export async function resendInvite() { await c.auth.resetPasswordForEmail(a); await c.auth.resetPasswordForEmail(b); }`;
        expect(findUnlimitedCalls(route, source, exceptions)).toHaveLength(1);
      });

      it("fails for a call before the excepted function", () => {
        const source = `async function first() { await c.auth.resetPasswordForEmail(a); }
          export async function resendInvite() { await c.auth.resetPasswordForEmail(b); }`;
        expect(findUnlimitedCalls(route, source, exceptions)).toHaveLength(1);
      });
    });

    it("fails for a destructured or aliased method", () => {
      const destructured = `const { signInWithPassword } = c.auth; await signInWithPassword(x);`;
      expect(findUnlimitedCalls(route, destructured).length).toBeGreaterThan(0);
      const aliased = `const check = c.auth.signInWithPassword; await check(x);`;
      expect(findUnlimitedCalls(route, aliased)).toHaveLength(1);
    });

    it("needs a limiter call for every call, not one for the whole file", () => {
      const source = `await beginLoginAttempt(e, ip); await a.auth.signInWithPassword(x); await b.auth.signInWithPassword(y);`;
      expect(findUnlimitedCalls(route, source)).toHaveLength(1);
      expect(
        findUnlimitedCalls(
          route,
          `await beginLoginAttempt(e, ip); await a.auth.signInWithPassword(x); await beginLoginAttempt(e, ip); await b.auth.signInWithPassword(y);`,
        ),
      ).toEqual([]);
    });
  });
});
