import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Guard for ADR-0005: every way to check a password or to ask for a "wachtwoord vergeten" mail
 * goes through the counter (`attempt-limiter.ts`). A future sign-in route that forgets the
 * limiter would silently be open to guessing, so this test fails when the application code calls
 * `signInWithPassword` or `resetPasswordForEmail` anywhere that is neither
 * - a file that asks the limiter first (the call comes after the limiter call in the file), nor
 * - a file in `EXCEPTIONS`, each with a motivation.
 *
 * It reads the source text, so it is a safety net and not a proof: it cannot see a call that is
 * built dynamically, and "first" is judged by position in the file, not by control flow. The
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
export const EXCEPTIONS: { file: string; method: string; motivation: string }[] = [
  {
    file: "src/app/(backoffice)/technicians/actions.ts",
    method: "resetPasswordForEmail",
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

function callPosition(source: string, name: string): number {
  return withoutComments(source).search(new RegExp(`\\b${name}\\s*\\(`));
}

/** The problems in one file: a guarded call that no limiter call precedes and no exception covers. */
export function findUnlimitedCalls(
  file: string,
  source: string,
  exceptions: { file: string; method: string }[] = EXCEPTIONS,
): string[] {
  const code = withoutComments(source);
  const problems: string[] = [];
  for (const { method, limiter } of GUARDED) {
    const callAt = code.search(new RegExp(`\\.${method}\\s*\\(`));
    if (callAt < 0) {
      continue;
    }
    if (exceptions.some((exception) => exception.file === file && exception.method === method)) {
      continue;
    }
    const limiterAt = code.search(new RegExp(`\\b${limiter}\\s*\\(`));
    if (limiterAt < 0 || limiterAt > callAt) {
      problems.push(`${file}: ${method}() is called without ${limiter}() before it`);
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
      GUARDED.some(({ method }) => new RegExp(`\\.${method}\\s*\\(`).test(withoutComments(source))),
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

  it("keeps the exceptions honest: each one still exists, has a motivation and is behind requireRole", () => {
    for (const exception of EXCEPTIONS) {
      const found = sources.find(({ file }) => file === exception.file);
      expect(found, `${exception.file} no longer exists: remove the exception`).toBeDefined();
      const code = withoutComments(found!.source);
      const callAt = code.search(new RegExp(`\\.${exception.method}\\s*\\(`));
      expect(callAt, `${exception.file} no longer calls ${exception.method}`).toBeGreaterThan(-1);
      expect(exception.motivation.length).toBeGreaterThan(40);
      const roleAt = callPosition(found!.source, "requireRole");
      expect(roleAt, `${exception.file}: requireRole must come before the call`).toBeGreaterThan(
        -1,
      );
      expect(roleAt).toBeLessThan(callAt);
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

    it("passes for a listed exception, and only for that file and method", () => {
      const source = `await c.auth.resetPasswordForEmail(email);`;
      const exceptions = [{ file: route, method: "resetPasswordForEmail" }];
      expect(findUnlimitedCalls(route, source, exceptions)).toEqual([]);
      expect(findUnlimitedCalls("src/app/other.ts", source, exceptions)).toHaveLength(1);
      expect(
        findUnlimitedCalls(route, `await c.auth.signInWithPassword(x);`, exceptions),
      ).toHaveLength(1);
    });
  });
});
