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
