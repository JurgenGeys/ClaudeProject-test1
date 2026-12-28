/**
 * Reading the price list for the back office (design facturatie F1). It holds prices, so nothing
 * of the technician may use it (A72).
 */
import "server-only";

import { asc, eq, sql } from "drizzle-orm";

import type { Database } from "@/db/client";
import { priceItems, priceVersions, profiles } from "@/db/schema";

import type { PriceItemKind, Unit } from "./constants";
import { versionOnDay } from "./prices";

export type PriceHistoryEntry = {
  id: string;
  /** `YYYY-MM-DD`. */
  validFrom: string;
  unitPriceCents: number;
  createdAt: Date;
  createdByName: string;
};

export type PriceListItem = {
  id: string;
  description: string;
  unit: Unit;
  articleCode: string | null;
  isActive: boolean;
  /** `updated_at`, for the version check of a change (ADR-0003). */
  version: string;
  /** The price that counts today, `null` when there is none yet. */
  current: PriceHistoryEntry | null;
  /** The first price with a later date. */
  planned: PriceHistoryEntry | null;
  /** Every version, the newest date first. */
  history: PriceHistoryEntry[];
};

export type PriceList = { rate: PriceListItem | null; materials: PriceListItem[] };

type ItemRow = Omit<PriceListItem, "current" | "planned" | "history">;

export function toPriceListItem(
  item: ItemRow,
  versions: readonly PriceHistoryEntry[],
  today: string,
): PriceListItem {
  const history = [...versions].sort(
    (a, b) =>
      b.validFrom.localeCompare(a.validFrom) || b.createdAt.getTime() - a.createdAt.getTime(),
  );
  const nextDay = history.findLast((version) => version.validFrom > today)?.validFrom;
  return {
    ...item,
    current: versionOnDay(history, today),
    planned: nextDay ? versionOnDay(history, nextDay) : null,
    history,
  };
}

const itemVersion = sql<string>`to_char(${priceItems.updatedAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;

/**
 * The whole price list: the hourly rate and the materials with every price. A small KMO has at
 * most some hundreds of items, so search and tabs work on this in the browser.
 */
export async function queryPriceList(
  db: Pick<Database, "select">,
  today: string,
): Promise<PriceList> {
  const items = await db
    .select({
      id: priceItems.id,
      kind: priceItems.kind,
      description: priceItems.description,
      unit: priceItems.unit,
      articleCode: priceItems.articleCode,
      isActive: priceItems.isActive,
      version: itemVersion,
    })
    .from(priceItems)
    .orderBy(asc(sql`lower(${priceItems.description})`), asc(priceItems.id));
  const versions = await db
    .select({
      id: priceVersions.id,
      priceItemId: priceVersions.priceItemId,
      validFrom: priceVersions.validFrom,
      unitPriceCents: priceVersions.unitPriceCents,
      createdAt: priceVersions.createdAt,
      createdByName: profiles.fullName,
    })
    .from(priceVersions)
    .innerJoin(profiles, eq(profiles.id, priceVersions.createdBy));
  const byItem = Map.groupBy(versions, (version) => version.priceItemId);
  const historyOf = (itemId: string): PriceHistoryEntry[] =>
    (byItem.get(itemId) ?? []).map((version) => ({
      id: version.id,
      validFrom: version.validFrom,
      unitPriceCents: version.unitPriceCents,
      createdAt: version.createdAt,
      createdByName: version.createdByName,
    }));
  const list = (kind: PriceItemKind) =>
    items
      .filter((row) => row.kind === kind)
      .map((row) =>
        toPriceListItem(
          {
            id: row.id,
            description: row.description,
            unit: row.unit,
            articleCode: row.articleCode,
            isActive: row.isActive,
            version: row.version,
          },
          historyOf(row.id),
          today,
        ),
      );
  return { rate: list("labour")[0] ?? null, materials: list("material") };
}
