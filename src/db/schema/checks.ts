import { sql, type SQLWrapper } from "drizzle-orm";

/** A `time` column holds a whole quarter of an hour: no other minutes, no seconds. */
export function isQuarterHour(column: SQLWrapper) {
  return sql`extract(epoch from ${column}) % 900 = 0`;
}
