import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import type { Database } from "@/db/client";

import { queryProposal } from "./proposals";

/** A database whose queries answer with the given rows, one list per query, in order. */
function fakeDb(...results: unknown[][]) {
  const select = () => {
    const rows = results.shift() ?? [];
    const query = Object.assign(Promise.resolve(rows), {
      from: () => query,
      innerJoin: () => query,
      where: () => query,
      orderBy: () => query,
    });
    return query;
  };
  return { select } as unknown as Pick<Database, "select">;
}

describe("queryProposal", () => {
  it("gives every version its own lines", async () => {
    const db = fakeDb(
      [{ proposal: { id: "p", number: 1001 }, customerName: "Fam. Testmans" }],
      [{ number: 1062 }],
      [{ id: "v2" }, { id: "v1" }],
      [
        { id: "a", versionId: "v1" },
        { id: "b", versionId: "v1" },
      ],
    );
    const proposal = await queryProposal(db, 1001);
    expect(proposal).toMatchObject({ customerName: "Fam. Testmans", taskNumbers: [1062] });
    expect(proposal!.versions.map(({ id, lines }) => [id, lines.map((line) => line.id)])).toEqual([
      ["v2", []],
      ["v1", ["a", "b"]],
    ]);
  });

  it("answers nothing for an unknown number", async () => {
    expect(await queryProposal(fakeDb([]), 9999)).toBeNull();
  });
});
