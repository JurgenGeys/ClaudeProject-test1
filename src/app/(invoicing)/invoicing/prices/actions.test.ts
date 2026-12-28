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
const save = vi.hoisted(() => ({
  insertMaterial: vi.fn(),
  insertPriceVersion: vi.fn(),
  setMaterialActive: vi.fn(),
  updateMaterialFields: vi.fn(),
}));
vi.mock("@/lib/invoicing/price-list-save", () => save);
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));

import { AuthError } from "@/lib/auth/session";

import {
  createMaterial,
  deactivateMaterial,
  reactivateMaterial,
  savePriceVersion,
  updateMaterial,
} from "./actions";

const sofie = { id: "s1", fullName: "Sofie Peeters", role: "backoffice" };
const ID = "6f1c1c7e-4f55-4c3b-9d33-0a5b0f2a9c11";
const VERSION = "2026-12-17T20:18:36.123456Z";

const PRICE = { id: ID, version: VERSION, price: "65", validFrom: "2027-03-01" };
const MATERIAL = {
  description: "Filter",
  unit: "piece",
  price: "12,50",
  validFrom: "2027-01-01",
};

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }
  return data;
}

const writers = Object.values(save);

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-28T10:00:00Z") });
  vi.stubEnv("INVOICING_START_DATE", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
  requireRole.mockResolvedValue(sofie);
  save.insertMaterial.mockResolvedValue(ID);
  save.insertPriceVersion.mockResolvedValue({
    kind: "saved",
    isRate: true,
    articleCodeChanged: false,
  });
  save.setMaterialActive.mockResolvedValue(true);
  save.updateMaterialFields.mockResolvedValue({ kind: "updated", changedFields: ["description"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const ALL = [
  ["savePriceVersion", savePriceVersion, PRICE],
  ["createMaterial", createMaterial, MATERIAL],
  ["updateMaterial", updateMaterial, { id: ID, version: VERSION, description: "Filter" }],
  ["deactivateMaterial", deactivateMaterial, { id: ID }],
  ["reactivateMaterial", reactivateMaterial, { id: ID }],
] as const;

describe.each(ALL)("%s", (name, action, values) => {
  it("checks the back office role first and writes nothing for anyone else", async () => {
    const refusal = new AuthError("forbidden", "t1");
    requireRole.mockRejectedValue(refusal);
    expect(await action(null, form(values))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Je hebt geen toegang om dit te doen.",
    });
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    for (const writer of writers) {
      expect(writer).not.toHaveBeenCalled();
    }
    expect(audit.denied).toHaveBeenCalledWith(db, refusal, {
      operation: name,
      requiredRole: "backoffice",
    });
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("does not hide an unexpected error of the role check", async () => {
    requireRole.mockRejectedValue(new Error("boom"));
    await expect(action(null, form(values))).rejects.toThrow("boom");
  });

  it("answers a failing database with a fixed message and logs no values", async () => {
    for (const writer of writers) {
      writer.mockRejectedValue(new Error("duplicate key value 'Filter'"));
    }
    const state = await action(null, form(values));
    expect(state).toMatchObject({ ok: false });
    expect(JSON.stringify(state)).not.toContain("duplicate");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("Filter");
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("savePriceVersion", () => {
  it("saves in one transaction with price_changed, without amounts", async () => {
    expect(await savePriceVersion(null, form(PRICE))).toEqual({
      ok: true,
      message: "Uurtarief bewaard: €\u00a065,00 vanaf ma 01/03/2027.",
    });
    expect(save.insertPriceVersion).toHaveBeenCalledWith(
      tx,
      "s1",
      ID,
      { price: 6500, validFrom: "2027-03-01", articleCode: null },
      { version: VERSION, zeroConfirmed: false },
    );
    expect(audit.record.mock.calls).toEqual([
      [tx, { action: "price_changed", outcome: "success", actorId: "s1", objectId: ID }],
    ]);
    expect(revalidatePath).toHaveBeenCalledWith("/invoicing/prices");
  });

  it("notes a changed article code of the rate", async () => {
    save.insertPriceVersion.mockResolvedValue({
      kind: "saved",
      isRate: true,
      articleCodeChanged: true,
    });
    await savePriceVersion(null, form({ ...PRICE, articleCode: "ARB-01" }));
    expect(audit.record).toHaveBeenCalledWith(tx, {
      action: "price_item_updated",
      outcome: "success",
      actorId: "s1",
      objectId: ID,
      details: { changed_fields: ["article_code"] },
    });
  });

  it("US-62 AC-9: asks first for a rate of € 0,00 and passes the confirmation on", async () => {
    save.insertPriceVersion.mockResolvedValue({ kind: "confirm-zero" });
    expect(await savePriceVersion(null, form({ ...PRICE, price: "0" }))).toEqual({
      ok: false,
      fieldErrors: {},
      confirmZero: true,
    });
    expect(audit.record).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();

    await savePriceVersion(null, form({ ...PRICE, price: "0", confirmZero: "1" }));
    expect(save.insertPriceVersion.mock.lastCall?.[4]).toEqual({
      version: VERSION,
      zeroConfirmed: true,
    });
  });

  it.each(["-1", "10000,01", "1,005"])(
    "US-62 AC-8: the server refuses the price %j and saves nothing",
    async (price) => {
      expect(await savePriceVersion(null, form({ ...PRICE, price }))).toMatchObject({
        ok: false,
        fieldErrors: { price: expect.any(String) },
      });
      expect(save.insertPriceVersion).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["not-found", "Dit materiaal bestaat niet (meer). Laad de pagina opnieuw."],
    ["changed", "De prijslijst is intussen gewijzigd. Bekijk ze opnieuw."],
  ])("answers %s and writes no event", async (kind, message) => {
    save.insertPriceVersion.mockResolvedValue({ kind });
    expect(await savePriceVersion(null, form(PRICE))).toMatchObject({ formError: message });
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("refuses a forged id before it reaches the database", async () => {
    await savePriceVersion(null, form({ ...PRICE, id: "1" }));
    expect(save.insertPriceVersion).not.toHaveBeenCalled();
  });
});

describe("createMaterial", () => {
  it("saves the material for the user, with price_item_created", async () => {
    expect(await createMaterial(null, form({ ...MATERIAL, createdBy: "forged" }))).toEqual({
      ok: true,
      message: "Materiaal toegevoegd.",
    });
    expect(save.insertMaterial).toHaveBeenCalledWith(tx, "s1", {
      description: "Filter",
      unit: "piece",
      price: 1250,
      validFrom: "2027-01-01",
      articleCode: null,
    });
    expect(audit.record).toHaveBeenCalledWith(tx, {
      action: "price_item_created",
      outcome: "success",
      actorId: "s1",
      objectId: ID,
    });
  });

  it("US-62 AC-8: writes nothing for a price above the maximum", async () => {
    await createMaterial(null, form({ ...MATERIAL, price: "10000,01" }));
    expect(save.insertMaterial).not.toHaveBeenCalled();
  });
});

describe("'geldig vanaf' in the past (beslist door Jurgen, 28/12/2026)", () => {
  const PAST = "2026-12-01";
  const refusal = {
    ok: false,
    fieldErrors: { validFrom: "'Geldig vanaf' mag niet vóór ma 28/12/2026 liggen." },
  };

  it("is refused by the server without a start date, for a price and for a material", async () => {
    expect(await savePriceVersion(null, form({ ...PRICE, validFrom: PAST }))).toEqual(refusal);
    expect(await createMaterial(null, form({ ...MATERIAL, validFrom: PAST }))).toEqual(refusal);
    expect(save.insertPriceVersion).not.toHaveBeenCalled();
    expect(save.insertMaterial).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("is saved when it is after the start date", async () => {
    vi.stubEnv("INVOICING_START_DATE", "2026-11-02");
    expect(await savePriceVersion(null, form({ ...PRICE, validFrom: PAST }))).toMatchObject({
      ok: true,
    });
    expect(await createMaterial(null, form({ ...MATERIAL, validFrom: PAST }))).toMatchObject({
      ok: true,
    });
  });
});

describe("changing a material", () => {
  it("notes only the names of the changed fields", async () => {
    await updateMaterial(null, form({ id: ID, version: VERSION, description: "Nieuw" }));
    expect(audit.record).toHaveBeenCalledWith(tx, {
      action: "price_item_updated",
      outcome: "success",
      actorId: "s1",
      objectId: ID,
      details: { changed_fields: ["description"] },
    });
  });

  it("treats a form without a version as a list that changed", async () => {
    expect(await updateMaterial(null, form({ id: ID, description: "x" }))).toMatchObject({
      reload: true,
    });
    expect(save.updateMaterialFields).not.toHaveBeenCalled();
  });

  it.each([
    [deactivateMaterial, false, "price_item_deactivated", "Materiaal uitgeschakeld."],
    [reactivateMaterial, true, "price_item_reactivated", "Materiaal opnieuw ingeschakeld."],
  ])("switches a material off and on (%#)", async (action, isActive, event, message) => {
    expect(await action(null, form({ id: ID }))).toEqual({ ok: true, message });
    expect(save.setMaterialActive).toHaveBeenCalledWith(tx, ID, isActive);
    expect(audit.record).toHaveBeenCalledWith(tx, {
      action: event,
      outcome: "success",
      actorId: "s1",
      objectId: ID,
    });
  });

  it.each([deactivateMaterial, reactivateMaterial])(
    "writes no event when nothing was switched (%#)",
    async (action) => {
      save.setMaterialActive.mockResolvedValue(false);
      expect(await action(null, form({ id: ID }))).toMatchObject({ ok: false, reload: true });
      expect(audit.record).not.toHaveBeenCalled();
    },
  );
});
