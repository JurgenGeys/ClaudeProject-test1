/**
 * TLS policy for every PostgreSQL connection the project opens (the app, drizzle-kit and the seed
 * script). This file only imports `supabase-ca.ts` (with the extension, which plain Node needs): it
 * is also loaded by plain Node (the seed script) and by drizzle-kit, so it must not depend on
 * `server-only` or on the app's path aliases.
 *
 * Rules:
 * - A local database (localhost, 127.0.0.1, ::1 or a unix socket; the local Supabase and the CI
 *   runner) is left alone, so it keeps working without TLS.
 * - Any other database is always connected with TLS and with full verification (`verify-full`):
 *   the certificate must chain to the built-in Supabase root CA (`supabase-ca.ts`, ADR-0006) and
 *   must be valid for the host name that is connected to. `sslmode` in the URL may be absent,
 *   `require`, `verify-ca` or `verify-full`; all of them mean the same here, so the connection
 *   strings from Supabase keep working unchanged. There is no way to get a weaker check.
 * - A URL that switches TLS off (`sslmode=disable`, `allow`, `prefer` or `ssl=false`) for such a
 *   database is refused with an error: `allow` and `prefer` silently fall back to plain text.
 * - `sslrootcert` is refused for such a database: the CA is built in, and a file path in the URL
 *   must never replace it.
 * - When the certificate does not verify, the connection fails with a clear error
 *   (`explainDatabaseTlsError`); it never falls back to a weaker mode.
 */

import { SUPABASE_ROOT_CA_2021 } from "./supabase-ca.ts";

export type DatabaseSslMode = "verify-full";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

type Targets = { hosts: string[]; credentialLike: boolean };

/**
 * Splits a comma separated host list (`host:port`, `[::1]:port`, a unix socket path) into hosts.
 * `credentialLike` is set when a host still contains `@` or `:` after removing the port: that
 * happens when the URL is broken (for example a password with an unencoded `/`), and then the
 * "host" is really a piece of the credentials and must never be shown in a message.
 */
function splitHosts(value: string, decode: (x: string) => string): Targets {
  const hosts: string[] = [];
  let credentialLike = false;
  for (const raw of value.split(",").filter(Boolean)) {
    const target = decode(raw);
    const bracketed = /^\[([^\]]*)\](?::\d*)?$/.exec(target);
    if (bracketed) {
      hosts.push(bracketed[1]!.toLowerCase());
    } else if (target.startsWith("/")) {
      hosts.push(target);
    } else {
      const host = target.replace(/:\d*$/, "").toLowerCase();
      credentialLike ||= /[@:]/.test(host);
      hosts.push(host);
    }
  }
  return { hosts, credentialLike };
}

/** Like the driver: a malformed percent sequence is kept as it is. */
function safeDecode(x: string): string {
  try {
    return decodeURIComponent(x);
  } catch {
    return x;
  }
}

type Parsed = { hosts: string[]; credentialLike: boolean; params: URLSearchParams };

/**
 * Reads hosts and query parameters the way the `postgres` driver does: a `host` query parameter
 * wins over the host in the URL, and without any host the `PGHOST` variable (or localhost) is used.
 *
 * Where the driver and this function could read a URL differently, the URL is refused instead:
 * a repeated query parameter (the driver keeps the last one, `URLSearchParams.get` the first) and
 * a `#fragment` after the host (the driver drops it, a naive string search would not).
 */
function parse(databaseUrl: string, env: Record<string, string | undefined>): Parsed {
  // A tab, line break or other control character is removed by the URL parser of the driver
  // (`?ho<TAB>st=...` becomes `?host=...`), so the two could read different parameters.
  if (/[\u0000-\u001f\u007f]/.test(databaseUrl)) {
    throw new Error(
      "DATABASE_URL contains a control character (tab, line break or similar), which is not " +
        "allowed. Check that the value was copied without line breaks.",
    );
  }
  const schemeEnd = databaseUrl.indexOf("://");
  if (schemeEnd === -1 || !/^postgres(ql)?$/.test(databaseUrl.slice(0, schemeEnd))) {
    throw new Error(
      "DATABASE_URL is not a valid PostgreSQL connection string (expected postgresql://...).",
    );
  }
  const rest = databaseUrl.slice(schemeEnd + 3);
  const authorityEnd = rest.search(/[/?]/);
  const authority = authorityEnd === -1 ? rest : rest.slice(0, authorityEnd);
  const tail = authorityEnd === -1 ? "" : rest.slice(authorityEnd);
  if (tail.includes("#")) {
    throw new Error(
      "DATABASE_URL contains a #fragment, which is not allowed. Remove everything from the # " +
        "(a # in the password must be written as %23).",
    );
  }
  const hostPart = authority.slice(authority.lastIndexOf("@") + 1);
  // Exactly the parsing of the driver (`new URL("postgres://x" + tail).searchParams`), so both
  // read the same parameters. `tail` has no control characters (checked above) and no fragment.
  let params: URLSearchParams;
  try {
    params = new URL(`postgres://x${tail}`).searchParams;
  } catch {
    throw new Error("DATABASE_URL is not a valid PostgreSQL connection string.");
  }
  const seen = new Set<string>();
  for (const key of params.keys()) {
    if (seen.has(key)) {
      throw new Error(
        `DATABASE_URL repeats the query parameter "${key}", which is not allowed. Use it once.`,
      );
    }
    seen.add(key);
  }

  // `URLSearchParams` has already decoded a `host` query parameter (as in the driver); the host in
  // the URL itself is decoded here, like the driver does.
  const fromQuery = params.get("host");
  const targets = fromQuery
    ? splitHosts(fromQuery, (x) => x)
    : splitHosts(hostPart, safeDecode).hosts.length > 0
      ? splitHosts(hostPart, safeDecode)
      : splitHosts(env.PGHOST || "localhost", (x) => x);
  if (targets.hosts.length === 0) {
    throw new Error("DATABASE_URL does not contain a database host.");
  }
  return { ...targets, params };
}

function isLocal(host: string): boolean {
  return LOCAL_HOSTS.has(host) || host.startsWith("/");
}

/**
 * The TLS mode to enforce for this database, or `undefined` for a local database (nothing is
 * forced). Every other database gets `verify-full`. Throws when the database is not local and the
 * URL (or `PGSSLMODE`) disables TLS or brings its own root certificate.
 * Never puts the password or the full URL in the message.
 */
export function resolveDatabaseSsl(
  databaseUrl: string,
  env: Record<string, string | undefined> = process.env,
): DatabaseSslMode | undefined {
  const { hosts, credentialLike, params } = parse(databaseUrl, env);
  if (hosts.every(isLocal)) {
    return undefined;
  }

  // A broken URL (for example a password with an unencoded "/") can leave a piece of the
  // credentials where the host should be: then no host is shown at all.
  const target = credentialLike
    ? "(the host in DATABASE_URL could not be read; check that the password is percent-encoded)"
    : `"${hosts.filter((host) => !isLocal(host)).join(", ")}"`;

  if (params.get("sslrootcert")) {
    throw new Error(
      `DATABASE_URL for the database ${target} contains sslrootcert. The Supabase root CA is built ` +
        "in and cannot be replaced from the URL. Remove sslrootcert from DATABASE_URL.",
    );
  }

  // `||`, not `??`: like the driver, an empty `sslmode=` counts as absent.
  const requested = (
    params.get("sslmode") ||
    params.get("ssl") ||
    env.PGSSLMODE ||
    env.PGSSL ||
    ""
  ).toLowerCase();

  switch (requested) {
    case "":
    case "require":
    case "verify-ca":
    case "verify-full":
    case "true":
      return "verify-full";
    case "disable":
    case "false":
    case "allow":
    case "prefer":
      throw new Error(
        `Refusing to connect to the non-local database ${target} without TLS ` +
          `(sslmode=${requested}). Remove sslmode from DATABASE_URL (TLS is then enforced) or ` +
          "use sslmode=verify-full.",
      );
    default:
      throw new Error(
        `Unknown sslmode "${requested}" in DATABASE_URL for the database ${target}. ` +
          "Use verify-full or leave sslmode out.",
      );
  }
}

/**
 * The TLS options for the `postgres` driver (and `tls.connect`): only the built-in Supabase root
 * CA is trusted, the certificate must be valid, and the host name is checked (no
 * `checkServerIdentity` override, so Node's default check against the certificate applies; the
 * driver passes the host as `servername`). `ca` can be replaced in tests only.
 */
export type DatabaseTls = { ca: string; rejectUnauthorized: true };

export function databaseTlsOptions(ca: string = SUPABASE_ROOT_CA_2021): DatabaseTls {
  return { ca, rejectUnauthorized: true };
}

/**
 * The connection settings to hand to a driver: the TLS options and a URL that says `verify-full`
 * (so a driver that ignored the options would still verify, and fail, instead of weakening). For
 * a local database the URL is returned unchanged and `ssl` is undefined.
 */
export function resolveDatabaseConnection(
  databaseUrl: string,
  env: Record<string, string | undefined> = process.env,
): { url: string; ssl: DatabaseTls | undefined } {
  const mode = resolveDatabaseSsl(databaseUrl, env);
  if (!mode) {
    return { url: databaseUrl, ssl: undefined };
  }
  const queryStart = databaseUrl.indexOf("?");
  const base = queryStart === -1 ? databaseUrl : databaseUrl.slice(0, queryStart);
  const params = new URLSearchParams(queryStart === -1 ? "" : databaseUrl.slice(queryStart + 1));
  params.delete("ssl");
  params.set("sslmode", mode);
  return { url: `${base}?${params.toString()}`, ssl: databaseTlsOptions() };
}

export type DatabaseCredentials =
  | { url: string }
  | {
      host: string;
      port: number;
      user: string;
      password: string;
      database: string;
      ssl: DatabaseTls;
    };

/**
 * Credentials for drizzle-kit. drizzle-kit only accepts TLS options next to separate host, user
 * and password fields, not next to a URL, so a non-local URL is split here. Only the simple
 * form is supported for such a URL (one host, no `host` query parameter); other query parameters
 * (apart from the TLS ones) are not passed on. A local URL is passed on unchanged.
 */
export function resolveDatabaseCredentials(
  databaseUrl: string,
  env: Record<string, string | undefined> = process.env,
): DatabaseCredentials {
  const connection = resolveDatabaseConnection(databaseUrl, env);
  if (!connection.ssl) {
    return { url: connection.url };
  }
  const { hosts, params } = parse(databaseUrl, env);
  if (hosts.length !== 1 || params.get("host")) {
    throw new Error(
      "pnpm db:migrate needs a DATABASE_URL with exactly one host and no host query parameter.",
    );
  }
  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    throw new Error("DATABASE_URL is not a valid PostgreSQL connection string.");
  }
  const database = safeDecode(url.pathname.slice(1));
  if (!url.hostname || url.hostname.toLowerCase() !== hosts[0] || !database) {
    throw new Error(
      "DATABASE_URL must contain a host and a database name (postgresql://user:password@host:port/postgres).",
    );
  }
  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : 5432,
    user: safeDecode(url.username),
    password: safeDecode(url.password),
    database,
    ssl: connection.ssl,
  };
}

/**
 * A short explanation for a failed TLS verification, or undefined for any other error. Looks at
 * the error and its `cause` (Drizzle wraps driver errors). Used to turn Node's terse codes into
 * something a person can act on; the original error stays available to the caller.
 */
export function explainDatabaseTlsError(error: unknown): string | undefined {
  for (let current: unknown = error, depth = 0; current && depth < 5; depth++) {
    const code = (current as { code?: unknown }).code;
    switch (code) {
      case "ERR_TLS_CERT_ALTNAME_INVALID":
        return (
          "The certificate of the database server is not valid for the host name in DATABASE_URL " +
          "(TLS code ERR_TLS_CERT_ALTNAME_INVALID). Check the host in DATABASE_URL; use the " +
          "connection string of the Supabase project (session or transaction pooler)."
        );
      case "SELF_SIGNED_CERT_IN_CHAIN":
      case "DEPTH_ZERO_SELF_SIGNED_CERT":
      case "UNABLE_TO_VERIFY_LEAF_SIGNATURE":
      case "UNABLE_TO_GET_ISSUER_CERT_LOCALLY":
        return (
          `The certificate of the database server is not signed by the built-in Supabase root CA ` +
          `(TLS code ${String(code)}). The connection was refused on purpose and is not retried ` +
          "with a weaker check. Check that DATABASE_URL points at a Supabase database, and see " +
          "ADR-0006 if Supabase has changed its CA."
        );
      case "CERT_HAS_EXPIRED":
      case "CERT_NOT_YET_VALID":
        return (
          `The certificate of the database server (or the built-in CA) is not valid at this ` +
          `moment (TLS code ${String(code)}). Check the system clock; see ADR-0006 for the CA.`
        );
      default:
        current = (current as { cause?: unknown }).cause;
    }
  }
  return undefined;
}
