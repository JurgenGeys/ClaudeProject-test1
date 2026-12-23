/** How old the saved copy is, in words (design offline 4.1). Belgian time, clock of the phone. */
import { addDays } from "@/lib/tasks/my-tasks-groups";
import { brusselsDayKey, formatDate, formatTime } from "@/lib/time/format";

export type Freshness = {
  /** The last update was before 00:00 of the current day (US-42 AC-2). */
  isOutdated: boolean;
  /** `vandaag`, `gisteren` or `ma 21/12`. */
  day: string;
  /** `07:45`. */
  time: string;
};

export function freshnessOf(syncedAt: string, now: Date): Freshness {
  const today = brusselsDayKey(now);
  const syncDay = brusselsDayKey(syncedAt);
  let day = formatDate(syncedAt, { omitCurrentYear: true, now });
  if (syncDay === today) {
    day = "vandaag";
  } else if (syncDay === addDays(today, -1)) {
    day = "gisteren";
  }
  return { isOutdated: syncDay < today, day, time: formatTime(syncedAt) };
}
