import { afterEach, describe, expect, it, vi } from "vitest";

import { isIOS, isOfflineAllowed, isStandalone } from "./platform";

function device({ ios, standalone }: { ios: boolean; standalone: boolean }) {
  vi.stubGlobal("navigator", ios ? { standalone } : {});
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: standalone && query === "(display-mode: standalone)",
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("platform", () => {
  it.each([
    { ios: false, standalone: false, allowed: true },
    { ios: false, standalone: true, allowed: true },
    { ios: true, standalone: true, allowed: true },
    // Safari on an iPhone: nothing is kept, the home screen app has its own storage.
    { ios: true, standalone: false, allowed: false },
  ])("iOS $ios, from the home screen $standalone: offline allowed $allowed", (given) => {
    device(given);
    expect(isIOS()).toBe(given.ios);
    expect(isStandalone()).toBe(given.standalone);
    expect(isOfflineAllowed()).toBe(given.allowed);
  });
});
