import { describe, expect, it } from "vitest";

import { allNodes, buffersRead, indexesUsed, seqScans, summarizePlan, type PlanNode } from "./plan";

// The shape of a real plan: a join with one table read in full and one through an index.
const plan: PlanNode = {
  "Node Type": "Limit",
  "Shared Hit Blocks": 120,
  "Shared Read Blocks": 4,
  Plans: [
    {
      "Node Type": "Nested Loop",
      Plans: [
        {
          "Node Type": "Seq Scan",
          "Relation Name": "customers",
          "Actual Rows": 3000,
          "Actual Loops": 1,
        },
        {
          "Node Type": "Index Scan",
          "Relation Name": "tasks",
          "Index Name": "tasks_customer_idx",
        },
        {
          "Node Type": "Parallel Seq Scan",
          "Relation Name": "tasks",
          "Actual Rows": 1000,
          "Rows Removed by Filter": 79_000,
          "Actual Loops": 3,
        },
      ],
    },
  ],
};

describe("plan helpers", () => {
  it("lists every node, the root first", () => {
    expect(allNodes(plan).map((node) => node["Node Type"])).toEqual([
      "Limit",
      "Nested Loop",
      "Seq Scan",
      "Index Scan",
      "Parallel Seq Scan",
    ]);
  });

  it("sums the rows that sequential scans touch per table, parallel loops included", () => {
    expect(seqScans(plan, 1)).toEqual([
      { table: "customers", rows: 3000 },
      { table: "tasks", rows: 240_000 },
    ]);
    expect(seqScans({ "Node Type": "Result" }, 1)).toEqual([]);
  });

  it("leaves out scans below the minimum, so a small table is not a finding", () => {
    expect(seqScans(plan, 10_000)).toEqual([{ table: "tasks", rows: 240_000 }]);
  });

  it("names a sequential scan without a relation instead of hiding it", () => {
    expect(seqScans({ "Node Type": "Seq Scan", "Actual Rows": 50_000 }, 10_000)).toEqual([
      { table: "(unknown)", rows: 50_000 },
    ]);
  });

  it("lists the indexes that are used", () => {
    expect(indexesUsed(plan)).toEqual(["tasks_customer_idx"]);
  });

  it("reads the buffers of the root node", () => {
    expect(buffersRead(plan)).toEqual({ hit: 120, read: 4 });
    expect(buffersRead({ "Node Type": "Result" })).toEqual({ hit: 0, read: 0 });
  });

  it("summarizes how each table is read", () => {
    expect(summarizePlan(plan)).toBe(
      "Seq Scan on customers; Index Scan using tasks_customer_idx on tasks; Parallel Seq Scan on tasks",
    );
  });
});
