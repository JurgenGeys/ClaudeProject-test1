import { describe, expect, it } from "vitest";

import { proposalStatuses } from "./constants";
import {
  checkProposalTransition,
  proposalActions,
  type ProposalAction,
  type ProposalTransitionRequest,
} from "./transitions";

const office = { role: "backoffice", isActive: true } as const;

/** Design facturatie chapter 5, written out apart from the code. */
const ALLOWED: Record<ProposalAction, [from: string, to: string]> = {
  createProposal: ["new", "concept"],
  addLine: ["concept", "concept"],
  updateLine: ["concept", "concept"],
  removeLine: ["concept", "concept"],
  restoreLine: ["concept", "concept"],
  setLinePrice: ["concept", "concept"],
  setFreeMaterialPrice: ["concept", "concept"],
  approveProposals: ["concept", "approved"],
  deleteProposal: ["concept", "deleted"],
  markNotInvoiced: ["concept", "not_invoiced"],
  revertToConcept: ["approved", "concept"],
  createExport: ["approved", "delivered"],
  confirmInvoiced: ["delivered", "invoiced"],
  returnDelivered: ["delivered", "concept"],
  markCredited: ["invoiced", "credited"],
  invoiceAnyway: ["not_invoiced", "replaced"],
};

const NEEDS_REASON: readonly ProposalAction[] = [
  "deleteProposal",
  "markNotInvoiced",
  "returnDelivered",
  "markCredited",
  "invoiceAnyway",
];

const combinations = (["new", ...proposalStatuses] as const).flatMap((from) =>
  proposalStatuses.flatMap((to) => proposalActions.map((action) => ({ from, to, action }))),
);

/** A request with everything a transition can ask for. */
function request(
  action: ProposalAction,
  changes: Partial<ProposalTransitionRequest> = {},
): ProposalTransitionRequest {
  const [from, to] = ALLOWED[action] as [
    ProposalTransitionRequest["from"],
    ProposalTransitionRequest["to"],
  ];
  return {
    from,
    to,
    action,
    actor: action === "createProposal" ? "run" : office,
    reason: "Garantie",
    hasProblems: false,
    ...changes,
  };
}

const reasonOf = (input: ProposalTransitionRequest) => {
  const decision = checkProposalTransition(input);
  return decision.allowed ? null : decision.reason;
};

describe("checkProposalTransition", () => {
  it("allows exactly the transitions of the design, for every combination", () => {
    const allowed = combinations.filter(
      (combination) => checkProposalTransition(request(combination.action, combination)).allowed,
    );
    const expected = proposalActions.map((action) => ({
      from: ALLOWED[action][0],
      to: ALLOWED[action][1],
      action,
    }));
    expect(allowed).toHaveLength(expected.length);
    expect(allowed).toEqual(expect.arrayContaining(expected));
  });

  it.each(proposalActions)("%s: refuses the wrong actor", (action) => {
    const actors: ProposalTransitionRequest["actor"][] = [
      action === "createProposal" ? office : "run",
      { role: "technician", isActive: true },
    ];
    for (const actor of actors) {
      expect(reasonOf(request(action, { actor }))).toBe("wrong_actor");
    }
  });

  it("refuses an inactive user", () => {
    expect(
      reasonOf(request("approveProposals", { actor: { role: "backoffice", isActive: false } })),
    ).toBe("actor_inactive");
  });

  it.each(proposalActions)("%s: asks a reason only where the design does", (action) => {
    for (const reason of [undefined, "", "   "]) {
      expect(reasonOf(request(action, { reason }))).toBe(
        NEEDS_REASON.includes(action) ? "reason_required" : null,
      );
    }
  });

  it("approves only a proposal that is known to have no problem", () => {
    for (const hasProblems of [true, undefined]) {
      expect(reasonOf(request("approveProposals", { hasProblems }))).toBe("has_problems");
    }
  });
});
