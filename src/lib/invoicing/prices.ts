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
 * The version that counts on `day` (`YYYY-MM-DD`): the one with the latest `validFrom` on or
 * before that day, and of two with the same date the one saved last. `null` when the item had no
 * price yet on that day.
 */
export function versionOnDay<T extends PriceVersion>(
  versions: readonly T[],
  day: string,
): T | null {
  let found: T | null = null;
  for (const version of versions) {
    if (version.validFrom <= day && (!found || isLater(version, found))) {
      found = version;
    }
  }
  return found;
}

/** The price in cents of `versionOnDay`; the day is that of the work, not of calculating. */
export function priceOnDay(versions: readonly PriceVersion[], day: string): number | null {
  return versionOnDay(versions, day)?.unitPriceCents ?? null;
}
