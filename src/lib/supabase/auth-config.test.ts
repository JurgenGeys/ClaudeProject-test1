import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { PASSWORD_MIN_LENGTH } from "@/lib/validation/password";

/**
 * `supabase/config.toml` is what the local Supabase (development and the CI runner) uses. A real
 * Supabase project has these settings in its dashboard (README), so this test cannot see those;
 * it keeps the local Auth server, which the end-to-end tests run against, as strict as the
 * application (finding M2, issue #108): a direct call of the Auth API must follow the same rules
 * as the Server Actions.
 */
const config = readFileSync(join(process.cwd(), "supabase", "config.toml"), "utf8");

/** The value of `key` in the `[table]` section, without comments; undefined when it is not set. */
function setting(table: string, key: string): string | undefined {
  let inTable = false;
  for (const raw of config.split("\n")) {
    const line = raw.replace(/#.*$/, "").trim();
    if (line.startsWith("[")) {
      inTable = line === `[${table}]`;
      continue;
    }
    const match = inTable ? /^([A-Za-z_]+)\s*=\s*(.+)$/.exec(line) : null;
    if (match && match[1] === key) {
      return match[2].trim();
    }
  }
  return undefined;
}

describe("supabase/config.toml: password rules of the Auth server", () => {
  it("requires the same minimum password length as the application", () => {
    expect(setting("auth", "minimum_password_length")).toBe(String(PASSWORD_MIN_LENGTH));
  });

  it("asks for no composition rules, as the application does not either", () => {
    const requirements = setting("auth", "password_requirements");
    expect(requirements === undefined || requirements === '""').toBe(true);
  });

  it("has 'Secure password change' on, so an old session needs a mailed code to change the password", () => {
    expect(setting("auth.email", "secure_password_change")).toBe("true");
  });

  it("requires the current password for a password change through the Auth API (issue #162)", () => {
    expect(setting("auth.email", "require_current_password")).toBe("true");
  });

  it("has 'Secure email change' on, so a new e-mail address needs the old address to confirm too", () => {
    expect(setting("auth.email", "double_confirm_changes")).toBe("true");
  });

  it("has 'Confirm email' on, without which 'Secure email change' is not enforced by Auth", () => {
    expect(setting("auth.email", "enable_confirmations")).toBe("true");
  });
});
