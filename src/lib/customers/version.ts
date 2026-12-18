import { sql } from "drizzle-orm";

import { customers } from "@/db/schema";

/**
 * `customers.updated_at` as the version of a customer, in the same format as `taskVersion`:
 * `2026-11-25T18:44:00.123456Z` (UTC, microseconds). The page carries it in the edit form; the
 * server compares it to see that nobody else changed the customer meanwhile. An explicit format:
 * `updated_at::text` would follow the DateStyle and TimeZone of the session, `to_char` does not,
 * and `...Z` is read back exactly.
 */
export const customerVersion = sql<string>`to_char(${customers.updatedAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;
