import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const requireRole = vi.fn();
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  requireRole: (...args: unknown[]) => requireRole(...args),
}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));

// `transaction` hands a stand-in transaction to the callback, like Drizzle (and rejects when it throws).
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
const insertCustomer = vi.fn();
const updateCustomerFields = vi.fn();
vi.mock("@/lib/customers/save", () => ({
  insertCustomer: (...args: unknown[]) => insertCustomer(...args),
  updateCustomerFields: (...args: unknown[]) => updateCustomerFields(...args),
}));
vi.mock("@/lib/customers/search", () => ({ findCustomers: vi.fn() }));
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));
const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));

import { AuthError } from "@/lib/auth/session";

import { createCustomer, updateCustomer } from "./actions";

const sofie = {
  id: "s1",
  email: "sofie@frisair.be",
  fullName: "Sofie Peeters",
  role: "backoffice",
};
const ID = "6f1c1c7e-4f55-4c3b-9d33-0a5b0f2a9c11";
const VERSION = "2026-12-17T20:18:36.123456Z";

function formData(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }
  return data;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  redirect.mockImplementation((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  });
  requireRole.mockResolvedValue(sofie);
  insertCustomer.mockResolvedValue(ID);
  updateCustomerFields.mockResolvedValue({ kind: "updated", changedFields: ["name", "phone"] });
});

describe.each([
  ["createCustomer", createCustomer, { name: "Fam. Hermans" }],
  ["updateCustomer", updateCustomer, { id: ID, version: VERSION, name: "Fam. Hermans" }],
])("%s: access", (_name, action, values) => {
  it("checks the backoffice role first and writes nothing for anyone else", async () => {
    const refusal = new AuthError("forbidden", "t1");
    requireRole.mockRejectedValue(refusal);
    expect(await action(null, formData(values))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Je hebt geen toegang om dit te doen.",
    });
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(insertCustomer).not.toHaveBeenCalled();
    expect(updateCustomerFields).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
    // The refusal is noted in the audit log, with the name of this action and the role it needs.
    expect(audit.denied).toHaveBeenCalledWith(db, refusal, {
      operation: _name,
      requiredRole: "backoffice",
    });
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("does not hide unexpected errors of the role check", async () => {
    requireRole.mockRejectedValue(new Error("boom"));
    await expect(action(null, formData(values))).rejects.toThrow("boom");
  });

  it("reports every wrong field and writes nothing", async () => {
    expect(
      await action(null, formData({ ...values, name: "", postalCode: "12", email: "x" })),
    ).toEqual({
      ok: false,
      fieldErrors: {
        name: "Vul de naam van de klant in.",
        postalCode: "Vul een geldige postcode in (4 cijfers).",
        email: "Dit e-mailadres is niet geldig. Controleer het of laat het leeg.",
      },
    });
    expect(insertCustomer).not.toHaveBeenCalled();
    expect(updateCustomerFields).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });
});

describe("createCustomer", () => {
  it("saves the validated customer for the user and continues to the customer page", async () => {
    await expect(
      createCustomer(
        null,
        formData({ name: " Fam. Hermans ", city: "Vosselaar", createdBy: "forged" }),
      ),
    ).rejects.toThrow(`NEXT_REDIRECT /customers/${ID}?saved=1`);
    expect(insertCustomer).toHaveBeenCalledWith(tx, "s1", {
      name: "Fam. Hermans",
      street: null,
      postalCode: null,
      city: "Vosselaar",
      phone: null,
      email: null,
      notes: null,
      customerKind: null,
      enterpriseNumber: null,
      billingStreet: null,
      billingPostalCode: null,
      billingCity: null,
      packageCustomerNumber: null,
    });
    expect(revalidatePath).toHaveBeenCalledWith("/customers");
  });

  it("writes customer_created in the same transaction: the actor, the new customer, no values", async () => {
    await expect(createCustomer(null, formData({ name: "Fam. Hermans" }))).rejects.toThrow(
      "NEXT_REDIRECT",
    );
    expect(audit.record).toHaveBeenCalledTimes(1);
    expect(audit.record).toHaveBeenCalledWith(tx, {
      action: "customer_created",
      outcome: "success",
      actorId: "s1",
      objectId: ID,
    });
  });

  it("does not save the customer when the event cannot be written (the transaction fails)", async () => {
    audit.record.mockRejectedValue(new Error("audit insert failed"));
    expect(await createCustomer(null, formData({ name: "Fam. Hermans" }))).toMatchObject({
      ok: false,
      formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    });
    expect(redirect).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("writes no event when saving fails", async () => {
    insertCustomer.mockRejectedValue(new Error("boom"));
    await createCustomer(null, formData({ name: "Fam. Hermans" }));
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("reports a technical problem when saving fails, without logging what was typed", async () => {
    insertCustomer.mockRejectedValue(
      Object.assign(new Error("insert 'Fam. Hermans'"), { code: "08006" }),
    );
    expect(await createCustomer(null, formData({ name: "Fam. Hermans" }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    });
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("Hermans");
    expect(redirect).not.toHaveBeenCalled();
  });
});

describe("updateCustomer", () => {
  it("saves the fields of the customer with the id of the form and continues to the page", async () => {
    await expect(
      updateCustomer(
        null,
        formData({ id: ID, version: VERSION, name: "Fam. Hermans", phone: "0472 58 61 14" }),
      ),
    ).rejects.toThrow(`NEXT_REDIRECT /customers/${ID}?saved=1`);
    expect(updateCustomerFields).toHaveBeenCalledWith(
      tx,
      ID,
      VERSION,
      expect.objectContaining({ name: "Fam. Hermans", phone: "0472 58 61 14", street: null }),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/customers");
  });

  it("writes customer_updated in the same transaction, with the names of the changed fields only", async () => {
    await expect(
      updateCustomer(
        null,
        formData({ id: ID, version: VERSION, name: "Fam. Hermans", phone: "0472 58 61 14" }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(audit.record).toHaveBeenCalledTimes(1);
    expect(audit.record).toHaveBeenCalledWith(tx, {
      action: "customer_updated",
      outcome: "success",
      actorId: "s1",
      objectId: ID,
      details: { changed_fields: ["name", "phone"] },
    });
    expect(JSON.stringify(audit.record.mock.calls)).not.toContain("Hermans");
    expect(JSON.stringify(audit.record.mock.calls)).not.toContain("0472");
  });

  it("does not save the change when the event cannot be written (the transaction fails)", async () => {
    audit.record.mockRejectedValue(new Error("audit insert failed"));
    expect(
      await updateCustomer(null, formData({ id: ID, version: VERSION, name: "X" })),
    ).toMatchObject({
      ok: false,
      formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    });
    expect(redirect).not.toHaveBeenCalled();
  });

  it.each(["", "not-a-uuid"])("refuses the id %j without writing", async (id) => {
    expect(await updateCustomer(null, formData({ id, name: "X" }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Deze klant bestaat niet (meer).",
    });
    expect(updateCustomerFields).not.toHaveBeenCalled();
  });

  it("says so when the customer does not exist any more", async () => {
    updateCustomerFields.mockResolvedValue({ kind: "not-found" });
    expect(await updateCustomer(null, formData({ id: ID, version: VERSION, name: "X" }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Deze klant bestaat niet (meer).",
    });
    expect(redirect).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("refuses a save of a customer that somebody else changed meanwhile, with a button to reload, and writes no event", async () => {
    updateCustomerFields.mockResolvedValue({ kind: "changed" });
    expect(await updateCustomer(null, formData({ id: ID, version: VERSION, name: "X" }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Deze klant is intussen gewijzigd. Bekijk de klant opnieuw.",
      reload: true,
    });
    expect(redirect).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it.each([
    ["missing", ""],
    ["not a version", "yesterday"],
    ["without microseconds", "2026-12-17T20:18:36Z"],
    ["injection", "2026-12-17T20:18:36.123456Z'; drop table customers; --"],
  ])(
    "answers a form with a version that is %s like a customer that changed, without touching the database",
    async (_why, version) => {
      expect(await updateCustomer(null, formData({ id: ID, version, name: "X" }))).toEqual({
        ok: false,
        fieldErrors: {},
        formError: "Deze klant is intussen gewijzigd. Bekijk de klant opnieuw.",
        reload: true,
      });
      expect(updateCustomerFields).not.toHaveBeenCalled();
      expect(audit.record).not.toHaveBeenCalled();
    },
  );

  it("does not offer a reload for a field error or an unknown customer", async () => {
    expect(
      await updateCustomer(null, formData({ id: ID, version: VERSION, name: "" })),
    ).not.toHaveProperty("reload");
    updateCustomerFields.mockResolvedValue({ kind: "not-found" });
    expect(
      await updateCustomer(null, formData({ id: ID, version: VERSION, name: "X" })),
    ).not.toHaveProperty("reload");
  });

  it("reports a technical problem when saving fails", async () => {
    updateCustomerFields.mockRejectedValue(new Error("boom"));
    expect(
      await updateCustomer(null, formData({ id: ID, version: VERSION, name: "X" })),
    ).toMatchObject({
      ok: false,
      formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    });
  });
});

describe.each([
  ["createCustomer", createCustomer, {}],
  ["updateCustomer", updateCustomer, { id: ID, version: VERSION }],
])("%s: invoicing details", (_name, action, identity) => {
  const values = { ...identity, name: "Bakkerij Voorbeeld", customerKind: "business" };
  const written = () => [...insertCustomer.mock.calls, ...updateCustomerFields.mock.calls];

  it("US-65 AC-4: a wrong enterprise number gives a message and nothing is saved", async () => {
    expect(
      await action(null, formData({ ...values, enterpriseNumber: "BE 0000.000.000" })),
    ).toEqual({
      ok: false,
      fieldErrors: {
        enterpriseNumber: "Dit ondernemingsnummer klopt niet. Vul het in zoals BE 0000.000.097.",
      },
    });
    expect(written()).toEqual([]);
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("US-65 AC-1: saves the kind and the number as 10 digits", async () => {
    await expect(
      action(null, formData({ ...values, enterpriseNumber: "BE 0000.000.097" })),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(written()).toHaveLength(1);
    expect(written()[0].at(-1)).toMatchObject({
      customerKind: "business",
      enterpriseNumber: "0000000097",
    });
  });

  const billing = {
    billingDiffers: "on",
    billingStreet: "Voorbeeldstraat 1",
    billingPostalCode: "2300",
    billingCity: "Turnhout",
  };

  it.each([
    ["billingStreet", "Vul de straat en het nummer van het facturatieadres in."],
    ["billingPostalCode", "Vul de postcode van het facturatieadres in (4 cijfers)."],
    ["billingCity", "Vul de gemeente van het facturatieadres in."],
  ])(
    "US-65 AC-7: a ticked box without %s gives a message and nothing is saved",
    async (field, message) => {
      expect(await action(null, formData({ ...values, ...billing, [field]: "" }))).toEqual({
        ok: false,
        fieldErrors: { [field]: message },
      });
      expect(written()).toEqual([]);
      expect(audit.record).not.toHaveBeenCalled();
    },
  );

  it("US-65 AC-7: without the tick no billing address is saved, even one that was sent along", async () => {
    await expect(
      action(null, formData({ ...values, ...billing, billingDiffers: "" })),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(written()).toHaveLength(1);
    expect(written()[0].at(-1)).toMatchObject({
      billingStreet: null,
      billingPostalCode: null,
      billingCity: null,
    });
  });
});
