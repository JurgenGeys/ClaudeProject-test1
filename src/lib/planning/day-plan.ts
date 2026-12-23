/**
 * The calculation rules of one technician on one day (calendar design chapter 4), as pure
 * functions. Times are minutes since midnight, Belgian wall clock (A22).
 *
 * There is no travel time yet (rule 8): only the order (rule 1), the overlap with a travel time
 * of zero (rule 3) and the end of the day without a ride back (rule 6) apply.
 */

/** What the rules need of a task. */
export type DayTask = {
  number: number;
  /** `HH:MM`, the arrival at the customer (A25). */
  startTime: string;
  estimatedMinutes: number;
};

export type PlannedTask<T extends DayTask = DayTask> = T & {
  /** Start of the block, in minutes since midnight. */
  start: number;
  end: number;
  /** Minutes too little between this task and the one it overlaps, or `null` without overlap. */
  shortage: number | null;
  /** Place next to each other of blocks that overlap: column `lane` of `lanes`, from 0. */
  lane: number;
  lanes: number;
};

export type DayPlan<T extends DayTask = DayTask> = {
  tasks: PlannedTask<T>[];
  /** Arrival at the first task; `null` without tasks. */
  firstStart: number | null;
  /** End of the last task; `null` without tasks. */
  end: number | null;
  /** Number of tasks with a warning. */
  warnings: number;
};

const MINUTES_PER_DAY = 24 * 60;

/** `"07:30"` becomes 450. */
export function minutesOfDay(time: string): number {
  const [hours, minutes] = time.split(":");
  return Number(hours) * 60 + Number(minutes);
}

/** 450 becomes `"07:30"`. A block that runs past midnight starts again at `00:00`. */
export function formatClock(minutes: number): string {
  const ofDay = minutes % MINUTES_PER_DAY;
  const hours = String(Math.floor(ofDay / 60)).padStart(2, "0");
  return `${hours}:${String(ofDay % 60).padStart(2, "0")}`;
}

/**
 * Rule 3 without travel time: a task that starts before an earlier one ends overlaps it, and both
 * get the warning. It is compared with the earlier task that ends last, so a task inside a long
 * one is seen even when another short task sits between them.
 */
function markOverlaps(tasks: PlannedTask[]): void {
  let latest: PlannedTask | null = null;
  for (const task of tasks) {
    if (latest && task.start < latest.end) {
      const shortage = latest.end - task.start;
      latest.shortage = Math.max(latest.shortage ?? 0, shortage);
      task.shortage = shortage;
    }
    if (!latest || task.end > latest.end) {
      latest = task;
    }
  }
}

/** Gives the blocks that overlap each their own lane, so none of them hides another. */
function assignLanes(tasks: PlannedTask[]): void {
  let cluster: PlannedTask[] = [];
  let laneEnds: number[] = [];
  const closeCluster = () => {
    for (const task of cluster) {
      task.lanes = laneEnds.length;
    }
    cluster = [];
    laneEnds = [];
  };
  for (const task of tasks) {
    if (laneEnds.every((end) => end <= task.start)) {
      closeCluster();
    }
    const free = laneEnds.findIndex((end) => end <= task.start);
    task.lane = free === -1 ? laneEnds.length : free;
    laneEnds[task.lane] = task.end;
    cluster.push(task);
  }
  closeCluster();
}

/** The tasks of one technician on one day, in order (rule 1), with their warnings. */
export function planDay<T extends DayTask>(dayTasks: T[]): DayPlan<T> {
  const tasks: PlannedTask<T>[] = dayTasks
    .map((task) => {
      const start = minutesOfDay(task.startTime);
      const end = start + task.estimatedMinutes;
      return { ...task, start, end, shortage: null, lane: 0, lanes: 1 };
    })
    .sort((a, b) => a.start - b.start || a.number - b.number);
  markOverlaps(tasks);
  assignLanes(tasks);
  return {
    tasks,
    firstStart: tasks[0]?.start ?? null,
    end: tasks.length > 0 ? Math.max(...tasks.map((task) => task.end)) : null,
    warnings: tasks.filter((task) => task.shortage !== null).length,
  };
}

const GRID_START = 7 * 60;
const GRID_END = 19 * 60;

/**
 * The hours the grid shows: 07:00 to 19:00, stretched to whole hours around every block and
 * start time outside that window (assumption AO-K2).
 */
export function gridRange(plans: DayPlan[], startTimes: number[]): { start: number; end: number } {
  const tasks = plans.flatMap((plan) => plan.tasks);
  const earliest = Math.min(GRID_START, ...startTimes, ...tasks.map((task) => task.start));
  const latest = Math.max(GRID_END, ...startTimes, ...tasks.map((task) => task.end));
  return { start: Math.floor(earliest / 60) * 60, end: Math.ceil(latest / 60) * 60 };
}
