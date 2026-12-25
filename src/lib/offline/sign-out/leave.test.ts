import { afterEach, describe, expect, it, vi } from "vitest";

import { hidePage, isCurrentDocument, isServerReachable, leaveSignedOutDocument } from "./leave";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe("BT-O06: leaving a signed-out document", () => {
  it("loads the next document with location.replace, never through the router", () => {
    const location = { replace: vi.fn(), assign: vi.fn() };
    vi.stubGlobal("location", location);
    leaveSignedOutDocument("/auth/finish-sign-out");
    // A later call, for example after the navigation aborted the look for the server.
    leaveSignedOutDocument("/offline?signed-out");
    expect(location.replace).toHaveBeenCalledExactlyOnceWith("/auth/finish-sign-out");
    expect(location.assign).not.toHaveBeenCalled();
  });

  it("hides everything on the page at once", () => {
    document.body.innerHTML = "<header>Kevin</header><main>Klant 1042</main>";
    hidePage();
    expect(document.querySelector("header")).not.toBeVisible();
    expect(document.querySelector("main")).not.toBeVisible();
    expect(document.querySelector('[role="status"]')).toHaveTextContent("Even geduld");
  });

  it("knows the current document by path and query, not by the part after #", () => {
    vi.stubGlobal("location", { pathname: "/offline", search: "?signed-out", hash: "#/x" });
    expect(isCurrentDocument("/offline?signed-out")).toBe(true);
    expect(isCurrentDocument("/offline")).toBe(false);
  });

  it("asks the network, with a method the service worker leaves alone", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null));
    vi.stubGlobal("fetch", fetch);
    await expect(isServerReachable()).resolves.toBe(true);
    expect(fetch).toHaveBeenCalledWith(
      "/manifest.webmanifest",
      expect.objectContaining({ method: "HEAD", cache: "no-store" }),
    );
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(isServerReachable()).resolves.toBe(false);
  });

  it("does not ask when the phone says it has no connection", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    await expect(isServerReachable()).resolves.toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });
});
