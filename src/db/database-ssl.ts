/**
 * TLS policy for every PostgreSQL connection the project opens (the app, drizzle-kit and the seed
 * script). This file has no imports on purpose: it is also loaded by plain Node (the seed script)
 * and by drizzle-kit, so it must not depend on `server-only` or on the app's path aliases.
 *
 * Rules:
 * - A local database (localhost, 127.0.0.1, ::1 or a unix socket; the local Supabase and the CI
 *   runner) is left alone, so it keeps working without TLS.
 * - Any other database is always connected with TLS. When the URL says nothing, `require` is used.
 * - A URL that switches TLS off (`sslmode=disable`, `allow`, `prefer` or `ssl=false`) for such a
 *   database is refused with an error: `allow` and `prefer` silently fall back to plain text.
 * - `verify-ca` and `verify-full` are accepted and mean full certificate verification.
 *
 * `require` encrypts the connection but does not check the certificate of the server (this is
 * the semantics of the `postgres` driver). Verification needs the CA certificate of Supabase;
 * see the README ("Versleutelde databaseverbinding").
 */

export type DatabaseSslMode = "require" | "verify-full";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

/** Splits `host:port` or `[::1]:port` into the host; a unix socket path (starts with `/`) stays as it is. */
function hostOf(target: string): string {
  const bracketed = /^\[([^\]]*)\](?::\d*)?$/.exec(target);
  if (bracketed) {
    return bracketed[1]!.toLowerCase();
  }
  if (target.startsWith("/")) {
    return target;
  }
  return target.replace(/:\d*$/, "").toLowerCase();
}

function splitHosts(value: string): string[] {
  return value
    .split(",")
    .filter(Boolean)
    .map((target) => hostOf(decodeURIComponent(target)));
}

type Parsed = { hosts: string[]; params: URLSearchParams };

/**
 * Reads hosts and query parameters the way the `postgres` driver does: a `host` query parameter
 * wins over the host in the URL, and without any host the `PGHOST` variable (or localhost) is used.
 */
function parse(databaseUrl: string, env: Record<string, string | undefined>): Parsed {
  const schemeEnd = databaseUrl.indexOf("://");
  if (schemeEnd === -1 || !/^postgres(ql)?$/.test(databaseUrl.slice(0, schemeEnd))) {
    throw new Error(
      "DATABASE_URL is not a valid PostgreSQL connection string (expected postgresql://...).",
    );
  }
  const rest = databaseUrl.slice(schemeEnd + 3);
  const authorityEnd = rest.search(/[/?]/);
  const authority = authorityEnd === -1 ? rest : rest.slice(0, authorityEnd);
  const hostPart = authority.slice(authority.lastIndexOf("@") + 1);
  const queryStart = rest.indexOf("?");
  const params = new URLSearchParams(queryStart === -1 ? "" : rest.slice(queryStart + 1));

  const fromQuery = params.get("host");
  const hosts = fromQuery
    ? splitHosts(fromQuery)
    : splitHosts(hostPart).length > 0
      ? splitHosts(hostPart)
      : splitHosts(env.PGHOST || "localhost");
  return { hosts, params };
}

function isLocal(host: string): boolean {
  return LOCAL_HOSTS.has(host) || host.startsWith("/");
}

/**
 * The TLS mode to enforce for this database, or `undefined` for a local database (nothing is
 * forced). Throws when the database is not local and the URL (or `PGSSLMODE`) disables TLS.
 * Never puts the password or the full URL in the message.
 */
export function resolveDatabaseSsl(
  databaseUrl: string,
  env: Record<string, string | undefined> = process.env,
): DatabaseSslMode | undefined {
  const { hosts, params } = parse(databaseUrl, env);
  if (hosts.every(isLocal)) {
    return undefined;
  }

  const requested = (
    params.get("sslmode") ??
    params.get("ssl") ??
    env.PGSSLMODE ??
    env.PGSSL ??
    ""
  ).toLowerCase();
  const target = hosts.filter((host) => !isLocal(host)).join(", ");

  switch (requested) {
    case "":
    case "require":
      return "require";
    case "verify-ca":
    case "verify-full":
    case "true":
      return "verify-full";
    case "disable":
    case "false":
    case "allow":
    case "prefer":
      throw new Error(
        `Refusing to connect to the non-local database "${target}" without TLS ` +
          `(sslmode=${requested}). Remove sslmode from DATABASE_URL (TLS is then enforced) or ` +
          "use sslmode=require or sslmode=verify-full.",
      );
    default:
      throw new Error(
        `Unknown sslmode "${requested}" in DATABASE_URL for the database "${target}". ` +
          "Use require or verify-full.",
      );
  }
}

/**
 * The connection settings to hand to a driver: the TLS mode and a URL that carries it (for
 * drizzle-kit, which only accepts a URL). For a local database the URL is returned unchanged.
 */
export function resolveDatabaseConnection(
  databaseUrl: string,
  env: Record<string, string | undefined> = process.env,
): { url: string; ssl: DatabaseSslMode | undefined } {
  const ssl = resolveDatabaseSsl(databaseUrl, env);
  if (!ssl) {
    return { url: databaseUrl, ssl };
  }
  const queryStart = databaseUrl.indexOf("?");
  const base = queryStart === -1 ? databaseUrl : databaseUrl.slice(0, queryStart);
  const params = new URLSearchParams(queryStart === -1 ? "" : databaseUrl.slice(queryStart + 1));
  params.delete("ssl");
  params.set("sslmode", ssl);
  return { url: `${base}?${params.toString()}`, ssl };
}
