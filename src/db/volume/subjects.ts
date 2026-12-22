import type postgres from "postgres";

// What the two volume suites (the query test and the browser test) both need: the median of a
// list of timings, and which rows of the volume data to look at. One place, so the two suites
// cannot pick different data. No `@/` imports: the Playwright specs import this file by path.

/** The middle value of a list (the upper one for an even count); 0 for an empty list. */
export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

/** The rows of the volume data that the measurements look at. */
export type VolumeSubjects = {
  /** The technician with the most tasks (the heaviest "Mijn taken"). */
  technicianId: string;
  /** A customer in the middle of the list. */
  customerId: string;
  /** The customer with the most tasks (the heaviest customer page). */
  bigCustomerId: string;
  bigCustomerTasks: number;
  /** An invoiced task with corrected hours, far down the list. */
  taskId: string;
  taskNumber: number;
  /** A calendar year, month and week in the past, for the period filter and the export. */
  year: { from: string; to: string };
  month: { from: string; to: string };
  week: { from: string; to: string };
};

/** Reads the subjects from a database that holds the volume seed. Throws when it does not. */
export async function readVolumeSubjects(db: postgres.Sql): Promise<VolumeSubjects> {
  const [technician] = await db<{ id: string }[]>`
    select assignee_id as id from tasks where assignee_id is not null
    group by assignee_id order by count(*) desc limit 1`;
  const [bigCustomer] = await db<{ id: string; total: number }[]>`
    select customer_id as id, count(*)::int as total from tasks
    group by customer_id order by count(*) desc limit 1`;
  const [customer] = await db<{ id: string }[]>`
    select id from customers order by id offset 1500 limit 1`;
  const [task] = await db<{ id: string; number: number }[]>`
    select t.id, t.number from tasks t join task_completions c on c.task_id = t.id
    where c.corrected_minutes is not null and t.status = 'invoiced'
    order by t.scheduled_date desc offset 3000 limit 1`;
  const [now] = await db<{ year: number }[]>`select extract(year from now())::int as year`;
  if (!technician || !bigCustomer || !customer || !task) {
    throw new Error("The volume data is missing: run `pnpm volume:seed` first.");
  }
  const lastYear = (now?.year ?? 2026) - 1;
  return {
    technicianId: technician.id,
    customerId: customer.id,
    bigCustomerId: bigCustomer.id,
    bigCustomerTasks: bigCustomer.total,
    taskId: task.id,
    taskNumber: task.number,
    year: { from: `${lastYear}-01-01`, to: `${lastYear}-12-31` },
    month: { from: `${lastYear}-03-01`, to: `${lastYear}-03-31` },
    week: { from: `${lastYear}-03-10`, to: `${lastYear}-03-16` },
  };
}
