import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { expect, test } from "@playwright/test";

import { signIn } from "../e2e/support/sign-in";
import { BACKOFFICE, TECHNICIAN, type TestUser } from "../e2e/support/test-users";

/**
 * Signs in as a backoffice user and as a technician in the local test environment and writes the
 * session cookies of each as one `Cookie` header value to `$ZAP_SESSION_DIR/<name>.cookie`. The
 * DAST workflow gives that value to OWASP ZAP, so ZAP can scan the pages behind the login.
 *
 * The files only hold the session of throwaway test users of a Supabase that exists on the CI
 * runner; they are never uploaded. The value has no spaces on purpose: ZAP reads its options
 * as one line.
 */
const outputDir = process.env.ZAP_SESSION_DIR;

const sessions: { name: string; user: TestUser; landing: string }[] = [
  { name: "backoffice", user: BACKOFFICE, landing: "/tasks" },
  { name: "technician", user: TECHNICIAN, landing: "/my-tasks" },
];

for (const { name, user, landing } of sessions) {
  test(`writes the session cookies of the ${name} user`, async ({ page, context }) => {
    if (!outputDir) {
      throw new Error("ZAP_SESSION_DIR is not set: the directory for the cookie files.");
    }
    await signIn(page, user);
    await expect(page).toHaveURL(landing);

    const header = (await context.cookies())
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join(";");
    expect(header).not.toBe("");

    mkdirSync(outputDir, { recursive: true });
    writeFileSync(path.join(outputDir, `${name}.cookie`), header, { mode: 0o600 });
  });
}
