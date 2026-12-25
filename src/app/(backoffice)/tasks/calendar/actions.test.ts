import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const requireRole = vi.fn();
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  requireRole: (...args: unknown[]) => requireRole(...args),
}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));

const tx = { marker: "tx" };
const db = {
  marker: "db",
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(tx),
};
vi.mock("@/db/client", () => ({ getDb: () => db }));
const audit = vi.hoisted(() => ({ record: vi.fn(), denied: vi.fn() }));
vi.mock("@/lib/audit", () => ({
  recordAuditEvent: (...args: unknown[]) => audit.record(...args),
  recordAccessDenied: (...args: unknown[]) => audit.denied(...args),
}));
const changeDayStart = vi.fn();
vi.mock("@/lib/planning/day-starts", () => ({
  changeDayStart: (...args: unknown[]) => changeDayStart(...args),
}));
const moveTaskInTransaction = vi.fn();
vi.mock("@/lib/planning/move", () => ({
  moveTaskInTransaction: (...args: unknown[]) => moveTaskInTransaction(...args),
}));
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));

import { AuthError } from "@/lib/auth/session";

import { clearDayStartTime, moveTask, setDayStartTime } from "./actions";

const sofie = { id: "s1", role: "backoffice" };
const KEVIN = "11111111-1111-4111-8111-111111111111";
const DAY = "2026-11-26";
const CHANGED = {
  ok: false,
  formError: "Deze instellingen zijn intussen gewijzigd. Bekijk ze opnieuw.",
  reload: true,
};

function form(values: Record<string, string> = {}): FormData {
  const data = new FormData();
  const all = { technicianId: KEVIN, day: DAY, startTime: "09:00", ...values };
  for (const [key, value] of Object.entries(all)) {
    data.set(key, value);
  }
  return data;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  requireRole.mockResolvedValue(sofie);
  changeDayStart.mockResolvedValue({
    kind: "saved",
    fullName: "Kevin Wouters",
    defaultStartTime: "07:30",
    changed: true,
  });
});

describe.each([
  ["setDayStartTime", setDayStartTime],
  ["clearDayStartTime", clearDayStartTime],
])("%s: access, forged forms and failures", (name, action) => {
  it("BT-K07: checks the backoffice role first and writes nothing for anyone else", async () => {
    const refusal = new AuthError("forbidden", "t1");
    requireRole.mockRejectedValue(refusal);
    expect(await action(null, form())).toMatchObject({ ok: false });
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(audit.denied).toHaveBeenCalledWith(db, refusal, {
      operation: name,
      requiredRole: "backoffice",
    });
    expect(changeDayStart).not.toHaveBeenCalled();
  });

  it("passes on an error that is not a refusal", async () => {
    requireRole.mockRejectedValue(new Error("boom"));
    await expect(action(null, form())).rejects.toThrow("boom");
    expect(changeDayStart).not.toHaveBeenCalled();
  });

  it.each<Record<string, string>>([{ technicianId: "kevin" }, { day: "2026-02-30" }])(
    "BT-K07: refuses a forged form (%o) like a changed technician",
    async (values) => {
      expect(await action(null, form(values))).toEqual(CHANGED);
      expect(changeDayStart).not.toHaveBeenCalled();
    },
  );

  it("BT-K07: says the same for a technician who is not active, and logs nothing", async () => {
    changeDayStart.mockResolvedValue({ kind: "unavailable" });
    expect(await action(null, form())).toEqual(CHANGED);
    expect(audit.record).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("answers without technical text when the database fails", async () => {
    changeDayStart.mockRejectedValue(new Error("secret detail"));
    expect(await action(null, form())).toEqual({
      ok: false,
      formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    });
  });
});

describe("setDayStartTime", () => {
  it("BT-K07: saves the time of one day, with an audit event without the time", async () => {
    expect(await setDayStartTime(null, form())).toEqual({
      ok: true,
      message: "Startuur van Kevin Wouters op do 26/11 is 09:00.",
    });
    expect(changeDayStart).toHaveBeenCalledWith(tx, "s1", {
      technicianId: KEVIN,
      day: DAY,
      startTime: "09:00",
    });
    expect(audit.record).toHaveBeenCalledWith(tx, {
      action: "technician_start_time_updated",
      outcome: "success",
      actorId: "s1",
      objectId: KEVIN,
      details: { scope: "day" },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/tasks/calendar");
    expect(revalidatePath).toHaveBeenCalledWith("/tasks/calendar/settings");
  });

  it.each([
    ["", "Kies een startuur, bv. 07:30."],
    ["07:40", "Kies een uur per kwartier, bv. 07:30 of 07:45."],
    ["04:45", "Dit uur kan niet: kies een uur tussen 05:00 en 18:00."],
    ["18:15", "Dit uur kan niet: kies een uur tussen 05:00 en 18:00."],
  ])("BT-K07: refuses the time %j and writes nothing", async (startTime, fieldError) => {
    expect(await setDayStartTime(null, form({ startTime }))).toEqual({ ok: false, fieldError });
    expect(changeDayStart).not.toHaveBeenCalled();
  });
});

describe("the bounds of one day (#331)", () => {
  it.each(["05:00", "12:15", "18:00"])("BT-K07: accepts %s", async (startTime) => {
    expect(await setDayStartTime(null, form({ startTime }))).toMatchObject({ ok: true });
    expect(changeDayStart).toHaveBeenCalledWith(tx, "s1", expect.objectContaining({ startTime }));
  });
});

describe("clearDayStartTime", () => {
  it("BT-K07: removes the deviation, whatever is in the time field", async () => {
    expect(await clearDayStartTime(null, form({ startTime: "?" }))).toEqual({
      ok: true,
      message: "Kevin Wouters vertrekt op do 26/11 weer om zijn standaard startuur, 07:30.",
    });
    expect(changeDayStart).toHaveBeenCalledWith(tx, "s1", {
      technicianId: KEVIN,
      day: DAY,
      startTime: null,
    });
    expect(audit.record).toHaveBeenCalledTimes(1);
  });

  it("logs nothing when there was no deviation, and names no time without a default", async () => {
    changeDayStart.mockResolvedValue({
      kind: "saved",
      fullName: "Kevin Wouters",
      defaultStartTime: null,
      changed: false,
    });
    expect(await clearDayStartTime(null, form())).toEqual({
      ok: true,
      message: "Kevin Wouters heeft op do 26/11 geen afwijkend startuur meer.",
    });
    expect(audit.record).not.toHaveBeenCalled();
  });
});

const SARAH = "33333333-3333-4333-8333-333333333333";
const TASK_ID = "44444444-4444-4444-8444-444444444444";
const VERSION = "2026-11-23T09:00:00.000000Z";
const NEW_VERSION = "2026-11-23T09:05:00.000000Z";
const TASK_CHANGED = {
  ok: false,
  message: "Deze taak is intussen gewijzigd. Bekijk de taak opnieuw.",
  reload: true,
};

function moveForm(values: Record<string, string> = {}): FormData {
  const data = new FormData();
  const all = {
    taskNumber: "1043",
    version: VERSION,
    scheduledDate: DAY,
    startTime: "14:00",
    assigneeId: SARAH,
    source: "calendar",
    ...values,
  };
  for (const [key, value] of Object.entries(all)) {
    data.set(key, value);
  }
  return data;
}

const moved = (changes: Record<string, unknown> = {}) => ({
  kind: "moved",
  id: TASK_ID,
  number: 1043,
  fromStatus: "assigned",
  status: "assigned",
  changedFields: ["start_time", "assignee"],
  version: NEW_VERSION,
  previous: { scheduledDate: DAY, startTime: "10:00", assigneeId: KEVIN },
  technicianName: "Sarah Aerts",
  ...changes,
});

describe("moveTask", () => {
  beforeEach(() => {
    moveTaskInTransaction.mockResolvedValue(moved());
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-23T08:00:00Z") });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("BT-K06: checks the backoffice role first and writes nothing for anyone else", async () => {
    const refusal = new AuthError("forbidden", "t1");
    requireRole.mockRejectedValue(refusal);
    expect(await moveTask(null, moveForm())).toMatchObject({ ok: false });
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(audit.denied).toHaveBeenCalledWith(db, refusal, {
      operation: "moveTask",
      requiredRole: "backoffice",
    });
    expect(moveTaskInTransaction).not.toHaveBeenCalled();
  });

  it("refuses a forged form like a changed task", async () => {
    expect(await moveTask(null, moveForm({ startTime: "14:10" }))).toEqual(TASK_CHANGED);
    expect(moveTaskInTransaction).not.toHaveBeenCalled();
  });

  it("US-21 AC-1: logs who moved which task and which fields, without values or names", async () => {
    await moveTask(null, moveForm());
    expect(moveTaskInTransaction).toHaveBeenCalledWith(tx, {
      actor: { id: "s1", role: "backoffice", isActive: true },
      data: expect.objectContaining({ number: 1043, startTime: "14:00", assigneeId: SARAH }),
    });
    expect(audit.record).toHaveBeenCalledWith(tx, {
      action: "task_moved",
      outcome: "success",
      actorId: "s1",
      objectId: TASK_ID,
      details: {
        changed_fields: ["start_time", "assignee"],
        source: "calendar",
        from_status: "assigned",
        to_status: "assigned",
      },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/tasks/calendar");
  });

  it("US-19 AC-5: confirms the move and gives what 'Ongedaan maken' sends back", async () => {
    expect(await moveTask(null, moveForm())).toEqual({
      ok: true,
      message: "Taak #1043 verplaatst naar do 26/11 om 14:00 bij Sarah Aerts.",
      undo: {
        number: 1043,
        version: NEW_VERSION,
        scheduledDate: DAY,
        startTime: "10:00",
        assigneeId: KEVIN,
        source: "undo",
      },
    });
  });

  it("BT-K06: says to tell the technician about a task for today, who gets no message", async () => {
    expect(await moveTask(null, moveForm({ scheduledDate: "2026-11-23" }))).toMatchObject({
      message:
        "Taak #1043 verplaatst naar ma 23/11 om 14:00 bij Sarah Aerts. Deze taak is voor vandaag. Laat Sarah Aerts het weten: hij krijgt geen melding.",
    });
  });

  it("US-17 AC-2: says that an open task is assigned", async () => {
    moveTaskInTransaction.mockResolvedValue(moved({ fromStatus: "open" }));
    expect(await moveTask(null, moveForm())).toMatchObject({
      message: "Taak #1043 toegewezen aan Sarah Aerts, do 26/11 om 14:00.",
    });
  });

  it("US-19 AC-5: undoing an assignment puts the task back in the list, without a new undo", async () => {
    moveTaskInTransaction.mockResolvedValue(moved({ status: "open", technicianName: null }));
    expect(await moveTask(null, moveForm({ assigneeId: "", source: "undo" }))).toEqual({
      ok: true,
      message: "Taak #1043 staat weer bij 'Niet ingepland'.",
      undo: null,
    });
  });

  it.each([
    [{ kind: "changed" }, TASK_CHANGED],
    [
      { kind: "locked", status: "picked_up", number: 1042, technicianName: "Kevin Wouters" },
      {
        ok: false,
        message:
          "Taak #1042 is opgepikt door Kevin Wouters en ligt vast. Zet de taak eerst terug op de taakpagina als je ze wilt verplaatsen.",
        taskNumber: 1042,
      },
    ],
    [
      { kind: "locked", status: "completed", number: 1036, technicianName: "Kevin Wouters" },
      { ok: false, message: "Taak #1036 is afgewerkt en ligt vast." },
    ],
    [
      { kind: "assignee-inactive", fullName: "Tom Hendrickx" },
      { ok: false, message: "Tom Hendrickx is niet meer actief. Kies een andere technieker." },
    ],
  ])(
    "US-19 AC-3, AC-4, US-04 AC-4, US-20 AC-2, US-21 AC-3: refuses (%o), says why, logs nothing",
    async (outcome, answer) => {
      moveTaskInTransaction.mockResolvedValue(outcome);
      expect(await moveTask(null, moveForm())).toEqual(answer);
      expect(audit.record).not.toHaveBeenCalled();
      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );

  it("US-21 AC-3: a drop on the same place saves and logs nothing", async () => {
    moveTaskInTransaction.mockResolvedValue({ kind: "unchanged" });
    expect(await moveTask(null, moveForm())).toBeNull();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("answers without technical text when the database fails", async () => {
    moveTaskInTransaction.mockRejectedValue(new Error("secret detail"));
    expect(await moveTask(null, moveForm())).toEqual({
      ok: false,
      message: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    });
  });
});
