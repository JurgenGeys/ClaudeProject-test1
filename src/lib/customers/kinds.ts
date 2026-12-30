/** The kinds of customer (US-65 AC-1), the single place for the values and their Dutch names. */
export const CUSTOMER_KINDS = ["private", "business"] as const;
export type CustomerKind = (typeof CUSTOMER_KINDS)[number];

export const CUSTOMER_KIND_LABELS: Record<CustomerKind, string> = {
  private: "Particulier",
  business: "Onderneming",
};

export const PACKAGE_CUSTOMER_NUMBER_MAX_LENGTH = 50;
