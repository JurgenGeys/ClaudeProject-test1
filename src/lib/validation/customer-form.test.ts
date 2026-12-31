import { describe, expect, it } from "vitest";

import { CUSTOMER_MESSAGES } from "./messages";
import {
  customerIdOf,
  customerVersionOf,
  parseCustomerForm,
  readCustomerForm,
} from "./customer-form";

function formData(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }
  return data;
}

describe("readCustomerForm", () => {
  it("reads the known fields as text and ignores everything else", () => {
    const raw = readCustomerForm(
      formData({ name: "Apotheek Nijs", createdBy: "someone", status: "x", id: "abc" }),
    );
    expect(raw).toEqual({
      id: "abc",
      version: "",
      name: "Apotheek Nijs",
      street: "",
      postalCode: "",
      city: "",
      phone: "",
      email: "",
      notes: "",
      customerKind: "",
      enterpriseNumber: "",
      billingDiffers: "",
      billingStreet: "",
      billingPostalCode: "",
      billingCity: "",
      packageCustomerNumber: "",
    });
  });

  it("reads a file as an empty field", () => {
    const data = new FormData();
    data.set("name", new File(["x"], "x.txt"));
    expect(readCustomerForm(data).name).toBe("");
  });
});

describe("customerIdOf", () => {
  it("is the id when it is a UUID, otherwise null", () => {
    const id = "6f1c1c7e-4f55-4c3b-9d33-0a5b0f2a9c11";
    expect(customerIdOf({ id })).toBe(id);
    expect(customerIdOf({ id: "" })).toBeNull();
    expect(customerIdOf({ id: "1; drop table" })).toBeNull();
  });
});

describe("customerVersionOf", () => {
  it("reads the version of the form", () => {
    const raw = readCustomerForm(formData({ id: "x", version: "2026-12-17T20:18:36.123456Z" }));
    expect(raw.version).toBe("2026-12-17T20:18:36.123456Z");
    expect(customerVersionOf(raw)).toBe("2026-12-17T20:18:36.123456Z");
  });

  it.each([
    "",
    "yesterday",
    "2026-12-17T20:18:36Z",
    "2026-12-17T20:18:36.123Z",
    "2026-02-30T20:18:36.123456Z",
    "2026-12-17 20:18:36.123456+00",
    "2026-12-17T20:18:36.123456Z; drop table customers",
  ])("is null for %j, so the database cast never fails on it", (version) => {
    expect(customerVersionOf({ version })).toBeNull();
  });
});

describe("parseCustomerForm", () => {
  it("accepts a customer with only a name; the empty fields become null", () => {
    const parsed = parseCustomerForm(readCustomerForm(formData({ name: " Fam. Hermans " })));
    expect(parsed).toEqual({
      ok: true,
      data: {
        name: "Fam. Hermans",
        street: null,
        postalCode: null,
        city: null,
        phone: null,
        email: null,
        notes: null,
        customerKind: null,
        enterpriseNumber: null,
        billingStreet: null,
        billingPostalCode: null,
        billingCity: null,
        packageCustomerNumber: null,
      },
    });
  });

  it("reports every wrong field at once, under the key of the form field (design B6)", () => {
    const parsed = parseCustomerForm(
      readCustomerForm(formData({ name: " ", postalCode: "23", email: "geen-mail" })),
    );
    expect(parsed).toEqual({
      ok: false,
      fieldErrors: {
        name: CUSTOMER_MESSAGES.nameRequired,
        postalCode: CUSTOMER_MESSAGES.postalCodeInvalid,
        email: CUSTOMER_MESSAGES.emailInvalid,
      },
    });
  });

  it("reports a text that is too long", () => {
    const parsed = parseCustomerForm(
      readCustomerForm(formData({ name: "A", notes: "x".repeat(5001) })),
    );
    expect(parsed).toMatchObject({ ok: false, fieldErrors: { notes: CUSTOMER_MESSAGES.tooLong } });
  });
});

const business = { name: "Bakkerij Voorbeeld", customerKind: "business" };
const billingAddress = {
  billingDiffers: "on",
  billingStreet: " Voorbeeldstraat 1 ",
  billingPostalCode: "2300",
  billingCity: "Turnhout",
};

const parse = (values: Record<string, string>) =>
  parseCustomerForm(readCustomerForm(formData(values)));

describe("US-65 AC-1: kind of customer and enterprise number", () => {
  it("US-65 AC-1: a business keeps its number as 10 digits", () => {
    expect(parse({ ...business, enterpriseNumber: "BE 0000.000.097" })).toMatchObject({
      ok: true,
      data: { customerKind: "business", enterpriseNumber: "0000000097" },
    });
  });

  it("US-65 AC-1: a business may be saved without a number", () => {
    expect(parse(business)).toMatchObject({ ok: true, data: { enterpriseNumber: null } });
  });

  it.each(["private", ""])(
    "US-65 AC-1: kind '%s' keeps no number, even a wrong one that was sent along",
    (customerKind) => {
      expect(parse({ name: "A", customerKind, enterpriseNumber: "nonsense" })).toMatchObject({
        ok: true,
        data: { customerKind: customerKind || null, enterpriseNumber: null },
      });
    },
  );

  it("US-65 AC-1: refuses a kind that the form does not offer", () => {
    expect(parse({ name: "A", customerKind: "company" })).toEqual({
      ok: false,
      fieldErrors: { customerKind: "Kies Particulier of Onderneming." },
    });
  });

  it.each(["BE 0000.000.000", "BE 0000.000.098", "12345", "BE 2000.000.097", "abc"])(
    "US-65 AC-4: refuses '%s' with the message of the design",
    (enterpriseNumber) => {
      expect(parse({ ...business, enterpriseNumber })).toEqual({
        ok: false,
        fieldErrors: {
          enterpriseNumber: "Dit ondernemingsnummer klopt niet. Vul het in zoals BE 0000.000.097.",
        },
      });
    },
  );
});

// The billing address and the package number are kept here; their use in a proposal and in the
// export file comes with later build tasks, so the criteria of US-65 for them are not named yet.
describe("US-65: billing address and number in the package", () => {
  it("keeps a separate billing address, trimmed", () => {
    expect(parse({ name: "A", ...billingAddress })).toMatchObject({
      ok: true,
      data: {
        billingStreet: "Voorbeeldstraat 1",
        billingPostalCode: "2300",
        billingCity: "Turnhout",
      },
    });
  });

  it("US-65 AC-7: drops the billing address when the box is not ticked", () => {
    expect(parse({ name: "A", ...billingAddress, billingDiffers: "" })).toMatchObject({
      ok: true,
      data: { billingStreet: null, billingPostalCode: null, billingCity: null },
    });
  });

  it("US-65 AC-7: needs all three parts once the box is ticked", () => {
    expect(parse({ name: "A", billingDiffers: "on", billingCity: "Turnhout" })).toEqual({
      ok: false,
      fieldErrors: {
        billingStreet: "Vul de straat en het nummer van het facturatieadres in.",
        billingPostalCode: "Vul de postcode van het facturatieadres in (4 cijfers).",
      },
    });
    expect(parse({ name: "A", ...billingAddress, billingCity: "  " })).toEqual({
      ok: false,
      fieldErrors: { billingCity: "Vul de gemeente van het facturatieadres in." },
    });
  });

  it("checks the billing postal code like the one of the customer", () => {
    expect(parse({ name: "A", ...billingAddress, billingPostalCode: "23" })).toEqual({
      ok: false,
      fieldErrors: { billingPostalCode: "Vul een geldige postcode in (4 cijfers)." },
    });
  });

  it("keeps the number in the package, up to 50 characters of plain text", () => {
    expect(parse({ name: "A", packageCustomerNumber: " 40187 " })).toMatchObject({
      data: { packageCustomerNumber: "40187" },
    });
    expect(parse({ name: "A", packageCustomerNumber: "x".repeat(51) })).toMatchObject({
      ok: false,
      fieldErrors: { packageCustomerNumber: "Deze tekst is te lang. Maak hem korter." },
    });
    expect(parse({ name: "A", packageCustomerNumber: "4\t1" })).toMatchObject({
      ok: false,
      fieldErrors: { packageCustomerNumber: "Gebruik geen speciale tekens." },
    });
  });
});
