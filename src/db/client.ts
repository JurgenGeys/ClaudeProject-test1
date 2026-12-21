import "server-only";

import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { resolveDatabaseConnection } from "./database-ssl";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema> & {
  $client: postgres.Sql;
};

/**
 * The pool of one server instance. postgres.js opens up to 10 connections per client by default and
 * keeps them for ever. On Vercel every instance (and every cold start) makes its own client, so the
 * database sees `instances x max` connections, and an instance that has gone quiet still holds
 * them. A Supabase project allows a limited number of connections (a few dozen directly, a few
 * hundred through the pooler, depending on the plan; see docs/tech-stack.md), and the client of a
 * small company has at most about 25 people using it at the same time.
 *
 * - `max: 5`: a request sends at most three queries at once (the task overview counts and lists in
 *   parallel); the queries take milliseconds (docs/quality/performance-2026-12.md), so five
 *   connections serve many requests at the same time. A sixth waits for a free one, which costs
 *   far less than the extra connection that would hit the limit of the database.
 * - `idle_timeout: 20`: a connection that was not used for 20 seconds is closed (seconds, as the
 *   driver wants it) and opened again on the next query, so a quiet instance holds none.
 */
export const DATABASE_POOL_OPTIONS = { max: 5, idle_timeout: 20 } as const;

// In development, hot reload re-evaluates this module. Keeping the client on
// globalThis stops every reload from opening a new connection pool.
const globalForDb = globalThis as unknown as { __database?: Database };

let database: Database | undefined;

/**
 * Returns the shared Drizzle client. The connection is created on first use, so
 * importing this module (for example during `next build`) never needs DATABASE_URL.
 */
export function getDb(): Database {
  const existing = database ?? globalForDb.__database;
  if (existing) {
    return existing;
  }

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and fill in the connection string.",
    );
  }

  // TLS with full certificate verification is enforced for every non-local database; throws when
  // the URL disables it (ADR-0006).
  const connection = resolveDatabaseConnection(url);
  // `prepare: false` keeps the client compatible with Supabase's transaction pooler.
  database = drizzle(
    postgres(connection.url, {
      ...DATABASE_POOL_OPTIONS,
      prepare: false,
      ...(connection.ssl ? { ssl: connection.ssl } : {}),
    }),
    { schema },
  );
  if (process.env.NODE_ENV !== "production") {
    globalForDb.__database = database;
  }
  return database;
}
