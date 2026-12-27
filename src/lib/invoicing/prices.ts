/** Which price of an item counts for a task (US-63 AC-8, assumption A65). Pure. */

export interface PriceVersion {
  /** `YYYY-MM-DD`. */
  validFrom: string;
  unitPriceCents: number;
  createdAt: Date;
}

function isLater(candidate: PriceVersion, current: PriceVersion): boolean {
  if (candidate.validFrom !== current.validFrom) {
    return candidate.validFrom > current.validFrom;
  }
  return candidate.createdAt > current.createdAt;
}

/**
 * The price in cents on `day` (`YYYY-MM-DD`, the day of the work in Belgian time, not the day of
 * calculating): the version with the latest `validFrom` on or before that day, and of two with the
 * same date the one saved last. `null` when the item had no price yet on that day.
 */
export function priceOnDay(versions: readonly PriceVersion[], day: string): number | null {
  let found: PriceVersion | null = null;
  for (const version of versions) {
    if (version.validFrom <= day && (!found || isLater(version, found))) {
      found = version;
    }
  }
  return found?.unitPriceCents ?? null;
}
