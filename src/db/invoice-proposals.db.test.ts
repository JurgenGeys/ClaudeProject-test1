import { eq, sql, type SQL } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import * as schema from "@/db/schema";
import { cleanUpExpiredAuditEvents } from "@/lib/audit/record";
import {
  COUNTING_PROPOSAL_STATUSES,
  MAX_LINES_PER_VERSION,
  proposalStatuses,
  type ProposalStatus,
} from "@/lib/invoicing/constants";
import { queryProposal, queryProposalHistory } from "@/lib/invoicing/proposals";

// The data model of the invoice proposals (BT-F06) against the real database: the unique index and
// the triggers. Most tests run in a transaction that is rolled back. The races need two
// connections that see each other's locks, so their data is committed and removed again.
vi.mock("server-only", () => ({}));

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL is not set. Start the local Supabase (`supabase start`) and set DATABASE_URL.",
  );
}

class Rollback extends Error {}

type Db = ReturnType<typeof drizzle<typeof schema>>;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const clients: postgres.Sql[] = [];
function connect(): Db {
  const client = postgres(url!, { max: 1, prepare: false });
  clients.push(client);
  return drizzle(client, { schema });
}

let db: Db;
beforeAll(() => {
  db = connect();
});
afterAll(async () => {
  await Promise.all(clients.map((client) => client.end()));
});

async function inRolledBackTransaction(work: (tx: Tx) => Promise<void>): Promise<void> {
  await expect(
    db.transaction(async (tx) => {
      await work(tx);
      throw new Rollback();
    }),
  ).rejects.toBeInstanceOf(Rollback);
}

/** The Postgres error code of a statement that must be refused; the transaction stays usable. */
async function refusedWith(tx: Tx, statement: SQL | ((inner: Tx) => Promise<unknown>)) {
  try {
    await tx.transaction(async (inner) => {
      await (typeof statement === "function" ? statement(inner) : inner.execute(statement));
    });
  } catch (error) {
    const { code, cause } = error as { code?: string; cause?: { code?: string } };
    return code ?? cause?.code;
  }
  return "accepted";
}

const UNIQUE_VIOLATION = "23505";
const CHECK_VIOLATION = "23514";
const REFUSED = "23001";

/** An office user, a customer and a completed task. */
async function setUp(tx: Tx | Db) {
  const [user] = await tx.execute<{ id: string }>(sql`
    insert into auth.users (id, email)
    values (gen_random_uuid(), gen_random_uuid() || '@proposals-test.example') returning id`);
  const office = user!.id;
  await tx.execute(sql`
    insert into public.profiles (id, full_name, email, role, is_active, invite_pending)
    values (${office}, 'Sofie', ${office} || '@proposals-test.example', 'backoffice', true, false)`);
  const [customer] = await tx.execute<{ id: string }>(sql`
    insert into public.customers (name, created_by) values ('Voorstel-testklant', ${office})
    returning id`);
  const [task] = await tx.execute<{ id: string; number: number }>(sql`
    insert into public.tasks (customer_id, location_street, location_postal_code, location_city,
      work_type, instructions, scheduled_date, start_time, assignee_id, status, picked_up_at,
      created_by, updated_by)
    values (${customer!.id}, 'Straat 1', '2300', 'Turnhout', 'maintenance', 'Onderhoud',
      '2030-03-15', '09:00', ${office}, 'completed', now(), ${office}, ${office})
    returning id, number`);
  return { office, customerId: customer!.id, taskId: task!.id, taskNumber: task!.number };
}

type World = Awaited<ReturnType<typeof setUp>>;

async function createProposal(tx: Tx | Db, world: World, status: ProposalStatus = "concept") {
  const [proposal] = await tx
    .insert(schema.invoiceProposals)
    .values({ customerId: world.customerId, status })
    .returning();
  return proposal!;
}

/** `counts` is what the application claims; the database decides. */
const link = (tx: Tx | Db, proposalId: string, taskId: string, counts = true) =>
  tx.insert(schema.invoiceProposalTasks).values({ proposalId, taskId, counts });

const setStatus = (tx: Tx | Db, id: string, status: ProposalStatus) =>
  tx.update(schema.invoiceProposals).set({ status }).where(eq(schema.invoiceProposals.id, id));

const countsOf = async (tx: Tx, proposalId: string) => {
  const [row] = await tx
    .select()
    .from(schema.invoiceProposalTasks)
    .where(eq(schema.invoiceProposalTasks.proposalId, proposalId));
  return row!.counts;
};

async function createVersion(tx: Tx | Db, proposalId: string, version = 1) {
  const [row] = await tx
    .insert(schema.invoiceProposalVersions)
    .values({ proposalId, version, vatRateBasisPoints: 2100 })
    .returning();
  return row!.id;
}

const lineValues = (versionId: string, taskId: string, position = 1) => ({
  versionId,
  taskId,
  position,
  kind: "labour" as const,
  description: "Arbeid",
  quantityHundredths: 150,
  unit: "hour" as const,
  unitPriceCents: 6000,
  priceSource: "list" as const,
  lineAmountCents: 9000,
});

const approve = (tx: Tx | Db, versionId: string, office: string) =>
  tx
    .update(schema.invoiceProposalVersions)
    .set({ approvedAt: new Date(), approvedBy: office, billingName: "Voorstel-testklant" })
    .where(eq(schema.invoiceProposalVersions.id, versionId));

/** A proposal with one version and one line, linked to the task. */
async function createFull(tx: Tx, world: World) {
  const proposal = await createProposal(tx, world);
  await link(tx, proposal.id, world.taskId);
  const versionId = await createVersion(tx, proposal.id);
  await tx.insert(schema.invoiceLines).values(lineValues(versionId, world.taskId));
  return { proposal, versionId };
}

describe("invoice_proposal_tasks", () => {
  it("counts follows every status of the proposal, also on insert", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      const proposal = await createProposal(tx, world);
      await link(tx, proposal.id, world.taskId, false);
      for (const status of proposalStatuses) {
        await setStatus(tx, proposal.id, status);
        expect([status, await countsOf(tx, proposal.id)]).toEqual([
          status,
          COUNTING_PROPOSAL_STATUSES.includes(status),
        ]);
      }
      const closed = await createProposal(tx, world, "replaced");
      await link(tx, closed.id, world.taskId, true);
      expect(await countsOf(tx, closed.id)).toBe(false);
    });
  });

  it("refuses a second counting proposal for a task, and accepts one once it is free", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      const first = await createProposal(tx, world);
      await link(tx, first.id, world.taskId);
      const second = await createProposal(tx, world);
      const linkSecond = (inner: Tx) => link(inner, second.id, world.taskId);
      for (const status of COUNTING_PROPOSAL_STATUSES) {
        await setStatus(tx, first.id, status);
        expect(await refusedWith(tx, linkSecond)).toBe(UNIQUE_VIOLATION);
      }
      // Writing `counts = false` by hand does not get around it.
      expect(await refusedWith(tx, (inner) => link(inner, second.id, world.taskId, false))).toBe(
        UNIQUE_VIOLATION,
      );
      await setStatus(tx, first.id, "credited");
      expect(await refusedWith(tx, linkSecond)).toBe("accepted");
      // The old one cannot start counting again.
      expect(await refusedWith(tx, (inner) => setStatus(inner, first.id, "concept"))).toBe(
        UNIQUE_VIOLATION,
      );
    });
  });

  it("gives one of two connections that link the same task at once the refusal", async () => {
    const world = await setUp(db);
    const first = await createProposal(db, world);
    const second = await createProposal(db, world);
    try {
      let linked!: () => void;
      const firstLinked = new Promise<void>((resolve) => (linked = resolve));
      let release!: () => void;
      const released = new Promise<void>((resolve) => (release = resolve));
      const winner = connect().transaction(async (tx) => {
        await link(tx, first.id, world.taskId);
        linked();
        await released;
      });
      await firstLinked;
      const loser = connect()
        .transaction((tx) => link(tx, second.id, world.taskId))
        .then(
          () => "accepted",
          (error: { cause?: { code?: string } }) => error.cause?.code,
        );
      // The second one waits for the first; only then is the refusal certain.
      try {
        await waitUntilBlocked();
      } finally {
        release();
        await winner;
      }
      expect(await loser).toBe(UNIQUE_VIOLATION);
    } finally {
      await removeCommitted(world);
    }
  });
});

/** Waits until a statement of another connection waits for a lock. */
async function waitUntilBlocked(): Promise<void> {
  await vi.waitFor(
    async () => {
      const waiting = await db.execute(sql`
        select 1 from pg_stat_activity
        where datname = current_database() and wait_event_type = 'Lock'
          and query ilike '%invoice_%'`);
      expect(waiting.length).toBeGreaterThan(0);
    },
    { timeout: 3000 },
  );
}

/** Only for unapproved, committed test data: there is no history and no approved version. */
async function removeCommitted({ office, customerId, taskId }: World): Promise<void> {
  const theirs = sql`(select id from public.invoice_proposals where customer_id = ${customerId})`;
  await db.execute(sql`delete from public.invoice_lines where task_id = ${taskId}`);
  await db.execute(
    sql`delete from public.invoice_proposal_versions where proposal_id in ${theirs}`,
  );
  await db.execute(sql`delete from public.invoice_proposal_tasks where proposal_id in ${theirs}`);
  await db.execute(sql`delete from public.invoice_proposals where customer_id = ${customerId}`);
  await db.execute(sql`delete from public.tasks where id = ${taskId}`);
  await db.execute(sql`delete from public.customers where id = ${customerId}`);
  await db.execute(sql`delete from public.profiles where id = ${office}`);
  await db.execute(sql`delete from auth.users where id = ${office}`);
}

describe("an approved version", () => {
  it("cannot change, and neither can its lines", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      const { proposal, versionId } = await createFull(tx, world);
      await approve(tx, versionId, world.office);
      const other = await createVersion(tx, proposal.id, 2);
      const statements = [
        sql`update public.invoice_proposal_versions set total_cents = 1, vat_cents = 1,
          subtotal_cents = 1 where id = ${versionId}`,
        sql`update public.invoice_proposal_versions set billing_name = 'Ander'
          where id = ${versionId}`,
        // Reverting may not smuggle in another change or another value.
        sql`update public.invoice_proposal_versions set approved_at = null, approved_by = null,
          version = 3 where id = ${versionId}`,
        sql`update public.invoice_proposal_versions set approved_at = null, approved_by = null,
          billing_name = 'Ander' where id = ${versionId}`,
        sql`delete from public.invoice_proposal_versions where id = ${versionId}`,
        sql`update public.invoice_lines set unit_price_cents = 1 where version_id = ${versionId}`,
        sql`update public.invoice_lines set version_id = ${other} where version_id = ${versionId}`,
        sql`delete from public.invoice_lines where version_id = ${versionId}`,
        sql`truncate public.invoice_lines`,
        sql`truncate public.invoice_proposal_versions cascade`,
      ];
      for (const statement of statements) {
        expect(await refusedWith(tx, statement)).toBe(REFUSED);
      }
      expect(
        await refusedWith(tx, (inner) =>
          inner.insert(schema.invoiceLines).values(lineValues(versionId, world.taskId, 2)),
        ),
      ).toBe(REFUSED);
    });
  });

  it("can go back to concept while it is in no export file", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      const { versionId } = await createFull(tx, world);
      await approve(tx, versionId, world.office);
      await tx
        .update(schema.invoiceProposalVersions)
        .set({ approvedAt: null, approvedBy: null, billingName: null })
        .where(eq(schema.invoiceProposalVersions.id, versionId));
      expect(
        await refusedWith(
          tx,
          sql`update public.invoice_lines set unit_price_cents = 1
          where version_id = ${versionId}`,
        ),
      ).toBe("accepted");
    });
  });

  it("cannot go back once it is in an export file, and goes in one file only", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      const { versionId } = await createFull(tx, world);
      await approve(tx, versionId, world.office);
      const [first, second] = await tx
        .insert(schema.invoiceExports)
        .values([{ createdBy: world.office }, { createdBy: world.office }])
        .returning();
      await tx.insert(schema.invoiceExportItems).values({ exportId: first!.id, versionId });
      expect(
        await refusedWith(
          tx,
          sql`update public.invoice_proposal_versions
          set approved_at = null, approved_by = null where id = ${versionId}`,
        ),
      ).toBe(REFUSED);
      expect(
        await refusedWith(tx, (inner) =>
          inner.insert(schema.invoiceExportItems).values({ exportId: second!.id, versionId }),
        ),
      ).toBe(UNIQUE_VIOLATION);
    });
  });

  it("makes a line that is added during the approval wait, and then refuses it", async () => {
    const world = await setUp(db);
    const proposal = await createProposal(db, world);
    const versionId = await createVersion(db, proposal.id);
    try {
      let approved!: () => void;
      const isApproved = new Promise<void>((resolve) => (approved = resolve));
      let release!: () => void;
      const released = new Promise<void>((resolve) => (release = resolve));
      const approval = connect().transaction(async (tx) => {
        await approve(tx, versionId, world.office);
        approved();
        await released;
      });
      await isApproved;
      const adding = connect()
        .insert(schema.invoiceLines)
        .values(lineValues(versionId, world.taskId))
        .then(
          () => "accepted",
          (error: { cause?: { code?: string } }) => error.cause?.code,
        );
      try {
        await waitUntilBlocked();
      } finally {
        release();
        await approval;
      }
      expect(await adding).toBe(REFUSED);
    } finally {
      // In no export file, so it can go back to concept and be removed.
      await db
        .update(schema.invoiceProposalVersions)
        .set({ approvedAt: null, approvedBy: null })
        .where(eq(schema.invoiceProposalVersions.id, versionId));
      await removeCommitted(world);
    }
  });
});

describe("limits of the tables", () => {
  it(`holds at most ${MAX_LINES_PER_VERSION} lines, and every total or none`, async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      const { versionId } = await createFull(tx, world);
      const insertAt = (position: number) => (inner: Tx) =>
        inner.insert(schema.invoiceLines).values(lineValues(versionId, world.taskId, position));
      expect(await refusedWith(tx, insertAt(MAX_LINES_PER_VERSION))).toBe("accepted");
      expect(await refusedWith(tx, insertAt(MAX_LINES_PER_VERSION + 1))).toBe(CHECK_VIOLATION);
      expect(await refusedWith(tx, insertAt(1))).toBe(UNIQUE_VIOLATION);
      expect(
        await refusedWith(
          tx,
          sql`update public.invoice_proposal_versions set total_cents = 1
          where id = ${versionId}`,
        ),
      ).toBe(CHECK_VIOLATION);
    });
  });

  it("allows one running run at a time", async () => {
    await inRolledBackTransaction(async (tx) => {
      // A year no other test uses; the index is over the whole table.
      const run = (outcome: "running" | "succeeded") => (inner: Tx) =>
        inner
          .insert(schema.invoicingRuns)
          .values({ trigger: "schedule", outcome, startDate: "2031-01-01" });
      expect(await refusedWith(tx, run("running"))).toBe("accepted");
      expect(await refusedWith(tx, run("running"))).toBe(UNIQUE_VIOLATION);
      expect(await refusedWith(tx, run("succeeded"))).toBe("accepted");
    });
  });

  it("gives every change of a proposal a later version", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      const proposal = await createProposal(tx, world);
      await setStatus(tx, proposal.id, "approved");
      const read = await queryProposal(tx, proposal.number!);
      expect(read!.updatedAt.getTime()).toBeGreaterThan(proposal.updatedAt.getTime());
    });
  });
});

describe("history and retention", () => {
  const sixYearsAgo = new Date(new Date().getFullYear() - 6, 0, 1);

  it("invoice_proposal_events refuses UPDATE, DELETE and TRUNCATE", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      const proposal = await createProposal(tx, world);
      await tx
        .insert(schema.invoiceProposalEvents)
        .values({ proposalId: proposal.id, version: 1, action: "created" });
      for (const statement of [
        sql`update public.invoice_proposal_events set reason = 'x'`,
        sql`delete from public.invoice_proposal_events where proposal_id = ${proposal.id}`,
        sql`truncate public.invoice_proposal_events`,
      ]) {
        expect(await refusedWith(tx, statement)).toBe(REFUSED);
      }
    });
  });

  it("US-74 AC-4: the clean-up of the audit log keeps proposals and prices of 6 years old", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      const { proposal } = await createFull(tx, world);
      await tx.insert(schema.invoiceProposalEvents).values({
        proposalId: proposal.id,
        version: 1,
        action: "created",
        occurredAt: sixYearsAgo,
      });
      const [item] = await tx
        .insert(schema.priceItems)
        .values({
          kind: "material",
          description: "Leiding",
          unit: "meter",
          createdBy: world.office,
        })
        .returning();
      await tx.insert(schema.priceVersions).values({
        priceItemId: item!.id,
        validFrom: "2020-01-01",
        unitPriceCents: 1250,
        createdAt: sixYearsAgo,
        createdBy: world.office,
      });
      await tx.insert(schema.auditEvents).values({
        action: "customer_created",
        outcome: "success",
        objectId: proposal.id,
        occurredAt: sixYearsAgo,
      });

      await cleanUpExpiredAuditEvents(tx);

      // The clean-up did run.
      expect(
        await tx
          .select()
          .from(schema.auditEvents)
          .where(eq(schema.auditEvents.objectId, proposal.id)),
      ).toEqual([]);
      const read = await queryProposal(tx, proposal.number!);
      expect(read!.versions[0]!.lines).toHaveLength(1);
      expect(await queryProposalHistory(tx, proposal.id)).toHaveLength(1);
      expect(
        await tx
          .select()
          .from(schema.priceVersions)
          .where(eq(schema.priceVersions.priceItemId, item!.id)),
      ).toHaveLength(1);
    });
  });

  it("reads a proposal with its tasks, versions, lines and history", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      const { proposal, versionId } = await createFull(tx, world);
      await approve(tx, versionId, world.office);
      await createVersion(tx, proposal.id, 2);
      await tx.insert(schema.invoiceProposalEvents).values([
        { proposalId: proposal.id, version: 1, action: "created", occurredAt: sixYearsAgo },
        { proposalId: proposal.id, version: 1, action: "approved", actorId: world.office },
      ]);
      const read = await queryProposal(tx, proposal.number!);
      expect(read).toMatchObject({
        customerName: "Voorstel-testklant",
        taskNumbers: [world.taskNumber],
      });
      expect(read!.versions.map((v) => [v.version, v.lines.length])).toEqual([
        [2, 0],
        [1, 1],
      ]);
      expect(
        (await queryProposalHistory(tx, proposal.id)).map((e) => [e.action, e.actorName]),
      ).toEqual([
        ["approved", "Sofie"],
        ["created", null],
      ]);
      expect(await queryProposal(tx, 1)).toBeNull();
    });
  });
});
