import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";

import { invoiceExportItems, invoiceExports } from "./invoice-exports";
import { invoicingRuns } from "./invoicing-runs";
import {
  invoiceLines,
  invoiceProposalEvents,
  invoiceProposals,
  invoiceProposalTasks,
  invoiceProposalVersions,
} from "./proposals";

const tables: PgTable[] = [
  invoiceProposals,
  invoiceProposalTasks,
  invoiceProposalVersions,
  invoiceLines,
  invoiceProposalEvents,
  invoiceExports,
  invoiceExportItems,
  invoicingRuns,
];

describe("the tables of the invoice proposals", () => {
  it.each(tables.map((table) => [getTableConfig(table).name, table] as const))(
    "%s: has Row Level Security, and deleting a row never takes other rows with it",
    (_name, table) => {
      const config = getTableConfig(table);
      expect(config.enableRLS).toBe(true);
      // Nothing may disappear through another table: the history is kept for 7 years (A86).
      for (const foreignKey of config.foreignKeys) {
        expect(foreignKey.onDelete).toBe("restrict");
        expect(foreignKey.reference().foreignColumns).toHaveLength(1);
      }
    },
  );
});
