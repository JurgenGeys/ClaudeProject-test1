import { describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ hide: vi.fn(), isHidden: vi.fn() }));
vi.mock("./sign-out/local-data", () => ({
  withStore: (work: (store: unknown) => unknown) =>
    work({ hideHomeScreenTip: h.hide, isHomeScreenTipHidden: h.isHidden }),
}));

import { hideHomeScreenTip, isHomeScreenTipHidden } from "./home-screen-tip";

const NOW = new Date("2026-12-23T08:00:00.000Z");

describe("the tip about the home screen", () => {
  it("is put away for 30 days", async () => {
    await hideHomeScreenTip(NOW);
    expect(h.hide).toHaveBeenCalledExactlyOnceWith(new Date("2027-01-22T08:00:00.000Z"));
  });

  it("asks the store whether it is still away", async () => {
    h.isHidden.mockResolvedValue(true);
    expect(await isHomeScreenTipHidden(NOW)).toBe(true);
    expect(h.isHidden).toHaveBeenCalledExactlyOnceWith(NOW);
  });
});
