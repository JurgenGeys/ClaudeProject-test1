/**
 * Helpers to read the output of `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)`, for the volume tests
 * (`*.volume.test.ts`). No database access here: they take the parsed JSON, so they are unit
 * tested in `plan.test.ts`.
 */

/** The parts of a plan node that the volume tests look at. */
export type PlanNode = {
  "Node Type": string;
  "Relation Name"?: string;
  "Index Name"?: string;
  "Actual Total Time"?: number;
  "Actual Rows"?: number;
  "Actual Loops"?: number;
  "Rows Removed by Filter"?: number;
  "Shared Hit Blocks"?: number;
  "Shared Read Blocks"?: number;
  Plans?: PlanNode[];
};

/** One element of the array that `EXPLAIN (FORMAT JSON)` returns. */
export type ExplainResult = {
  Plan: PlanNode;
  "Planning Time": number;
  "Execution Time": number;
};

/** Every node of the plan, the root first. */
export function allNodes(node: PlanNode): PlanNode[] {
  return [node, ...(node.Plans ?? []).flatMap(allNodes)];
}

/** A table that a plan reads in full, and how many rows that touched (kept or filtered away). */
export type SeqScan = { table: string; rows: number };

/**
 * The sequential scans (also the parallel kind) that touch at least `minRows` rows, summed per
 * table. A scan of a few thousand rows is cheap and often the right plan (a small table, or a
 * `LIMIT 1`); the scans that matter are the ones that read tens of thousands of rows.
 */
export function seqScans(plan: PlanNode, minRows: number): SeqScan[] {
  const perTable = new Map<string, number>();
  for (const node of allNodes(plan)) {
    if (!node["Node Type"].endsWith("Seq Scan")) {
      continue;
    }
    // Rows and loops are averages per loop in a parallel plan; the product is the total.
    const rows =
      ((node["Actual Rows"] ?? 0) + (node["Rows Removed by Filter"] ?? 0)) *
      (node["Actual Loops"] ?? 1);
    const table = node["Relation Name"] ?? "(unknown)";
    perTable.set(table, (perTable.get(table) ?? 0) + rows);
  }
  return [...perTable]
    .filter(([, rows]) => rows >= minRows)
    .map(([table, rows]) => ({ table, rows: Math.round(rows) }));
}

/** The indexes that the plan uses, once each. */
export function indexesUsed(plan: PlanNode): string[] {
  const names = allNodes(plan).flatMap((node) =>
    node["Index Name"] === undefined ? [] : [node["Index Name"]],
  );
  return [...new Set(names)];
}

/** The buffers (8 kB pages) that the plan read: found in the cache and fetched from disk. */
export function buffersRead(plan: PlanNode): { hit: number; read: number } {
  return {
    hit: plan["Shared Hit Blocks"] ?? 0,
    read: plan["Shared Read Blocks"] ?? 0,
  };
}

/** A short line for a report: how each table is read, e.g. `Seq Scan on tasks; Index Scan using x on tasks`. */
export function summarizePlan(plan: PlanNode): string {
  const lines = allNodes(plan).flatMap((node) => {
    const type = node["Node Type"];
    const table = node["Relation Name"];
    if (table === undefined) {
      return [];
    }
    const index = node["Index Name"];
    return [index ? `${type} using ${index} on ${table}` : `${type} on ${table}`];
  });
  return [...new Set(lines)].join("; ");
}
