import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type postgres from "postgres";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  explain,
  measureScenario,
  toMarkdown,
  writeReport,
  type CapturingDb,
  type QueryMeasurement,
} from "./harness";
import type { ExplainResult } from "./plan";

const plan: ExplainResult = {
  Plan: {
    "Node Type": "Seq Scan",
    "Relation Name": "tasks",
    "Actual Rows": 20_000,
    "Actual Loops": 1,
    "Shared Hit Blocks": 90,
    "Shared Read Blocks": 2,
  },
  "Planning Time": 0.4,
  "Execution Time": 12.34,
};

/** A client that answers every EXPLAIN with `plans` in turn (the last one repeats). */
function fakeClient(plans: ExplainResult[]) {
  let calls = 0;
  const unsafe = vi.fn(async () => [
    { "QUERY PLAN": [plans[Math.min(calls++, plans.length - 1)]] },
  ]);
  return { client: { unsafe } as unknown as postgres.Sql, unsafe };
}

describe("explain", () => {
  it("runs EXPLAIN ANALYZE with the values of the query and returns the plan", async () => {
    const { client, unsafe } = fakeClient([plan]);
    await expect(explain(client, "select 1 where $1", ["x"])).resolves.toEqual(plan);
    expect(unsafe).toHaveBeenCalledWith(
      "explain (analyze, buffers, format json) select 1 where $1",
      ["x"],
    );
  });

  it("fails clearly when the database returns no plan", async () => {
    const client = { unsafe: async () => [{ "QUERY PLAN": [] }] } as unknown as postgres.Sql;
    await expect(explain(client, "select 1")).rejects.toThrow("EXPLAIN returned no plan.");
  });
});

describe("measureScenario", () => {
  it("records the queries of the scenario and measures the median plan of each", async () => {
    // Three runs per query: 30 ms, 10 ms and 20 ms; the median is 20 ms.
    const runs = [30, 10, 20].map((ms) => ({ ...plan, "Execution Time": ms }));
    const { client, unsafe } = fakeClient(runs);
    const source = (): CapturingDb => {
      const captured: CapturingDb["captured"] = [];
      return { db: { captured } as unknown as CapturingDb["db"], captured };
    };
    const work = vi.fn(async (db: CapturingDb["db"]) => {
      (db as unknown as { captured: CapturingDb["captured"] }).captured.push({
        text: "select * from tasks",
        params: [],
      });
      return { rows: 7 };
    });

    const result = await measureScenario(client, "demo", work, source);

    // One warm-up run and three measured runs of the scenario; the warm-up is not measured.
    expect(work).toHaveBeenCalledTimes(4);
    expect(unsafe).toHaveBeenCalledTimes(3);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      scenario: "demo",
      query: 1,
      sql: "select * from tasks",
      executionMs: 20,
      planningMs: 0.4,
      rows: 7,
      bufferHits: 90,
      bufferReads: 2,
      seqScans: [{ table: "tasks", rows: 20_000 }],
      indexes: [],
      plan: "Seq Scan on tasks",
    });
  });
});

const measurement: QueryMeasurement = {
  scenario: "overview, tab invoiced",
  query: 4,
  sql: "select 1",
  executionMs: 1.84,
  planningMs: 0.5,
  scenarioWallMs: 53.449,
  rows: 50,
  bufferHits: 12,
  bufferReads: 0,
  seqScans: [{ table: "tasks", rows: 250_000 }],
  indexes: [],
  plan: "Seq Scan on tasks",
};

describe("toMarkdown", () => {
  it("makes a table with one row per query, times rounded to a tenth of a millisecond", () => {
    const markdown = toMarkdown("Title", [measurement, { ...measurement, seqScans: [] }]);
    expect(markdown).toContain("### Title");
    expect(markdown).toContain(
      "| overview, tab invoiced | 4 | 1.8 | 0.5 | 53.4 | 12/0 | tasks (250000) | Seq Scan on tasks |",
    );
    expect(markdown).toContain("| 12/0 | - | Seq Scan on tasks |");
  });
});

describe("writeReport", () => {
  const directory = mkdtempSync(join(tmpdir(), "volume-report-"));
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("writes JSON and Markdown under test-results/volume and appends to the step summary", () => {
    vi.spyOn(process, "cwd").mockReturnValue(directory);
    const summary = join(directory, "summary.md");
    vi.stubEnv("GITHUB_STEP_SUMMARY", summary);

    writeReport("demo", "Demo", [measurement]);

    const json = JSON.parse(readFileSync(join(directory, "test-results/volume/demo.json"), "utf8"));
    expect(json[0].scenario).toBe("overview, tab invoiced");
    expect(readFileSync(join(directory, "test-results/volume/demo.md"), "utf8")).toContain(
      "### Demo",
    );
    expect(readFileSync(summary, "utf8")).toContain("### Demo");
    rmSync(directory, { recursive: true, force: true });
  });
});
