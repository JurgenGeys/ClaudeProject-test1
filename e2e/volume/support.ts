import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Locator, Page } from "@playwright/test";
import postgres from "postgres";

import { assertLocalSupabase } from "../../src/lib/supabase/local-only";

/** One measured page: the median and the slowest of `runs` loads, after one warm-up load. */
export type PageTiming = {
  name: string;
  path: string;
  runs: number;
  /** From the start of the navigation until the first row of data is on screen. */
  readyMedianMs: number;
  readyMaxMs: number;
  /** The server's answer (time to first byte) and the end of the load event, as the browser saw them. */
  ttfbMedianMs: number;
  loadMedianMs: number;
  /** The size of the page: elements in the document, as the browser built it. */
  domNodes: number;
};

const RESULTS_DIRECTORY = join(process.cwd(), "test-results", "volume");
const TIMINGS_FILE = join(RESULTS_DIRECTORY, "e2e-timings.jsonl");

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

/**
 * Opens `path` once to warm up, then `runs` more times, and measures how long it takes until
 * `ready` (the first row of data) is visible. The page is signed in already. `waitUntil: "load"` is
 * the default of `goto`, so the answer, the scripts and the first render are in the time.
 */
export async function measurePage(
  page: Page,
  name: string,
  path: string,
  ready: Locator,
  runs = 5,
): Promise<PageTiming> {
  await page.goto(path);
  await ready.waitFor({ state: "visible" });

  const ready_ms: number[] = [];
  const ttfb: number[] = [];
  const load: number[] = [];
  let domNodes = 0;
  for (let run = 0; run < runs; run += 1) {
    const started = performance.now();
    await page.goto(path);
    await ready.waitFor({ state: "visible" });
    ready_ms.push(performance.now() - started);
    const navigation = await page.evaluate(() => {
      const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
      return {
        ttfb: entry?.responseStart ?? 0,
        load: entry?.loadEventEnd ?? 0,
        nodes: document.querySelectorAll("*").length,
      };
    });
    ttfb.push(navigation.ttfb);
    load.push(navigation.load);
    domNodes = navigation.nodes;
  }
  const timing: PageTiming = {
    name,
    path,
    runs,
    readyMedianMs: median(ready_ms),
    readyMaxMs: Math.max(...ready_ms),
    ttfbMedianMs: median(ttfb),
    loadMedianMs: median(load),
    domNodes,
  };
  recordTiming(timing);
  return timing;
}

/** Adds a measurement to `test-results/volume/e2e-timings.jsonl`; the global teardown makes the table. */
export function recordTiming(timing: PageTiming | ExportTiming): void {
  mkdirSync(RESULTS_DIRECTORY, { recursive: true });
  appendFileSync(TIMINGS_FILE, `${JSON.stringify(timing)}\n`);
}

/** A measured CSV download: how long the answer took and how big the file is. */
export type ExportTiming = {
  name: string;
  path: string;
  downloadMs: number;
  bytes: number;
  lines: number;
};

/** Reads everything that was recorded in this run and writes the Markdown table (also to the job summary). */
export function writeE2eReport(): void {
  let lines: string[];
  try {
    lines = readFileSync(TIMINGS_FILE, "utf8").split("\n").filter(Boolean);
  } catch {
    return;
  }
  const all = lines.map((line) => JSON.parse(line) as PageTiming | ExportTiming);
  const pages = all.filter((entry): entry is PageTiming => "readyMedianMs" in entry);
  const exports = all.filter((entry): entry is ExportTiming => "downloadMs" in entry);
  const round = (value: number) => Math.round(value);
  const markdown = [
    "### Volume test: page loads in the browser (production build, 250 000 tasks)",
    "",
    "| Page | Path | Data on screen, median (ms) | Slowest (ms) | Server answer (ms) | Load event (ms) | Elements in page |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: |",
    ...pages.map(
      (p) =>
        `| ${p.name} | \`${p.path}\` | ${round(p.readyMedianMs)} | ${round(p.readyMaxMs)} | ${round(p.ttfbMedianMs)} | ${round(p.loadMedianMs)} | ${p.domNodes} |`,
    ),
    "",
    ...(exports.length > 0
      ? [
          "### Volume test: CSV export",
          "",
          "| Export | Path | Download (ms) | Size (kB) | Lines |",
          "| --- | --- | ---: | ---: | ---: |",
          ...exports.map(
            (e) =>
              `| ${e.name} | \`${e.path}\` | ${round(e.downloadMs)} | ${round(e.bytes / 1024)} | ${e.lines} |`,
          ),
          "",
        ]
      : []),
  ].join("\n");
  writeFileSync(join(RESULTS_DIRECTORY, "e2e-timings.md"), markdown);
  // Also in the log of the run: the summary of the job is easy to miss, the artifact needs a download.
  process.stdout.write(`\n${markdown}\n`);
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (summary) {
    appendFileSync(summary, `${markdown}\n`);
  }
}

/** Runs `work` on a short-lived connection to the local database (the same guard as the other e2e helpers). */
export async function withVolumeDb<T>(work: (db: postgres.Sql) => Promise<T>): Promise<T> {
  assertLocalSupabase(process.env);
  const client = postgres(process.env.DATABASE_URL as string, { max: 1, prepare: false });
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}

/** What the page specs need to know about the volume data. */
export type VolumeSubjects = {
  /** A task with corrected hours, as the number in the address `/tasks/<number>`. */
  taskNumber: number;
  /** The customer with the most tasks (the heaviest customer page). */
  bigCustomerId: string;
  bigCustomerTasks: number;
  /** A full calendar month and year in the past, for the period filter and the export. */
  month: { from: string; to: string };
  year: { from: string; to: string };
};

export async function readVolumeSubjects(): Promise<VolumeSubjects> {
  return withVolumeDb(async (db) => {
    const [task] = await db<{ number: number }[]>`
      select t.number from tasks t join task_completions c on c.task_id = t.id
      where c.corrected_minutes is not null and t.status = 'invoiced'
      order by t.scheduled_date desc offset 3000 limit 1`;
    const [customer] = await db<{ id: string; total: number }[]>`
      select customer_id as id, count(*)::int as total from tasks
      group by customer_id order by count(*) desc limit 1`;
    const [now] = await db<{ year: number }[]>`select extract(year from now())::int as year`;
    const lastYear = (now?.year ?? 2026) - 1;
    if (!task || !customer) {
      throw new Error("The volume data is missing: run `pnpm volume:seed` first.");
    }
    return {
      taskNumber: task.number,
      bigCustomerId: customer.id,
      bigCustomerTasks: customer.total,
      month: { from: `${lastYear}-03-01`, to: `${lastYear}-03-31` },
      year: { from: `${lastYear}-01-01`, to: `${lastYear}-12-31` },
    };
  });
}
