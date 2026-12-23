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
const audit = vi.hoisted(() => ({ record: vi.fn(), recordMany: vi.fn(), denied: vi.fn() }));
vi.mock("@/lib/audit", () => ({
  recordAuditEvent: (...args: unknown[]) => audit.record(...args),
  recordAuditEvents: (...args: unknown[]) => audit.recordMany(...args),
  recordAccessDenied: (...args: unknown[]) => audit.denied(...args),
}));
const saveDepotFields = vi.fn();
vi.mock("@/lib/planning/depot", () => ({
  saveDepotFields: (...args: unknown[]) => saveDepotFields(...args),
}));
const updateStartTimes = vi.fn();
vi.mock("@/lib/planning/start-times", () => ({
  updateStartTimes: (...args: unknown[]) => updateStartTimes(...args),
}));
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));

import { AuthError } from "@/lib/auth/session";

import { saveDepot, saveTechnicianStartTimes } from "./actions";

const sofie = { id: "s1", role: "backoffice" };
const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const VERSION = "2026-12-23T10:00:00.123456Z";
const ADDRESS = { street: "Industriepark 7", postalCode: "2300", city: "Turnhout" };
const CHANGED = {
  ok: false,
  fieldErrors: {},
  formError: "Deze instellingen zijn intussen gewijzigd. Bekijk ze opnieuw.",
  reload: true,
};
const TECHNICAL = {
  ok: false,
  fieldErrors: {},
  formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
};

function formData(values: Record<string, string>, technicians: string[] = []): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }
  for (const id of technicians) {
    data.append("technicianId", id);
  }
  return data;
}

const twoRows = () =>
  formData({ [`start-${A}`]: "07:30", [`start-${B}`]: "08:00", [`previous-${B}`]: "07:00" }, [
    A,
    B,
  ]);

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  requireRole.mockResolvedValue(sofie);
  saveDepotFields.mockResolvedValue({ kind: "saved", changedFields: ["street"] });
  updateStartTimes.mockResolvedValue(true);
});

describe.each([
  ["saveDepot", saveDepot, () => formData({ version: VERSION, ...ADDRESS })],
  ["saveTechnicianStartTimes", saveTechnicianStartTimes, twoRows],
])("%s: access and failures", (name, action, validForm) => {
  it("checks the backoffice role first and writes nothing for anyone else", async () => {
    const refusal = new AuthError("forbidden", "t1");
    requireRole.mockRejectedValue(refusal);
    expect(await action(null, validForm())).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Je hebt geen toegang om dit te doen.",
    });
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(saveDepotFields).not.toHaveBeenCalled();
    expect(updateStartTimes).not.toHaveBeenCalled();
    expect(audit.denied).toHaveBeenCalledWith(db, refusal, {
      operation: name,
      requiredRole: "backoffice",
    });
  });

  it("does not hide unexpected errors of the role check", async () => {
    requireRole.mockRejectedValue(new Error("boom"));
    await expect(action(null, validForm())).rejects.toThrow("boom");
  });

  it("answers a technical message and logs no data when saving fails", async () => {
    saveDepotFields.mockRejectedValue(new Error("Industriepark 7"));
    updateStartTimes.mockRejectedValue(new Error("Industriepark 7"));
    expect(await action(null, validForm())).toEqual(TECHNICAL);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("Industriepark");
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("saveDepot", () => {
  it("saves in one transaction with its audit event", async () => {
    expect(await saveDepot(null, formData({ version: VERSION, ...ADDRESS }))).toEqual({
      ok: true,
      message: "Depot bewaard.",
    });
    expect(saveDepotFields).toHaveBeenCalledWith(tx, "s1", VERSION, ADDRESS);
    expect(audit.record).toHaveBeenCalledWith(tx, {
      action: "depot_updated",
      outcome: "success",
      actorId: "s1",
      details: { changed_fields: ["street"] },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/tasks/calendar/settings");
  });

  it("reports wrong fields and writes nothing", async () => {
    expect(await saveDepot(null, formData({ version: "", ...ADDRESS, postalCode: "23" }))).toEqual({
      ok: false,
      fieldErrors: { postalCode: "Vul een geldige postcode in (4 cijfers)." },
    });
    expect(saveDepotFields).not.toHaveBeenCalled();
  });

  it("refuses a depot that changed, and a version that is none", async () => {
    expect(await saveDepot(null, formData({ version: "oud", ...ADDRESS }))).toEqual(CHANGED);
    expect(saveDepotFields).not.toHaveBeenCalled();
    saveDepotFields.mockResolvedValue({ kind: "changed" });
    expect(await saveDepot(null, formData({ version: VERSION, ...ADDRESS }))).toEqual(CHANGED);
    expect(audit.record).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("saveTechnicianStartTimes", () => {
  it("saves the changed rows with one audit event each", async () => {
    expect(await saveTechnicianStartTimes(null, twoRows())).toEqual({
      ok: true,
      message: "Startuur bewaard voor 2 techniekers.",
    });
    expect(updateStartTimes).toHaveBeenCalledWith(tx, [
      { technicianId: A, previous: null, startTime: "07:30" },
      { technicianId: B, previous: "07:00", startTime: "08:00" },
    ]);
    expect(audit.recordMany).toHaveBeenCalledWith(
      tx,
      [A, B].map((objectId) => ({
        action: "technician_start_time_updated",
        outcome: "success",
        actorId: "s1",
        objectId,
        details: { scope: "default" },
      })),
    );
  });

  it("writes no event when nothing changed", async () => {
    const same = formData({ [`start-${A}`]: "07:30", [`previous-${A}`]: "07:30" }, [A]);
    expect(await saveTechnicianStartTimes(null, same)).toEqual({
      ok: true,
      message: "Startuur bewaard.",
    });
    expect(audit.recordMany).not.toHaveBeenCalled();
  });

  it("reports a wrong time under its technician and writes nothing", async () => {
    expect(
      await saveTechnicianStartTimes(null, formData({ [`start-${A}`]: "07:40" }, [A])),
    ).toEqual({
      ok: false,
      fieldErrors: { [A]: "Kies een uur per kwartier, bv. 07:30 of 07:45." },
    });
    expect(updateStartTimes).not.toHaveBeenCalled();
  });

  it("refuses values that changed meanwhile, without an event", async () => {
    updateStartTimes.mockResolvedValue(false);
    expect(await saveTechnicianStartTimes(null, twoRows())).toEqual(CHANGED);
    expect(audit.recordMany).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("refuses a form without technicians", async () => {
    expect(await saveTechnicianStartTimes(null, new FormData())).toEqual(CHANGED);
    expect(updateStartTimes).not.toHaveBeenCalled();
  });
});
