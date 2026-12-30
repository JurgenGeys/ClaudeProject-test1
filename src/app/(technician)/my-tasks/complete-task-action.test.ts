import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// The audit log has its own tests (`src/lib/audit`, `src/db/audit-events.db.test.ts`); here the
// writer only records what the action asks of it.
const audit = vi.hoisted(() => ({
  record: vi.fn(),
  records: vi.fn(),
  tryRecord: vi.fn(),
  denied: vi.fn(),
  blocked: vi.fn(),
  resetRefused: vi.fn(),
}));
vi.mock("@/lib/audit", () => ({
  recordAuditEvent: (...args: unknown[]) => audit.record(...args),
  recordAuditEvents: (...args: unknown[]) => audit.records(...args),
  tryRecordAuditEvent: (...args: unknown[]) => audit.tryRecord(...args),
  recordAccessDenied: (...args: unknown[]) => audit.denied(...args),
  tryRecordLoginBlocked: (...args: unknown[]) => audit.blocked(...args),
  tryRecordPasswordResetRefused: (...args: unknown[]) => audit.resetRefused(...args),
}));

const requireRole = vi.fn();
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  requireRole: (...args: unknown[]) => requireRole(...args),
}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));

// The rules inside the transaction are tested against a real database in
// `src/db/complete-task.db.test.ts`.
const transaction = vi.fn();
const tx = { marker: "tx" };
vi.mock("@/db/client", () => ({
  getDb: () => ({
    transaction: (callback: (tx: unknown) => Promise<unknown>) => transaction(callback),
  }),
}));
const completeTaskInTransaction = vi.fn();
const queryMaterials = vi.fn();
vi.mock("@/lib/tasks/materials", () => ({
  queryMaterialsForCompletion: (...args: unknown[]) => queryMaterials(...args),
}));
vi.mock("@/lib/tasks/complete", () => ({
  completeTaskInTransaction: (...args: unknown[]) => completeTaskInTransaction(...args),
}));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
}));

import { AuthError } from "@/lib/auth/session";

import { completeTask, searchMaterialsForCompletion } from "./actions";

const VERSION = "2026-11-25T18:44:00.123456Z";
const kevin = { id: "k1", email: "k@x.be", fullName: "Kevin Wouters", role: "technician" };

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    data.set(key, value);
  }
  return data;
}
const valid = (extra: Record<string, string> = {}) =>
  form({
    taskNumber: "1042",
    version: VERSION,
    workedMinutes: "90",
    notes: "Filter vervangen",
    ...extra,
  });

let consoleError: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetAllMocks();
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  requireRole.mockResolvedValue(kevin);
  transaction.mockImplementation((callback: (tx: unknown) => Promise<unknown>) => callback(tx));
  completeTaskInTransaction.mockResolvedValue({
    kind: "completed",
    id: "t1",
    number: 1042,
    completedAt: new Date("2026-11-26T09:00:00Z"),
  });
});

describe("completeTask: access", () => {
  it("checks the role first and refuses without touching the database", async () => {
    const refusal = new AuthError("forbidden", "t1");
    requireRole.mockRejectedValue(refusal);
    const result = await completeTask(null, valid());
    expect(audit.denied).toHaveBeenCalledWith(expect.anything(), refusal, {
      operation: "completeTask",
      requiredRole: "technician",
    });
    expect(requireRole).toHaveBeenCalledWith("technician");
    expect(result).toMatchObject({ ok: false, kind: "error" });
    expect(transaction).not.toHaveBeenCalled();
  });

  it("says that the account is switched off for an inactive session", async () => {
    requireRole.mockRejectedValue(new AuthError("inactive"));
    expect(await completeTask(null, valid())).toEqual({
      ok: false,
      kind: "error",
      message: "Je account is uitgeschakeld. Neem contact op met kantoor.",
    });
  });
});

describe("completeTask: validation", () => {
  it("US-05 AC-2: asks for hours with the sentence of the design, and does not open a transaction", async () => {
    const result = await completeTask(null, valid({ workedMinutes: "0" }));
    expect(result).toEqual({
      ok: false,
      kind: "fields",
      message: "Vul de gewerkte uren in om af te melden.",
      fieldErrors: { workedMinutes: "Vul de gewerkte uren in. Dat moet minstens 0u15 zijn." },
    });
    expect(transaction).not.toHaveBeenCalled();
  });

  it("refuses minutes that are no quarter, more than 16u00 and notes over 2000 characters", async () => {
    expect(await completeTask(null, valid({ workedMinutes: "20" }))).toMatchObject({
      kind: "fields",
      message: "Vul het gemarkeerde veld in.",
      fieldErrors: { workedMinutes: "Vul de gewerkte uren in per kwartier, bv. 1u30." },
    });
    expect(await completeTask(null, valid({ workedMinutes: "975" }))).toMatchObject({
      fieldErrors: { workedMinutes: "De gewerkte uren mogen niet meer zijn dan 16u00." },
    });
    expect(await completeTask(null, valid({ notes: "x".repeat(2001) }))).toMatchObject({
      fieldErrors: { notes: "Je notitie is te lang. Houd het korter dan 2000 tekens." },
    });
    expect(
      await completeTask(null, valid({ workedMinutes: "0", notes: "x".repeat(2001) })),
    ).toMatchObject({ message: "Vul de 2 gemarkeerde velden in." });
    expect(transaction).not.toHaveBeenCalled();
  });

  it("answers a form that this page never makes like a changed task", async () => {
    expect(await completeTask(null, form({ workedMinutes: "60" }))).toMatchObject({
      ok: false,
      kind: "changed",
    });
    expect(transaction).not.toHaveBeenCalled();
  });
});

describe("completeTask: the transaction", () => {
  it("passes the technician of the session and only the known fields, then redirects", async () => {
    await expect(
      completeTask(
        null,
        valid({ assigneeId: "someone-else", status: "invoiced", completedAt: "2020-01-01" }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/my-tasks?completed=1");
    expect(completeTaskInTransaction).toHaveBeenCalledWith(tx, {
      actor: { id: "k1", role: "technician", isActive: true },
      number: 1042,
      version: VERSION,
      workedMinutes: 90,
      notes: "Filter vervangen",
      materials: [],
    });
    expect(revalidatePath).toHaveBeenCalledWith("/my-tasks");
    expect(revalidatePath).toHaveBeenCalledWith("/tasks/1042");
  });

  it("stores empty notes as null", async () => {
    await expect(completeTask(null, valid({ notes: "  " }))).rejects.toThrow("NEXT_REDIRECT");
    expect(completeTaskInTransaction).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({ notes: null }),
    );
  });

  it("confirms a double completion silently: the same redirect", async () => {
    completeTaskInTransaction.mockResolvedValue({ kind: "already-completed" });
    await expect(completeTask(null, valid())).rejects.toThrow(
      "NEXT_REDIRECT:/my-tasks?completed=1",
    );
  });

  it.each([
    ["not-assigned", "not-assigned", "Deze taak is niet meer aan jou toegewezen."],
    ["changed", "changed", "Deze taak is intussen gewijzigd. Bekijk de taak opnieuw."],
    [
      "cancelled",
      "cancelled",
      "Deze taak is geannuleerd door kantoor. Je hoeft niets meer te doen.",
    ],
    ["inactive", "error", "Je account is uitgeschakeld. Neem contact op met kantoor."],
  ])("maps the outcome %s to the message of the design", async (outcome, kind, message) => {
    completeTaskInTransaction.mockResolvedValue({ kind: outcome });
    expect(await completeTask(null, valid())).toEqual({ ok: false, kind, message });
  });

  it("logs only the reason of an unexpected refusal, nothing personal", async () => {
    completeTaskInTransaction.mockResolvedValue({ kind: "refused", reason: "wrong_role" });
    expect(await completeTask(null, valid())).toMatchObject({ ok: false, kind: "error" });
    expect(consoleError).toHaveBeenCalledWith("Completing a task was refused:", "wrong_role");
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("Filter vervangen");
  });

  it("does not revalidate when the task is not his any more (the message must stay)", async () => {
    completeTaskInTransaction.mockResolvedValue({ kind: "not-assigned" });
    await completeTask(null, valid());
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("gives a technical problem without leaking the error, and logs only its kind", async () => {
    transaction.mockRejectedValue(Object.assign(new Error("secret detail"), { code: "40001" }));
    const result = await completeTask(null, valid());
    expect(result).toEqual({
      ok: false,
      kind: "error",
      message: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    });
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("secret detail");
  });
});

describe("completeTask: the audit log (ADR-0007)", () => {
  async function run() {
    try {
      return await completeTask(null, valid());
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("NEXT_REDIRECT")) {
        return "redirected";
      }
      throw error;
    }
  }

  it("writes task_completed in the same transaction, with the technician and the minutes, and no notes", async () => {
    await run();
    expect(audit.record).toHaveBeenCalledTimes(1);
    expect(audit.record).toHaveBeenCalledWith(tx, {
      action: "task_completed",
      outcome: "success",
      actorId: "k1",
      objectId: "t1",
      details: { worked_minutes: 90, material_count: 0 },
    });
    expect(JSON.stringify(audit.record.mock.calls)).not.toContain("Filter vervangen");
  });

  it("writes nothing for a completion that was saved already (nothing was written)", async () => {
    completeTaskInTransaction.mockResolvedValue({ kind: "already-completed" });
    await run();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it.each([
    { kind: "not-assigned" },
    { kind: "changed" },
    { kind: "cancelled" },
    { kind: "inactive" },
    { kind: "refused", reason: "wrong_role" },
  ])("writes nothing when the transaction answers %j", async (outcome) => {
    completeTaskInTransaction.mockResolvedValue(outcome);
    await run();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("does not complete when the event cannot be written, and shows no confirmation", async () => {
    audit.record.mockRejectedValue(new Error("audit insert failed"));
    expect(await run()).toMatchObject({ ok: false, kind: "error" });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

const FILTER_ID = "7b1f8a52-2f0e-4f0c-9d0a-0d6f4c0a1b11";
const materials = (lines: unknown[]) => valid({ materials: JSON.stringify(lines) });

describe("completeTask: materials (BT-F05)", () => {
  it("US-60 AC-1: passes the lines as hundredths and logs only how many there are", async () => {
    await expect(
      completeTask(
        null,
        materials([
          { priceItemId: FILTER_ID, quantity: "2", unitPriceCents: 1 },
          { description: "Koperen bocht", unit: "piece", quantity: "1,5", price: "9,99" },
        ]),
      ),
    ).rejects.toThrow("NEXT_REDIRECT");
    // A price that a forged form carries is dropped, not passed on (US-60 AC-5).
    expect(completeTaskInTransaction.mock.calls[0]![1].materials).toEqual([
      { priceItemId: FILTER_ID, quantityHundredths: 200 },
      { description: "Koperen bocht", unit: "piece", quantityHundredths: 150 },
    ]);
    expect(audit.record.mock.calls[0]![1].details).toEqual({
      worked_minutes: 90,
      material_count: 2,
    });
    expect(JSON.stringify(audit.record.mock.calls)).not.toContain("Koperen bocht");
  });

  it("US-60 AC-4: the server refuses a wrong quantity and saves nothing", async () => {
    const result = await completeTask(
      null,
      materials([{ priceItemId: FILTER_ID, quantity: "1000" }]),
    );
    expect(result).toMatchObject({
      ok: false,
      kind: "fields",
      fieldErrors: { materials: "Het aantal mag hoogstens 999,99 zijn." },
    });
    expect(transaction).not.toHaveBeenCalled();
  });

  it("US-60 AC-1: names a material that was switched off meanwhile", async () => {
    completeTaskInTransaction.mockResolvedValue({
      kind: "material-unavailable",
      description: "Filter binnenunit",
    });
    const message =
      "Filter binnenunit is intussen uit de lijst gehaald. Kies een ander materiaal of gebruik 'Ander materiaal'.";
    expect(await completeTask(null, valid())).toEqual({
      ok: false,
      kind: "fields",
      message,
      fieldErrors: { materials: message },
    });
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("answers an id that is no material like a form that is not from this page", async () => {
    completeTaskInTransaction.mockResolvedValue({ kind: "unknown-material" });
    expect(await completeTask(null, valid())).toMatchObject({ ok: false, kind: "changed" });
  });
});

describe("searchMaterialsForCompletion", () => {
  it("US-60 AC-6: answers with what the query gives for the typed text", async () => {
    const found = [{ id: FILTER_ID, description: "Filter", unit: "piece" }];
    queryMaterials.mockResolvedValue({ materials: found, hasMore: true });
    expect(await searchMaterialsForCompletion("fil")).toEqual({
      ok: true,
      materials: found,
      hasMore: true,
    });
    expect(queryMaterials).toHaveBeenCalledWith(expect.anything(), "fil");
    expect(requireRole).toHaveBeenCalledWith("technician");
  });

  it("refuses somebody who is no technician before anything is read", async () => {
    requireRole.mockRejectedValue(new AuthError("forbidden", "u1"));
    expect(await searchMaterialsForCompletion("fil")).toMatchObject({ ok: false });
    expect(queryMaterials).not.toHaveBeenCalled();
    expect(audit.denied).toHaveBeenCalledWith(expect.anything(), expect.anything(), {
      operation: "searchMaterialsForCompletion",
      requiredRole: "technician",
    });
  });

  it("does not search with a text that is too long or no text", async () => {
    for (const text of ["x".repeat(201), 5 as unknown as string]) {
      expect(await searchMaterialsForCompletion(text)).toEqual({
        ok: true,
        materials: [],
        hasMore: false,
      });
    }
    expect(queryMaterials).not.toHaveBeenCalled();
  });

  it("logs only the kind of a failure, not the typed text", async () => {
    queryMaterials.mockRejectedValue(new Error("failed for geheimtekst"));
    expect(await searchMaterialsForCompletion("geheimtekst")).toMatchObject({ ok: false });
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("geheimtekst");
  });
});
