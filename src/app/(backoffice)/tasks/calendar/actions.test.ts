import { beforeEach, describe, expect, it, vi } from "vitest";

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
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));

import { AuthError } from "@/lib/auth/session";

import { clearDayStartTime, setDayStartTime } from "./actions";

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
