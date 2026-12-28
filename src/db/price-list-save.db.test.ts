import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it, vi } from "vitest";

import * as schema from "@/db/schema";

vi.mock("server-only", () => ({}));

import { queryPriceList } from "@/lib/invoicing/price-list";
import {
  insertMaterial,
  insertPriceVersion,
  setMaterialActive,
  updateMaterialFields,
} from "@/lib/invoicing/price-list-save";

// Writing and reading the price list against the real database (BT-F03). Every test is rolled back.
const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL is not set. Start the local Supabase (`supabase start`) and set DATABASE_URL.",
  );
}

class Rollback extends Error {}

const client = postgres(url, { max: 1, prepare: false });
const db = drizzle(client, { schema });
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

afterAll(() => client.end());

async function rolledBack(test: (tx: Tx, actorId: string) => Promise<void>): Promise<void> {
  await expect(
    db.transaction(async (tx) => {
      const [user] = await tx.execute<{ id: string }>(
        `insert into auth.users (id, email)
         values (gen_random_uuid(), gen_random_uuid() || '@price-save-test.example') returning id`,
      );
      await tx.insert(schema.profiles).values({
        id: user.id,
        fullName: "Sofie Peeters",
        email: `${user.id}@price-save-test.example`,
        role: "backoffice",
      });
      await test(tx, user.id);
      throw new Rollback();
    }),
  ).rejects.toBeInstanceOf(Rollback);
}

const NEW = {
  description: "Filter (databasetest)",
  unit: "piece",
  price: 1250,
  validFrom: "2027-01-01",
  articleCode: null,
} as const;

const NO_FORM = { version: null, zeroConfirmed: false };

async function find(tx: Tx, id: string, today = "2027-06-01") {
  const list = await queryPriceList(tx, today);
  return list.materials.find((item) => item.id === id)!;
}

describe("the price list in the database", () => {
  it("US-74 AC-2: a new price adds a version; old and new stay with date, person and moment", async () => {
    await rolledBack(async (tx, actorId) => {
      const id = await insertMaterial(tx, actorId, NEW);
      const data = { price: 1310, validFrom: "2027-03-01", articleCode: null };
      expect(await insertPriceVersion(tx, actorId, id, data, NO_FORM)).toMatchObject({
        kind: "saved",
        isRate: false,
      });
      const item = await find(tx, id);
      expect(item.current?.unitPriceCents).toBe(1310);
      expect(item.history).toMatchObject([
        { unitPriceCents: 1310, validFrom: "2027-03-01", createdByName: "Sofie Peeters" },
        { unitPriceCents: 1250, validFrom: "2027-01-01", createdByName: "Sofie Peeters" },
      ]);
    });
  });

  it("US-62 AC-9: saves a rate of € 0,00 only when confirmed, and checks its version", async () => {
    await rolledBack(async (tx, actorId) => {
      const { rate } = await queryPriceList(tx, "2027-06-01");
      const data = { price: 0, validFrom: "2027-01-01", articleCode: "ARB-01" };
      const count = async () => (await queryPriceList(tx, "2027-06-01")).rate!.history.length;
      const before = await count();
      const form = { version: rate!.version, zeroConfirmed: false };
      expect(await insertPriceVersion(tx, actorId, rate!.id, data, form)).toEqual({
        kind: "confirm-zero",
      });
      expect(await count()).toBe(before);
      expect(
        await insertPriceVersion(tx, actorId, rate!.id, data, { ...form, zeroConfirmed: true }),
      ).toMatchObject({ kind: "saved", isRate: true });
      expect(await count()).toBe(before + 1);
      // The article code changed, so the version of the page is stale now.
      expect(
        await insertPriceVersion(tx, actorId, rate!.id, data, { ...form, zeroConfirmed: true }),
      ).toEqual({ kind: "changed" });
    });
  });

  it("changes a material once per version, and never the hourly rate", async () => {
    await rolledBack(async (tx, actorId) => {
      const id = await insertMaterial(tx, actorId, NEW);
      const { version } = await find(tx, id);
      const data = { description: "Nieuw", articleCode: "F-1" };
      expect(await updateMaterialFields(tx, id, version, data)).toEqual({
        kind: "updated",
        changedFields: ["description", "article_code"],
      });
      expect(await updateMaterialFields(tx, id, version, data)).toEqual({ kind: "changed" });

      const [rate] = await tx
        .select({ id: schema.priceItems.id })
        .from(schema.priceItems)
        .where(eq(schema.priceItems.kind, "labour"));
      expect(await updateMaterialFields(tx, rate.id, version, data)).toEqual({ kind: "not-found" });
      expect(await setMaterialActive(tx, rate.id, false)).toBe(false);
    });
  });

  it("switches a material off and on; no new price while it is off", async () => {
    await rolledBack(async (tx, actorId) => {
      const id = await insertMaterial(tx, actorId, NEW);
      expect(await setMaterialActive(tx, id, false)).toBe(true);
      expect(await setMaterialActive(tx, id, false)).toBe(false);
      expect((await find(tx, id)).isActive).toBe(false);
      const data = { price: 1, validFrom: "2027-01-01", articleCode: null };
      expect(await insertPriceVersion(tx, actorId, id, data, NO_FORM)).toEqual({ kind: "changed" });
      expect(await setMaterialActive(tx, id, true)).toBe(true);
      expect((await find(tx, id)).history).toHaveLength(1);
    });
  });
});
