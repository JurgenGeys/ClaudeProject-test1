import { describe, expect, it } from "vitest";

import { calculateLines } from "./calculate";
import { type BillingCustomer, findProblems } from "./problems";

const address = { street: "Teststraat 1", postalCode: "2000", city: "Antwerpen" };
const customer: BillingCustomer = {
  ...address,
  kind: "private",
  enterpriseNumber: null,
  billingAddress: null,
};

function lines(hourlyRateCents: number | null, materialPriceCents: number | null) {
  return calculateLines({
    workedMinutes: 60,
    correctedMinutes: null,
    hourlyRateCents,
    materials: [
      {
        source: "free",
        description: "koperen bocht 1/4",
        unit: "piece",
        quantityHundredths: 100,
        unitPriceCents: materialPriceCents,
      },
    ],
  });
}

describe("findProblems", () => {
  it("finds nothing for a complete proposal, also with a price of € 0,00 (A91)", () => {
    expect(findProblems(lines(0, 0), customer)).toEqual([]);
  });

  it("reports a missing hourly rate and a missing material price", () => {
    expect(findProblems(lines(null, null), customer)).toEqual([
      { code: "missing_hourly_rate" },
      { code: "missing_price", description: "koperen bocht 1/4" },
    ]);
  });

  it("ignores a struck line", () => {
    const [labour, material] = lines(6000, null);

    expect(findProblems([labour, { ...material, isRemoved: true }], customer)).toEqual([]);
  });

  it("asks for the kind of customer", () => {
    expect(findProblems([], { ...customer, kind: null })).toEqual([
      { code: "missing_customer_kind" },
    ]);
  });

  it.each([null, "", "  "])("asks a business for its enterprise number (%j)", (number) => {
    expect(findProblems([], { ...customer, kind: "business", enterpriseNumber: number })).toEqual([
      { code: "missing_enterprise_number" },
    ]);
  });

  it("accepts a business with a number", () => {
    expect(
      findProblems([], { ...customer, kind: "business", enterpriseNumber: "0000000097" }),
    ).toEqual([]);
  });

  it.each(["street", "postalCode", "city"] as const)("asks for a full address (%s)", (part) => {
    expect(findProblems([], { ...customer, [part]: null })).toEqual([{ code: "missing_address" }]);
  });

  it("lets a billing address count instead of the address of the customer", () => {
    const noAddress = { ...customer, street: null, postalCode: null, city: null };

    expect(findProblems([], { ...noAddress, billingAddress: address })).toEqual([]);
    expect(findProblems([], { ...customer, billingAddress: { ...address, city: " " } })).toEqual([
      { code: "missing_address" },
    ]);
  });
});
