/**
 * Reading invoice proposals for the back office. They hold prices, so nothing of the technician may
 * use this (A72).
 */
import "server-only";

import { asc, desc, eq, inArray } from "drizzle-orm";

import type { Database } from "@/db/client";
import {
  customers,
  invoiceLines,
  invoiceProposalEvents,
  invoiceProposals,
  invoiceProposalTasks,
  invoiceProposalVersions,
  profiles,
  tasks,
} from "@/db/schema";

/**
 * One proposal by its number, with its tasks and every version with its lines (US-72 comes with
 * the screen). A deleted proposal is returned too: its page says who deleted it.
 */
export async function queryProposal(db: Pick<Database, "select">, number: number) {
  const [row] = await db
    .select({ proposal: invoiceProposals, customerName: customers.name })
    .from(invoiceProposals)
    .innerJoin(customers, eq(customers.id, invoiceProposals.customerId))
    .where(eq(invoiceProposals.number, number));
  if (!row) {
    return null;
  }
  const taskNumbers = await db
    .select({ number: tasks.number })
    .from(invoiceProposalTasks)
    .innerJoin(tasks, eq(tasks.id, invoiceProposalTasks.taskId))
    .where(eq(invoiceProposalTasks.proposalId, row.proposal.id))
    .orderBy(asc(tasks.number));
  const versions = await db
    .select()
    .from(invoiceProposalVersions)
    .where(eq(invoiceProposalVersions.proposalId, row.proposal.id))
    .orderBy(desc(invoiceProposalVersions.version));
  const lines = await db
    .select()
    .from(invoiceLines)
    .where(
      inArray(
        invoiceLines.versionId,
        versions.map((version) => version.id),
      ),
    )
    .orderBy(asc(invoiceLines.position));
  const linesByVersion = Map.groupBy(lines, (line) => line.versionId);
  return {
    ...row.proposal,
    customerName: row.customerName,
    taskNumbers: taskNumbers.map((task) => task.number),
    versions: versions.map((version) => ({
      ...version,
      lines: linesByVersion.get(version.id) ?? [],
    })),
  };
}

/** The history of a proposal, the newest first. `actorName` is empty for the daily run. */
export function queryProposalHistory(db: Pick<Database, "select">, proposalId: string) {
  return db
    .select({
      action: invoiceProposalEvents.action,
      version: invoiceProposalEvents.version,
      occurredAt: invoiceProposalEvents.occurredAt,
      actorName: profiles.fullName,
      reason: invoiceProposalEvents.reason,
      exportNumber: invoiceProposalEvents.exportNumber,
      invoiceNumber: invoiceProposalEvents.invoiceNumber,
    })
    .from(invoiceProposalEvents)
    .leftJoin(profiles, eq(profiles.id, invoiceProposalEvents.actorId))
    .where(eq(invoiceProposalEvents.proposalId, proposalId))
    .orderBy(desc(invoiceProposalEvents.occurredAt));
}
