import { afterEach, describe, expect, it, vi } from "vitest";

import { deviceKind, homeScreenHint, isIOS, isOfflineAllowed, isStandalone } from "./platform";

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

describe("the device to point to the home screen", () => {
  const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 7)";

  it.each([
    { name: "Safari on an iPhone", ios: false, userAgent: "", kind: "iphone", hint: "iphone" },
    { name: "the app on an iPhone", ios: true, userAgent: "", kind: "iphone", hint: null },
    { name: "an Android browser", userAgent: ANDROID, kind: "android", hint: "android" },
    { name: "the app on Android", userAgent: ANDROID, app: true, kind: "android", hint: null },
    { name: "a laptop", userAgent: "Mozilla/5.0 (X11)", kind: "other", hint: null },
  ])("US-48 AC-3: $name", ({ ios, userAgent, app, kind, hint }) => {
    // `ios` is the value of `navigator.standalone`, which only iOS has.
    vi.stubGlobal("navigator", ios === undefined ? { userAgent } : { userAgent, standalone: ios });
    vi.stubGlobal("matchMedia", () => ({ matches: app === true || ios === true }));
    expect(deviceKind()).toBe(kind);
    expect(homeScreenHint()).toBe(hint);
  });
});
