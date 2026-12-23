import { describe, expect, it } from "vitest";

import { depotVersionOf, parseDepotForm, readDepotForm } from "./depot-form";

const VERSION = "2026-12-23T10:00:00.123456Z";

describe("depot form (B9)", () => {
  it("reads missing fields as empty text", () => {
    expect(readDepotForm(new FormData())).toEqual({
      version: "",
      street: "",
      postalCode: "",
      city: "",
    });
  });

  it("knows 'no depot yet', a version and a text that is no version", () => {
    expect(depotVersionOf({ version: "" })).toBeNull();
    expect(depotVersionOf({ version: VERSION })).toBe(VERSION);
    expect(depotVersionOf({ version: "gisteren" })).toBeUndefined();
  });

  it("reports every wrong field with the message of the design", () => {
    expect(parseDepotForm({ version: "", street: " ", postalCode: "230", city: "" })).toEqual({
      ok: false,
      fieldErrors: {
        street: "Vul de straat en het huisnummer in.",
        postalCode: "Vul een geldige postcode in (4 cijfers).",
        city: "Vul de gemeente in.",
      },
    });
  });

  it("trims a valid address", () => {
    expect(
      parseDepotForm({
        version: "",
        street: " Industriepark 7 ",
        postalCode: "2300",
        city: "Turnhout",
      }),
    ).toEqual({
      ok: true,
      data: { street: "Industriepark 7", postalCode: "2300", city: "Turnhout" },
    });
  });
});
