/**
 * The rules of the status of an invoice proposal (design facturatie chapter 5), as pure functions:
 * no database, no session. A Server Action or the daily run asks `checkProposalTransition` and only
 * then does the conditional update. Everything that is not in `PROPOSAL_TRANSITIONS` is refused.
 */
import type { UserRole } from "@/lib/auth/roles";

import type { ProposalStatus } from "./constants";

/** A new proposal has no status yet. */
export type ProposalTransitionFrom = ProposalStatus | "new";

/** `createProposal` is the daily run; the others are the Server Actions of the design. */
export const proposalActions = [
  "createProposal",
  "addLine",
  "updateLine",
  "removeLine",
  "restoreLine",
  "setLinePrice",
  "setFreeMaterialPrice",
  "approveProposals",
  "deleteProposal",
  "markNotInvoiced",
  "revertToConcept",
  "createExport",
  "confirmInvoiced",
  "returnDelivered",
  "markCredited",
  "invoiceAnyway",
] as const;
export type ProposalAction = (typeof proposalActions)[number];

export interface ProposalTransition {
  from: ProposalTransitionFrom;
  to: ProposalStatus;
  by: "run" | "backoffice";
  action: ProposalAction;
  needsReason?: true;
}

const editConcept = (action: ProposalAction): ProposalTransition => ({
  from: "concept",
  to: "concept",
  by: "backoffice",
  action,
});

export const PROPOSAL_TRANSITIONS: readonly ProposalTransition[] = [
  { from: "new", to: "concept", by: "run", action: "createProposal" },
  editConcept("addLine"),
  editConcept("updateLine"),
  editConcept("removeLine"),
  editConcept("restoreLine"),
  editConcept("setLinePrice"),
  editConcept("setFreeMaterialPrice"),
  { from: "concept", to: "approved", by: "backoffice", action: "approveProposals" },
  {
    from: "concept",
    to: "deleted",
    by: "backoffice",
    action: "deleteProposal",
    needsReason: true,
  },
  {
    from: "concept",
    to: "not_invoiced",
    by: "backoffice",
    action: "markNotInvoiced",
    needsReason: true,
  },
  // An approved proposal is in no export file: that would have made it `delivered`.
  { from: "approved", to: "concept", by: "backoffice", action: "revertToConcept" },
  { from: "approved", to: "delivered", by: "backoffice", action: "createExport" },
  { from: "delivered", to: "invoiced", by: "backoffice", action: "confirmInvoiced" },
  {
    from: "delivered",
    to: "concept",
    by: "backoffice",
    action: "returnDelivered",
    needsReason: true,
  },
  {
    from: "invoiced",
    to: "credited",
    by: "backoffice",
    action: "markCredited",
    needsReason: true,
  },
  {
    from: "not_invoiced",
    to: "replaced",
    by: "backoffice",
    action: "invoiceAnyway",
    needsReason: true,
  },
];

export interface ProposalTransitionRequest {
  from: ProposalTransitionFrom;
  to: ProposalStatus;
  action: ProposalAction;
  /** The daily run, or the signed-in user. */
  actor: "run" | { role: UserRole; isActive: boolean };
  reason?: string;
  /** `approveProposals`: whether `findProblems` found something. Unknown counts as a problem. */
  hasProblems?: boolean;
}

export type ProposalTransitionDenial =
  "transition_not_allowed" | "wrong_actor" | "actor_inactive" | "reason_required" | "has_problems";

export type ProposalTransitionDecision =
  { allowed: true } | { allowed: false; reason: ProposalTransitionDenial };

function actorDenial(
  actor: ProposalTransitionRequest["actor"],
  by: ProposalTransition["by"],
): ProposalTransitionDenial | null {
  if (actor === "run") {
    return by === "run" ? null : "wrong_actor";
  }
  if (!actor.isActive) {
    return "actor_inactive";
  }
  return actor.role === by ? null : "wrong_actor";
}

function denial(request: ProposalTransitionRequest): ProposalTransitionDenial | null {
  const transition = PROPOSAL_TRANSITIONS.find(
    ({ from, to, action }) =>
      from === request.from && to === request.to && action === request.action,
  );
  if (!transition) {
    return "transition_not_allowed";
  }
  const problem = actorDenial(request.actor, transition.by);
  if (problem) {
    return problem;
  }
  if (transition.needsReason && !request.reason?.trim()) {
    return "reason_required";
  }
  if (transition.action === "approveProposals" && request.hasProblems !== false) {
    return "has_problems";
  }
  return null;
}

export function checkProposalTransition(
  request: ProposalTransitionRequest,
): ProposalTransitionDecision {
  const reason = denial(request);
  return reason ? { allowed: false, reason } : { allowed: true };
}
