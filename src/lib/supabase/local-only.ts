const LOCAL_HOSTS = ["127.0.0.1", "localhost"];

function hostnameOf(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`${name} is not set.`);
  }
  try {
    return new URL(value).hostname;
  } catch {
    throw new Error(`${name} is not a valid URL.`);
  }
}

/**
 * Safety check for the end-to-end tests: they create users and change profiles, so they
 * may only ever run against a Supabase on this machine (or the CI runner). Throws, with an
 * explanation, when the Supabase URL or the database URL points anywhere else.
 */
export function assertLocalSupabase(env: Record<string, string | undefined>): void {
  const offenders = (["NEXT_PUBLIC_SUPABASE_URL", "DATABASE_URL"] as const).filter(
    (name) => !LOCAL_HOSTS.includes(hostnameOf(name, env[name])),
  );
  if (offenders.length > 0) {
    throw new Error(
      `Refusing to run the end-to-end tests: ${offenders.join(" and ")} does not point to ` +
        `127.0.0.1 or localhost. The tests create users and would change a real Supabase project. ` +
        "Start the local Supabase (`supabase start`) and use its values in .env.local.",
    );
  }
}

/**
 * Safety check for the volume seed: it writes hundreds of thousands of rows, so it may only run
 * against a database on this machine (or the CI runner). Looks at `DATABASE_URL` only; the volume
 * seed needs no Supabase API. Besides the host of the URL it refuses `host` and `hostaddr` in the
 * query string: the driver lets those override the host of the URL, which would send the seed
 * to another server while the URL still looks local.
 */
export function assertLocalDatabase(env: Record<string, string | undefined>): void {
  const value = env.DATABASE_URL;
  const hostname = hostnameOf("DATABASE_URL", value);
  const overridden = ["host", "hostaddr"].some((key) =>
    new URL(value as string).searchParams.has(key),
  );
  if (!LOCAL_HOSTS.includes(hostname) || overridden) {
    throw new Error(
      "Refusing to seed volume data: DATABASE_URL does not point to 127.0.0.1 or localhost " +
        "(or overrides the host in its query string). The seed writes hundreds of thousands of " +
        "rows and must never touch a real database. Use the local Supabase (`supabase start`).",
    );
  }
}
