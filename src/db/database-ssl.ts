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
  // eslint-disable-next-line no-control-regex -- matching control characters is the purpose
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
 * forced). Throws when the database is not local and the URL (or `PGSSLMODE`) disables TLS.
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

  // `sslrootcert=system` makes the driver verify the certificate, whatever sslmode says.
  if (params.get("sslrootcert") === "system") {
    return "verify-full";
  }

  // `||`, not `??`: like the driver, an empty `sslmode=` counts as absent.
  const requested = (
    params.get("sslmode") ||
    params.get("ssl") ||
    env.PGSSLMODE ||
    env.PGSSL ||
    ""
  ).toLowerCase();
  // A broken URL (for example a password with an unencoded "/") can leave a piece of the
  // credentials where the host should be: then no host is shown at all.
  const target = credentialLike
    ? "(the host in DATABASE_URL could not be read; check that the password is percent-encoded)"
    : `"${hosts.filter((host) => !isLocal(host)).join(", ")}"`;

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
        `Refusing to connect to the non-local database ${target} without TLS ` +
          `(sslmode=${requested}). Remove sslmode from DATABASE_URL (TLS is then enforced) or ` +
          "use sslmode=require or sslmode=verify-full.",
      );
    default:
      throw new Error(
        `Unknown sslmode "${requested}" in DATABASE_URL for the database ${target}. ` +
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
