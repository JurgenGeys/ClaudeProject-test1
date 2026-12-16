import { createClient } from "@supabase/supabase-js";

import { assertLocalSupabase } from "../src/lib/supabase/local-only";

import { expect, test } from "./support/test";
import { TEST_PASSWORD, type TestUser } from "./support/test-users";
import { waitForVerifyLink } from "./support/mailbox";
import {
  authUserIdOf,
  ensureUser,
  readAuthEmails,
  readEmailChangeState,
  removeUserById,
} from "./support/users";

// Temporary probe (not to be merged): what does Auth do with ONE click when double_confirm_changes is on?
test("probe: email change with double confirm", async ({}, testInfo) => {
  assertLocalSupabase(process.env);
  const random = Math.random().toString(36).slice(2, 8);
  const user: TestUser = {
    email: `e2e-probe-${testInfo.project.name}-${Date.now()}-${random}@example.com`,
    fullName: "Probe",
    role: "backoffice",
  };
  const newEmail = `e2e-probe-new-${testInfo.project.name}-${Date.now()}-${random}@example.com`;
  await ensureUser(user);
  const id = (await authUserIdOf(user.email))!;
  try {
    const client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    await client.auth.signInWithPassword({ email: user.email, password: TEST_PASSWORD });
    const { error } = await client.auth.updateUser({ email: newEmail });
    await new Promise((r) => setTimeout(r, 2_000));
    const before = await readEmailChangeState(id);
    const linkOld = await waitForVerifyLink(user.email);
    const linkNew = await waitForVerifyLink(newEmail);
    const shape = (l?: string) =>
      l
        ? {
            path: new URL(l).pathname,
            type: new URL(l).searchParams.get("type"),
            tokenLen: new URL(l).searchParams.get("token")?.length ?? null,
            hasTokenHash: new URL(l).searchParams.has("token_hash"),
          }
        : null;
    const same =
      !!linkOld &&
      !!linkNew &&
      new URL(linkOld).searchParams.get("token") === new URL(linkNew).searchParams.get("token");
    const res = await fetch(linkNew!, { redirect: "manual" });
    const afterNew = { ...(await readAuthEmails(id)), ...(await readEmailChangeState(id)) };
    expect({
      error: error?.code ?? null,
      before,
      linkOld: shape(linkOld),
      linkNew: shape(linkNew),
      same,
      status: res.status,
      location: (res.headers.get("location") ?? "")
        .replace(/[?#].*$/, "")
        .replace(/https?:\/\/[^/]+/, ""),
      locationQuery: (res.headers.get("location") ?? "")
        .replace(/^[^?#]*/, "")
        .replace(/(token|access_token|refresh_token)=[^&]*/g, "$1=…"),
      afterNew,
      newIs: afterNew.email === newEmail,
    }).toEqual({});
  } finally {
    await removeUserById(id, user.email);
  }
});
