import { readFileSync } from "node:fs";
import { join } from "node:path";

import { sql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { queryCustomerDetail, queryCustomerList } from "@/lib/customers/list";
import { findCustomers } from "@/lib/customers/search";
import { queryExportRows } from "@/lib/export/query";
import { queryPriceList } from "@/lib/invoicing/price-list";
import {
  countOtherOpenTasks,
  queryCalendarTasks,
  queryUnplannedTasks,
} from "@/lib/planning/calendar";
import { queryDayStarts } from "@/lib/planning/day-starts";
import { queryTaskDetail } from "@/lib/tasks/detail";
import { queryMaterialsForCompletion } from "@/lib/tasks/materials";
import { queryMyTasks } from "@/lib/tasks/my-tasks";
import { querySnapshotTasks } from "@/lib/tasks/offline-snapshot";
import { queryTaskOverview } from "@/lib/tasks/overview";
import { brusselsDayKey } from "@/lib/time/format";
import type { TaskOverviewFilters } from "@/lib/validation/task-overview";

import {
  measureScenario,
  type CapturingDb,
  SEQ_SCAN_FINDING_ROWS,
  writeReport,
  type QueryMeasurement,
} from "./harness";
import { readVolumeSubjects, type VolumeSubjects } from "./subjects";

// The heaviest queries of the application against the volume seed (`pnpm volume:seed`: 250 000
// tasks, 3 000 customers, 20 technicians, 10 years). For every screen the real query functions of
// the application run (their SQL is recorded as Drizzle sends it, so the test follows the code),
// and then `EXPLAIN (ANALYZE, BUFFERS)` of every query checks two things:
//
//  1. no table is read in full where an index belongs: a sequential scan over 10 000 rows or more
//     is a failure, unless the scenario names it as accepted, with the reason;
//  2. the time of each query stays under a generous limit (a regression of an index or a plan is
//     a factor of 10 or more, not 30 %; the limits leave room for a slow CI runner).
//
// The numbers go to `test-results/volume/db-queries.{json,md}` and to the summary of the CI job.
vi.mock("server-only", () => ({}));

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL is not set. Start the local Supabase, run `pnpm db:migrate` and `pnpm volume:seed`.",
  );
}

/** Per query (the `Execution Time` of EXPLAIN ANALYZE), on the median of three runs. */
const QUERY_BUDGET_MS = 200;
/** Per scenario: all its queries one after the other, through the driver, as a screen sends them. */
const SCENARIO_BUDGET_MS = 500;
/** For the screens that are known to be heavier (see `HEAVY` below). */
const HEAVY_QUERY_BUDGET_MS = 1500;
const HEAVY_SCENARIO_BUDGET_MS = 3000;

/** A sequential scan on a big table that is accepted, for the queries whose text matches. */
type AcceptedScan = { query: RegExp; table: string; reason: string };

const COUNT_ALL_TASKS: AcceptedScan = {
  query: /^select "tasks"\."status", count\(\*\)::int from "tasks"( where [^g]*)? group by/,
  table: "tasks",
  reason:
    "The numbers on the tabs count every task: no index avoids reading them all (about 50 ms at 250 000 tasks, growing in step with the table).",
};

/**
 * The count of the tabs Afgewerkt and Gefactureerd goes through the completion, so that the number
 * is what the tab shows. Without a filter that is a count of all completions (one pass over
 * `task_completions`, about 20 ms) and a join of the tasks that are not invoiced; every page view
 * pays it, so every scenario that reads the counts accepts it. It grows in step with the table.
 */
const COUNT_THROUGH_COMPLETIONS: AcceptedScan[] = [
  {
    query: /^select count\(\*\)::int from "task_completions"$/,
    table: "task_completions",
    reason:
      "All completions are counted, to get the number of Gefactureerd without joining 235 000 invoiced tasks.",
  },
  {
    query: /^select "tasks"\."status", count\(\*\)::int from "tasks" inner join "task_completions"/,
    table: "task_completions",
    reason:
      "The 15 000 tasks that are not invoiced are joined with their completions: the planner may look each one up in the index (a few ms) or read all completions once in a hash join (about 20 ms); both are cheap, and which one it takes depends on the machine.",
  },
];

const TECHNICIAN_COMPLETIONS: AcceptedScan = {
  query: /^select "tasks"\."status", count\(\*\)::int from "tasks" inner join "task_completions"/,
  table: "task_completions",
  reason:
    "The busiest technician has about 10 % of all tasks: a hash join over the completions is cheaper than 25 000 lookups, so the planner reads them all (about 50 ms).",
};

const YEAR_OF_COMPLETIONS: AcceptedScan = {
  query: /^select "tasks"\."status", count\(\*\)::int from "tasks" inner join "task_completions"/,
  table: "tasks",
  reason:
    "A year is about 21 000 of the 250 000 completions (8 %): a hash join over the tasks is cheaper than 21 000 lookups, so the planner reads them all (about 85 ms).",
};

type Scenario = {
  name: string;
  work: (db: CapturingDb["db"]) => Promise<{ rows: number }>;
  accepted?: AcceptedScan[];
  /** A screen that is known to be heavier, with the reason; it gets the larger limits. */
  heavy?: string;
};

let client: postgres.Sql;
const measurements: QueryMeasurement[] = [];

let subject: VolumeSubjects;

beforeAll(async () => {
  client = postgres(url!, { max: 1, prepare: false });
  const [tasks] = await client`select count(*)::int as total from tasks`;
  if ((tasks?.total ?? 0) < 200_000) {
    throw new Error(
      `The volume seed is missing: the database holds ${tasks?.total} tasks, a volume test needs ` +
        "about 250 000. Run `pnpm volume:seed` on a fresh database.",
    );
  }
  subject = await readVolumeSubjects(client);
});

afterAll(async () => {
  if (measurements.length > 0) {
    writeReport("db-queries", "Volume test: queries on 250 000 tasks", measurements);
  }
  await client.end();
});

const NO_FILTERS = { technician: null, from: null, to: null, page: 1 } as const;

function overview(filters: Partial<TaskOverviewFilters> & Pick<TaskOverviewFilters, "tab">) {
  return (db: Parameters<typeof queryTaskOverview>[0]) =>
    queryTaskOverview(db, { ...NO_FILTERS, ...filters }).then((result) => ({
      rows: result.rows.length,
    }));
}

const HEAVY_PERIOD =
  "The period filter of the tabs Actief and Alle is one condition over two tables (planned day for most statuses, day of completing for Afgewerkt and Gefactureerd), which no index can serve; see docs/quality/performance-2026-12.md.";

function taskScenarios(): Scenario[] {
  const tabs = [
    "active",
    "open",
    "assigned",
    "picked_up",
    "completed",
    "invoiced",
    "cancelled",
    "all",
  ] as const;
  return [
    ...tabs.map((tab) => ({
      name: `overview, tab ${tab}`,
      work: overview({ tab }),
      accepted: [COUNT_ALL_TASKS],
    })),
    {
      name: "overview, invoiced, page 40",
      work: overview({ tab: "invoiced", page: 40 }),
      accepted: [COUNT_ALL_TASKS],
    },
    {
      name: "overview, invoiced, technician",
      work: overview({ tab: "invoiced", technician: subject.technicianId }),
      accepted: [TECHNICIAN_COMPLETIONS],
    },
    {
      name: "overview, active, technician",
      work: overview({ tab: "active", technician: subject.technicianId }),
      accepted: [TECHNICIAN_COMPLETIONS],
    },
    {
      name: "overview, invoiced, one month",
      work: overview({ tab: "invoiced", ...subject.month }),
    },
    {
      name: "overview, completed, technician and month",
      work: overview({ tab: "completed", technician: subject.technicianId, ...subject.month }),
    },
    {
      name: "overview, cancelled, one year",
      work: overview({ tab: "cancelled", ...subject.year }),
      accepted: [YEAR_OF_COMPLETIONS],
    },
    {
      name: "overview, active, one week",
      work: overview({ tab: "active", ...subject.week }),
      accepted: [
        {
          query: /^select "tasks"\."id"/,
          table: "task_completions",
          reason:
            "The list joins the completions of the 1 600 active tasks: the planner reads all completions once with a hash join (about 40 ms) instead of 1 600 lookups. Borderline; the time limit is what counts.",
        },
      ],
    },
    {
      name: "overview, all, one year",
      work: overview({ tab: "all", ...subject.year }),
      heavy: HEAVY_PERIOD,
      accepted: [
        YEAR_OF_COMPLETIONS,
        { query: /^select "tasks"\."id"/, table: "task_completions", reason: HEAVY_PERIOD },
      ],
    },
  ];
}

function otherScenarios(): Scenario[] {
  const text = (value: string) =>
    ({
      name: `customer search "${value}"`,
      work: (db: CapturingDb["db"]) =>
        findCustomers(db, value).then((found) => ({ rows: found.length })),
    }) satisfies Scenario;
  return [
    {
      name: "calendar, one day",
      work: (db) =>
        queryCalendarTasks(db, subject.week.from, subject.week.from).then((r) => ({
          rows: r.length,
        })),
    },
    {
      name: "calendar, one week",
      work: (db) =>
        queryCalendarTasks(db, subject.week.from, subject.week.to).then((r) => ({
          rows: r.length,
        })),
    },
    {
      name: "calendar, not planned",
      work: (db) =>
        queryUnplannedTasks(db, subject.week.from, subject.week.from, subject.week.to).then(
          (r) => ({
            rows: r.length,
          }),
        ),
    },
    {
      name: "calendar, open tasks outside the week",
      work: (db) =>
        countOtherOpenTasks(db, subject.week.from, subject.week.from, subject.week.to).then(
          (total) => ({ rows: total }),
        ),
    },
    {
      name: "calendar, other start times of one week",
      work: (db) =>
        queryDayStarts(db, subject.week.from, subject.week.to).then((r) => ({ rows: r.length })),
    },
    {
      name: "my tasks, todo (busiest technician)",
      work: (db) =>
        queryMyTasks(db, subject.technicianId, "todo", new Date()).then((r) => ({
          rows: r.tasks.length,
        })),
    },
    {
      name: "offline snapshot (busiest technician)",
      work: (db) =>
        querySnapshotTasks(db, subject.technicianId, brusselsDayKey(new Date())).then((r) => ({
          rows: r.length,
        })),
    },
    {
      name: "my tasks, done (busiest technician)",
      work: (db) =>
        queryMyTasks(db, subject.technicianId, "done", new Date()).then((r) => ({
          rows: r.tasks.length,
        })),
      accepted: [
        {
          query: /^select/,
          table: "task_completions",
          reason:
            "About 1 100 of 235 000 completions are from the last 30 days: close to the point where the planner prefers a parallel sequential scan (about 20 ms) over the index on completed_at. Either is fine; the time limit is what counts.",
        },
      ],
    },
    text("peeters"),
    text("014 41"),
    text("Turnhout"),
    text("zzzz"),
    {
      name: "customer list, page 1",
      work: (db) =>
        queryCustomerList(db, { q: "", page: 1 }).then((r) => ({ rows: r.rows.length })),
    },
    {
      name: "customer list, page 30",
      work: (db) =>
        queryCustomerList(db, { q: "", page: 30 }).then((r) => ({ rows: r.rows.length })),
    },
    {
      name: 'customer list, search "peeters"',
      work: (db) =>
        queryCustomerList(db, { q: "peeters", page: 1 }).then((r) => ({ rows: r.rows.length })),
    },
    {
      name: "customer detail, average customer",
      work: (db) =>
        queryCustomerDetail(db, subject.customerId).then((r) => ({ rows: r?.tasks.length ?? 0 })),
    },
    {
      name: "customer detail, biggest customer",
      work: (db) =>
        queryCustomerDetail(db, subject.bigCustomerId).then((r) => ({
          rows: r?.tasks.length ?? 0,
        })),
    },
    {
      name: "task detail (a task with a correction)",
      work: (db) => queryTaskDetail(db, subject.taskNumber).then((r) => ({ rows: r ? 1 : 0 })),
    },
    {
      name: "price list (F1)",
      work: (db) =>
        queryPriceList(db, brusselsDayKey(new Date())).then((r) => ({ rows: r.materials.length })),
    },
    {
      name: "material search (T3)",
      work: (db) =>
        queryMaterialsForCompletion(db, "riaal 01").then((r) => ({ rows: r.materials.length })),
    },
    {
      name: "export, one month, all",
      work: (db) =>
        queryExportRows(db, { ...subject.month, scope: "all" }).then((r) => ({ rows: r.length })),
    },
    {
      name: "export, one year, all",
      work: (db) =>
        queryExportRows(db, { ...subject.year, scope: "all" }).then((r) => ({ rows: r.length })),
      accepted: [
        {
          query: /^select/,
          table: "tasks",
          reason:
            "A year is about 21 000 of the 250 000 completions: a hash join over the tasks is cheaper than 21 000 lookups, so the planner reads them all (about 100 ms).",
        },
      ],
    },
  ];
}

/** The queries of the README section "Het auditlogboek raadplegen", with real ids filled in. */
function auditScenarios(): Scenario[] {
  const readme = readFileSync(join(process.cwd(), "README.md"), "utf8");
  const start = readme.indexOf("### Het auditlogboek raadplegen");
  const end = readme.indexOf("### Techniekers uitnodigen");
  const section = readme.slice(start, end);
  const queries = [...section.matchAll(/```sql\n([\s\S]*?)```/g)].map((match) =>
    match[1]!.trim().replace(/;$/, ""),
  );
  const placeholder = "00000000-0000-0000-0000-000000000000";
  return queries.map((query, index) => {
    const id = query.includes("object_type = 'task'") ? subject.taskId : subject.technicianId;
    const filled = query.replaceAll(placeholder, id);
    return {
      name: `audit query ${index + 1}: ${(/from (\w+)/.exec(query)?.[0] ?? "").trim()} ${/action\s*(?:=|in)\s*\(?'(\w+)'/.exec(query)?.[1] ?? ""}`.trim(),
      work: (db) => db.execute(sql.raw(filled)).then((rows) => ({ rows: rows.length })),
    };
  });
}

describe("the README holds the audit queries that are measured", () => {
  it("finds them (the test below is not vacuous)", () => {
    expect(auditScenarios().length).toBeGreaterThanOrEqual(8);
  });
});

describe("queries against the volume seed", () => {
  const scenarios = (): Scenario[] => [
    ...taskScenarios(),
    ...otherScenarios(),
    ...auditScenarios(),
  ];
  // `it.each` needs the names before `beforeAll` has run, so one test goes through all scenarios and
  // reports every violation at once (a failure per scenario would hide the others behind the first).
  it("keeps every query under its time limit and off a full scan of the big tables", async () => {
    const violations: string[] = [];
    for (const scenario of scenarios()) {
      const result = await measureScenario(client, scenario.name, scenario.work);
      measurements.push(...result);
      const queryBudget = scenario.heavy ? HEAVY_QUERY_BUDGET_MS : QUERY_BUDGET_MS;
      const scenarioBudget = scenario.heavy ? HEAVY_SCENARIO_BUDGET_MS : SCENARIO_BUDGET_MS;
      for (const m of result) {
        if (m.executionMs >= queryBudget) {
          violations.push(
            `${m.scenario} #${m.query}: ${m.executionMs.toFixed(0)} ms, limit ${queryBudget} ms (${m.plan})`,
          );
        }
        for (const scan of m.seqScans) {
          const accepted = [...(scenario.accepted ?? []), ...COUNT_THROUGH_COMPLETIONS].some(
            (rule) => rule.table === scan.table && rule.query.test(m.sql),
          );
          if (scan.rows >= SEQ_SCAN_FINDING_ROWS && !accepted) {
            violations.push(
              `${m.scenario} #${m.query}: sequential scan of ${scan.table} (${scan.rows} rows read) where an index belongs`,
            );
          }
        }
      }
      const wall = result[0]?.scenarioWallMs ?? 0;
      if (wall >= scenarioBudget) {
        violations.push(
          `${scenario.name}: ${wall.toFixed(0)} ms in total, limit ${scenarioBudget} ms`,
        );
      }
    }
    expect(violations).toEqual([]);
  });
});
