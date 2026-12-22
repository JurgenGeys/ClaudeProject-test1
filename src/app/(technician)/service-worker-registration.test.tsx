import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/my-tasks";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

let offlineAllowed = true;
vi.mock("@/lib/offline/platform", () => ({ isOfflineAllowed: () => offlineAllowed }));

import { ServiceWorkerRegistration } from "./service-worker-registration";

const register = vi.fn();
const postMessage = vi.fn();

function browser({ controlled }: { controlled: boolean }) {
  vi.stubGlobal("navigator", {
    serviceWorker: {
      controller: controlled ? {} : null,
      register,
      ready: Promise.resolve({ active: { postMessage } }),
    },
  });
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  pathname = "/my-tasks";
  offlineAllowed = true;
  register.mockReset().mockResolvedValue(undefined);
  postMessage.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("ServiceWorkerRegistration", () => {
  it("registers the worker for the whole app", async () => {
    browser({ controlled: false });
    render(<ServiceWorkerRegistration />);
    await settle();
    expect(register).toHaveBeenCalledWith("/sw.js", { scope: "/", updateViaCache: "none" });
    // The installation builds the shell itself.
    expect(postMessage).not.toHaveBeenCalled();
  });

  it("asks an existing worker to fetch the shell again when T1 is opened", async () => {
    browser({ controlled: true });
    render(<ServiceWorkerRegistration />);
    await settle();
    expect(postMessage).toHaveBeenCalledWith({ type: "refresh-shell" });
  });

  it("does not ask that on other pages", async () => {
    pathname = "/my-tasks/12";
    browser({ controlled: true });
    render(<ServiceWorkerRegistration />);
    await settle();
    expect(register).toHaveBeenCalled();
    expect(postMessage).not.toHaveBeenCalled();
  });

  it("keeps nothing on a device that may not work offline", async () => {
    offlineAllowed = false;
    browser({ controlled: false });
    render(<ServiceWorkerRegistration />);
    await settle();
    expect(register).not.toHaveBeenCalled();
  });

  it("does nothing with next dev", async () => {
    vi.stubEnv("NODE_ENV", "development");
    browser({ controlled: false });
    render(<ServiceWorkerRegistration />);
    await settle();
    expect(register).not.toHaveBeenCalled();
  });

  it("does nothing in a browser without service workers", () => {
    vi.stubGlobal("navigator", {});
    expect(() => render(<ServiceWorkerRegistration />)).not.toThrow();
  });

  it("leaves the page working when registering fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    register.mockRejectedValue(new Error("blocked"));
    browser({ controlled: false });
    render(<ServiceWorkerRegistration />);
    await settle();
    expect(warn).toHaveBeenCalledWith("Service worker registration failed", expect.any(Error));
  });
});
