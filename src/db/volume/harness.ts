import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type postgres from "postgres";

import * as schema from "@/db/schema";

import {
  buffersRead,
  indexesUsed,
  seqScans,
  type SeqScan,
  summarizePlan,
  type ExplainResult,
} from "./plan";

/** A query as Drizzle sends it: the text with `$1` placeholders and the values. */
export type CapturedQuery = { text: string; params: unknown[] };

/**
 * A sequential scan that touches this many rows or more is a finding. The tables that grow with the
 * years of the client (`tasks`, `task_completions`, `audit_events`) pass it long before the customers.
 */
export const SEQ_SCAN_FINDING_ROWS = 10_000;

/** What was measured for one query of a scenario. */
export type QueryMeasurement = {
  scenario: string;
  query: number;
  /** The text of the query as it was sent, to tell the queries of a scenario apart. */
  sql: string;
  executionMs: number;
  planningMs: number;
  /** Time of the whole scenario (all its queries, with the driver and the mapping), median of the runs. */
  scenarioWallMs: number;
  rows: number;
  bufferHits: number;
  bufferReads: number;
  /** Sequential scans that touch 1 000 rows or more. */
  seqScans: SeqScan[];
  indexes: string[];
  plan: string;
};

/** A Drizzle client that records every query it sends, with the queries it recorded. */
export type CapturingDb = {
  db: PostgresJsDatabase<typeof schema>;
  captured: CapturedQuery[];
};

/** A Drizzle client on `client` that records every query it sends, with its values. */
export function capturingDb(client: postgres.Sql): CapturingDb {
  const captured: CapturedQuery[] = [];
  const db = drizzle(client, {
    schema,
    logger: {
      logQuery(text: string, params: unknown[]) {
        captured.push({ text, params });
      },
    },
  });
  return { db, captured };
}

/** `EXPLAIN (ANALYZE, BUFFERS)` of one query with its values; returns the parsed plan. */
export async function explain(
  client: postgres.Sql,
  text: string,
  params: unknown[] = [],
): Promise<ExplainResult> {
  const rows = await client.unsafe<{ "QUERY PLAN": ExplainResult[] }[]>(
    `explain (analyze, buffers, format json) ${text}`,
    params as postgres.ParameterOrJSON<never>[],
  );
  const result = rows[0]?.["QUERY PLAN"][0];
  if (!result) {
    throw new Error("EXPLAIN returned no plan.");
  }
  return result;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

/** How often a query is measured; the median counts, so one slow run (a cold cache) is not the result. */
const RUNS = 3;

/**
 * Runs `work` once to warm the caches, records the queries it sends, then measures: the median
 * of `RUNS` runs of the whole scenario, and of `EXPLAIN ANALYZE` of every query it sent.
 */
export async function measureScenario(
  client: postgres.Sql,
  scenario: string,
  work: (db: CapturingDb["db"]) => Promise<{ rows: number }>,
  source: (client: postgres.Sql) => CapturingDb = capturingDb,
): Promise<QueryMeasurement[]> {
  const { db, captured } = source(client);
  await work(db);
  const queries = captured.splice(0);

  const walls: number[] = [];
  let rows = 0;
  for (let run = 0; run < RUNS; run += 1) {
    const started = performance.now();
    rows = (await work(db)).rows;
    walls.push(performance.now() - started);
  }
  captured.length = 0;

  const measurements: QueryMeasurement[] = [];
  for (const [index, query] of queries.entries()) {
    const plans: ExplainResult[] = [];
    for (let run = 0; run < RUNS; run += 1) {
      plans.push(await explain(client, query.text, query.params));
    }
    const middle = [...plans].sort((a, b) => a["Execution Time"] - b["Execution Time"])[
      Math.floor(plans.length / 2)
    ]!;
    const buffers = buffersRead(middle.Plan);
    measurements.push({
      scenario,
      query: index + 1,
      sql: query.text,
      executionMs: middle["Execution Time"],
      planningMs: middle["Planning Time"],
      scenarioWallMs: median(walls),
      rows,
      bufferHits: buffers.hit,
      bufferReads: buffers.read,
      seqScans: seqScans(middle.Plan, 1000),
      indexes: indexesUsed(middle.Plan),
      plan: summarizePlan(middle.Plan),
    });
  }
  return measurements;
}

const round = (value: number) => Math.round(value * 10) / 10;

/** The measurements as a Markdown table, for the step summary of the CI job and the report. */
export function toMarkdown(title: string, measurements: QueryMeasurement[]): string {
  const lines = [
    `### ${title}`,
    "",
    "| Scenario | Query | Execution (ms) | Planning (ms) | Whole scenario (ms) | Buffers hit/read | Sequential scan | Plan |",
    "| --- | --- | ---: | ---: | ---: | --- | --- | --- |",
    ...measurements.map(
      (m) =>
        `| ${m.scenario} | ${m.query} | ${round(m.executionMs)} | ${round(m.planningMs)} | ${round(m.scenarioWallMs)} | ${m.bufferHits}/${m.bufferReads} | ${m.seqScans.map((scan) => `${scan.table} (${scan.rows})`).join(", ") || "-"} | ${m.plan} |`,
    ),
    "",
  ];
  return lines.join("\n");
}

/** Writes the measurements to `test-results/volume/` (git-ignored) and, in CI, to the step summary. */
export function writeReport(name: string, title: string, measurements: QueryMeasurement[]): void {
  const directory = join(process.cwd(), "test-results", "volume");
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, `${name}.json`), JSON.stringify(measurements, null, 2));
  const markdown = toMarkdown(title, measurements);
  writeFileSync(join(directory, `${name}.md`), markdown);
  // Also in the log of the run: the summary of the job is easy to miss, the artifact needs a download.
  process.stdout.write(`\n${markdown}\n`);
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (summary) {
    writeFileSync(summary, `${markdown}\n`, { flag: "a" });
  }
}
