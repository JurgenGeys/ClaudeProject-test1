/**
 * Fixed values of the invoicing that the database schema needs too. No imports, so drizzle-kit and
 * the Node scripts can load it through the schema.
 */
export const units = ["hour", "piece", "meter", "kilogram"] as const;
export type Unit = (typeof units)[number];

/** The hourly rate (`labour`, exactly one item) and the materials share one price list. */
export const priceItemKinds = ["labour", "material"] as const;
export type PriceItemKind = (typeof priceItemKinds)[number];

/** € 10 000,00 per unit. € 0,00 is allowed. */
export const MAX_UNIT_PRICE_CENTS = 1_000_000;
/** "Ander materiaal", an added line and an item of the price list. */
export const DESCRIPTION_MAX_LENGTH = 200;
/** The article code of the accounting package. */
export const ARTICLE_CODE_MAX_LENGTH = 50;

/** The units of "ander materiaal": `hour` is only the unit of the hourly rate. */
export const materialUnits = ["piece", "meter", "kilogram"] as const;
export type MaterialUnit = (typeof materialUnits)[number];

/** Who added a material line to a task. */
export const materialSources = ["technician", "backoffice"] as const;

/** Most material lines of one completion (design facturatie T3, against abuse of the form). */
export const MAX_MATERIALS_PER_COMPLETION = 30;
/** The longest reason of a correction. */
export const CORRECTION_REASON_MAX_LENGTH = 500;

export const proposalStatuses = [
  "concept",
  "approved",
  "delivered",
  "invoiced",
  "credited",
  "not_invoiced",
  "replaced",
  "deleted",
] as const;
export type ProposalStatus = (typeof proposalStatuses)[number];

/**
 * A task is in at most one proposal that counts (US-14 AC-6). The trigger of migration 0017 has
 * the same list; a database test keeps the two equal.
 */
export const COUNTING_PROPOSAL_STATUSES: readonly ProposalStatus[] = [
  "concept",
  "approved",
  "delivered",
  "invoiced",
  "not_invoiced",
];

/** The history of a proposal (US-74 AC-1). */
export const proposalEvents = [
  "created",
  "recalculated",
  "line_added",
  "line_changed",
  "line_removed",
  "line_restored",
  "approved",
  "reverted_to_concept",
  "delivered",
  "confirmed_invoiced",
  "returned_after_delivery",
  "credited",
  "not_invoiced",
  "replaced",
  "deleted",
] as const;

export const lineKinds = ["labour", "material", "extra"] as const;
export type LineKind = (typeof lineKinds)[number];

/** `free`: typed price of "ander materiaal"; `manual`: a price the back office changed. */
export const priceSources = ["list", "manual", "free", "missing"] as const;
export type PriceSource = (typeof priceSources)[number];

export const runTriggers = ["schedule", "manual"] as const;
export const runOutcomes = ["running", "succeeded", "failed"] as const;

/** Keeps every total far below `Number.MAX_SAFE_INTEGER` (design facturatie, "Rekenregels"). */
export const MAX_LINES_PER_VERSION = 100;
/** The invoice and credit note numbers of the accounting package. */
export const PACKAGE_NUMBER_MAX_LENGTH = 50;
/** The reason of an action on a proposal. */
export const PROPOSAL_REASON_MAX_LENGTH = 500;
