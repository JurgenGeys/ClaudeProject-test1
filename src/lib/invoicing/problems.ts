/**
 * What blocks the approval of a proposal (design facturatie chapter 6 and B6): a line without a
 * price, or missing billing data of the customer. A price of € 0,00 is no problem (A91).
 */
import type { ProposalLine } from "./calculate";

interface Address {
  street: string | null;
  postalCode: string | null;
  city: string | null;
}

export interface BillingCustomer extends Address {
  kind: "private" | "business" | null;
  enterpriseNumber: string | null;
  /** Only when it differs from the address of the customer; then it counts instead. */
  billingAddress: Address | null;
}

export type ProposalProblem =
  | { code: "missing_hourly_rate" }
  | { code: "missing_price"; description: string }
  | { code: "missing_customer_kind" }
  | { code: "missing_enterprise_number" }
  | { code: "missing_address" };

type PricedLine = Pick<ProposalLine, "kind" | "description" | "unitPriceCents" | "isRemoved">;

function lineProblems(lines: readonly PricedLine[]): ProposalProblem[] {
  return lines
    .filter((line) => !line.isRemoved && line.unitPriceCents === null)
    .map((line) =>
      line.kind === "labour"
        ? { code: "missing_hourly_rate" }
        : { code: "missing_price", description: line.description },
    );
}

function isComplete(address: Address): boolean {
  return [address.street, address.postalCode, address.city].every((part) => part?.trim());
}

function customerProblems(customer: BillingCustomer): ProposalProblem[] {
  const problems: ProposalProblem[] = [];
  if (customer.kind === null) {
    problems.push({ code: "missing_customer_kind" });
  }
  if (customer.kind === "business" && !customer.enterpriseNumber?.trim()) {
    problems.push({ code: "missing_enterprise_number" });
  }
  if (!isComplete(customer.billingAddress ?? customer)) {
    problems.push({ code: "missing_address" });
  }
  return problems;
}

/** All problems, those of the lines first. An empty list means the proposal can be approved. */
export function findProblems(
  lines: readonly PricedLine[],
  customer: BillingCustomer,
): ProposalProblem[] {
  return [...lineProblems(lines), ...customerProblems(customer)];
}
