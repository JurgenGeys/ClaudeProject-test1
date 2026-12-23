import { describe, expect, it } from "vitest";

import { parseShellRoute, taskHash } from "./routes";

describe("addresses within the offline shell", () => {
  it.each([
    ["", { screen: "list" }],
    ["#/", { screen: "list" }],
    ["#/afgewerkt", { screen: "done" }],
    [taskHash(1042), { screen: "task", number: 1042 }],
    ["#/taak/abc", { screen: "unknown" }],
    ["#/taak/1042/complete", { screen: "unknown" }],
    ["#/doorsturen", { screen: "unknown" }],
  ])("reads %s", (hash, route) => {
    expect(parseShellRoute(hash)).toEqual(route);
  });
});
