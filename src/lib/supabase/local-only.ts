import postgres from "postgres";

const LOCAL_HOSTS = ["127.0.0.1", "localhost"];
/** The port of the local Supabase database (`supabase start`, also on the CI runner). */
const LOCAL_DATABASE_PORT = 54322;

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
 * Whether `DATABASE_URL` points at the local database **as the driver sees it**. Node's URL parser
 * and postgres.js read a connection string differently: `postgresql://u:p@localhost#@db.evil.example:5432/x`
 * has the host `localhost` for `new URL`, but postgres.js connects to `db.evil.example`; a comma
 * lists several hosts; `?host=` and `?port=` override the URL. So the check asks the driver itself
 * (`postgres(url).options`, which parses without connecting) and also refuses every character
 * that makes the two parsers disagree: `#`, `,` and a second `@`, and the query keys that move the
 * target. The port must be that of the local Supabase.
 *
 * Not detected: an SSH tunnel that makes a real database answer on 127.0.0.1:54322.
 */
function pointsToLocalDatabase(value: string): boolean {
  const beforeQuery = value.split("?")[0];
  if (value.includes("#") || value.includes(",") || beforeQuery.split("@").length > 2) {
    return false;
  }
  let query: URLSearchParams;
  try {
    query = new URL(value).searchParams;
  } catch {
    return false;
  }
  if (["host", "hostaddr", "port"].some((key) => query.has(key))) {
    return false;
  }
  const client = postgres(value, { max: 1 });
  try {
    const { host, port } = client.options;
    return (
      host.length === 1 &&
      LOCAL_HOSTS.includes(host[0]) &&
      port.length === 1 &&
      port[0] === LOCAL_DATABASE_PORT
    );
  } finally {
    void client.end();
  }
}

function requireDatabaseUrl(value: string | undefined): string {
  if (!value) {
    throw new Error("DATABASE_URL is not set.");
  }
  // Only the shape is checked here. Whether the URL is fine for `new URL` is not the question:
  // the driver reads strings (a list of hosts) that `new URL` refuses, and those are refused below.
  if (!/^postgres(ql)?:\/\//.test(value)) {
    throw new Error("DATABASE_URL is not a valid URL.");
  }
  return value;
}

/**
 * Safety check for the end-to-end tests: they create users and change profiles, so they
 * may only ever run against a Supabase on this machine (or the CI runner). Throws, with an
 * explanation, when the Supabase URL or the database URL points anywhere else. The database URL
 * is judged the way the driver reads it (see `pointsToLocalDatabase`).
 */
export function assertLocalSupabase(env: Record<string, string | undefined>): void {
  const offenders: string[] = [];
  if (!LOCAL_HOSTS.includes(hostnameOf("NEXT_PUBLIC_SUPABASE_URL", env.NEXT_PUBLIC_SUPABASE_URL))) {
    offenders.push("NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!pointsToLocalDatabase(requireDatabaseUrl(env.DATABASE_URL))) {
    offenders.push("DATABASE_URL");
  }
  if (offenders.length > 0) {
    throw new Error(
      `Refusing to run the end-to-end tests: ${offenders.join(" and ")} does not point to ` +
        `127.0.0.1 or localhost (database port ${LOCAL_DATABASE_PORT}). The tests create users and would change a real Supabase project. ` +
        "Start the local Supabase (`supabase start`) and use its values in .env.local.",
    );
  }
}

/**
 * Safety check for the volume seed: it writes hundreds of thousands of rows, so it may only run
 * against a database on this machine (or the CI runner). Looks at `DATABASE_URL` only; the volume
 * seed needs no Supabase API. The URL is judged the way the driver reads it (see
 * `pointsToLocalDatabase`), so a URL that looks local to another parser but sends the driver to
 * another server is refused.
 */
export function assertLocalDatabase(env: Record<string, string | undefined>): void {
  if (!pointsToLocalDatabase(requireDatabaseUrl(env.DATABASE_URL))) {
    throw new Error(
      "Refusing to seed volume data: DATABASE_URL does not point to 127.0.0.1 or localhost on " +
        `port ${LOCAL_DATABASE_PORT} as the database driver reads it. The seed writes hundreds of thousands of ` +
        "rows and must never touch a real database. Use the local Supabase (`supabase start`).",
    );
  }
}
