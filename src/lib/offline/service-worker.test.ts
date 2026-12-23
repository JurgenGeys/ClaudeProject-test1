// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createContext, runInContext } from "node:vm";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Runs the real `public/sw.js` with a cache and network in memory. It guards what the worker may
 * keep (ADR-0013); `e2e/offline-shell.spec.ts` shows the same in a browser.
 */

const ORIGIN = "http://app.test";
const source = readFileSync(join(process.cwd(), "public/sw.js"), "utf8");

const pathOf = (key: string | { url: string }) => {
  const url = new URL(typeof key === "string" ? key : key.url, ORIGIN);
  return url.pathname + url.search;
};

class MemoryCache {
  entries = new Map<string, Response>();
  async put(key: string | { url: string }, response: Response) {
    this.entries.set(pathOf(key), response);
  }
  async match(key: string | { url: string }, options: { ignoreSearch?: boolean } = {}) {
    const path = pathOf(key);
    return this.entries.get(options.ignoreSearch ? path.split("?")[0] : path)?.clone();
  }
}

let stores: Map<string, MemoryCache>;
let network: (path: string) => Promise<Response>;
let fetchCalls: unknown[][];
let listeners: Record<string, (event: unknown) => void>;

const caches = {
  open: async (name: string) => {
    if (!stores.has(name)) stores.set(name, new MemoryCache());
    return stores.get(name)!;
  },
  keys: async () => [...stores.keys()],
  delete: async (name: string) => stores.delete(name),
  match: async (key: { url: string }, options?: { ignoreSearch?: boolean }) => {
    for (const cache of stores.values()) {
      const found = await cache.match(key, options);
      if (found) return found;
    }
    return undefined;
  },
};

const page = (body: string, init?: ResponseInit) => new Response(body, init);
const SHELL = '<script src="/_next/static/chunks/a.js"></script>';
const online = async (path: string) => page(path === "/offline" ? SHELL : path);

/** Sends an event to the worker and waits for what it keeps the worker alive for. */
async function dispatch(type: string, data: Record<string, unknown> = {}) {
  const waits: Promise<unknown>[] = [];
  listeners[type]({ ...data, waitUntil: (promise: Promise<unknown>) => waits.push(promise) });
  await Promise.all(waits);
}

/** The answer of the worker, or `undefined` when it leaves the request to the browser. */
function handle(path: string, { mode = "navigate", method = "GET" } = {}) {
  let answer: Promise<Response> | undefined;
  listeners.fetch({
    request: { url: new URL(path, ORIGIN).href, mode, method },
    respondWith: (response: Promise<Response>) => {
      answer = response;
    },
  });
  return answer;
}

const kept = () => [...stores.values()].flatMap((cache) => [...cache.entries.keys()]).sort();

beforeEach(() => {
  stores = new Map();
  listeners = {};
  fetchCalls = [];
  network = online;
  const sandbox = {
    self: {
      addEventListener: (type: string, listener: (event: unknown) => void) => {
        listeners[type] = listener;
      },
      skipWaiting: async () => undefined,
      clients: { claim: async () => undefined },
      location: new URL(`${ORIGIN}/sw.js`),
    },
    caches,
    fetch: (...args: unknown[]) => {
      fetchCalls.push(args);
      return network(pathOf(args[0] as string));
    },
    navigator: { locks: { request: (_name: string, work: () => unknown) => work() } },
    Response: {
      redirect: (url: string) => new Response(null, { status: 302, headers: { location: url } }),
    },
    URL,
    crypto,
    // Looked up at call time, so that the fake timers of a test apply.
    setTimeout: (...args: Parameters<typeof setTimeout>) => setTimeout(...args),
  };
  runInContext(source, createContext(sandbox));
});

afterEach(() => {
  vi.useRealTimers();
});

/**
 * `sw.js` is served as written, with its comments. The DAST scan in CI (OWASP ZAP, rule 10027
 * "Suspicious Comments") fails on these words, and Jurgen decided on 23/12/2026 that there is no
 * exception for it in `.zap/rules.tsv`. This test says so before CI does.
 */
it("uses none of the words that ZAP rule 10027 finds suspicious", () => {
  const suspicious =
    /\b(todo|fixme|bugs?|xxx|query|db|admin|administrator|user|username|select|where|from|later|debug)\b/i;
  const found = source.split("\n").filter((line) => suspicious.test(line));
  expect(found).toEqual([]);
});

describe("what the service worker keeps", () => {
  it("installs the shell, its files, the manifest and the icons, and nothing else", async () => {
    await dispatch("install");
    expect(kept()).toEqual([
      "/_next/static/chunks/a.js",
      "/apple-icon/180",
      "/apple-icon/192",
      "/apple-icon/512",
      "/manifest.webmanifest",
      "/offline",
    ]);
  });

  it.each([
    ["an error page", () => page("boom", { status: 500 })],
    [
      "a redirect to the login page",
      () => Object.defineProperty(page("login"), "redirected", { value: true }),
    ],
  ])("keeps nothing of %s", async (_name, answer) => {
    network = async (path) => (path === "/offline" ? answer() : online(path));
    await expect(dispatch("install")).rejects.toThrow("Not cacheable: /offline");
    expect(stores.size).toBe(0);
  });

  it("keeps the old shell until the new one is complete", async () => {
    // A frozen clock: two builds in the same millisecond must not share a cache.
    vi.useFakeTimers({ toFake: ["Date"] });
    await dispatch("install");
    const before = [...stores.keys()];
    network = async () => Promise.reject(new TypeError("offline"));
    await dispatch("message", { data: { type: "refresh-shell" } });
    expect([...stores.keys()]).toEqual(before);

    network = online;
    await dispatch("message", { data: { type: "refresh-shell" } });
    expect(stores.size).toBe(1);
    expect([...stores.keys()]).not.toEqual(before);
  });

  it.each([
    ["a page of a signed-in user", "/my-tasks", "navigate"],
    ["RSC data", "/my-tasks?_rsc=abc", "cors"],
    ["an API answer", "/api/offline/v1/snapshot", "cors"],
  ])("never keeps %s", async (_name, path, mode) => {
    await dispatch("install");
    const before = kept();
    await handle(path, { mode });
    expect(kept()).toEqual(before);
  });

  it("keeps a static file when it is used, but no failed one", async () => {
    await dispatch("install");
    await handle("/_next/static/chunks/b.js", { mode: "no-cors" });
    network = async () => page("gone", { status: 404 });
    await handle("/_next/static/chunks/c.js", { mode: "no-cors" });
    expect(kept()).toContain("/_next/static/chunks/b.js");
    expect(kept()).not.toContain("/_next/static/chunks/c.js");
  });
});

describe("a cache that the worker did not make", () => {
  const forge = async (path: string) => (await caches.open("forged")).put(path, page("forged"));

  it("is never answered from, not for the shell and not for a static file", async () => {
    await forge("/offline");
    expect(await (await handle("/offline"))?.text()).toBe(SHELL);

    stores.clear();
    await dispatch("install");
    await forge("/_next/static/chunks/b.js");
    const answer = await handle("/_next/static/chunks/b.js", { mode: "no-cors" });
    expect(await answer?.text()).toBe("/_next/static/chunks/b.js");
  });

  it("is removed when the shell is built", async () => {
    await forge("/offline");
    await dispatch("install");
    expect(stores.has("forged")).toBe(false);
  });
});

describe("navigation", () => {
  const offline = () => Promise.reject(new TypeError("offline"));

  it.each([
    ["/my-tasks", "/offline#/"],
    ["/my-tasks/1042", "/offline#/taak/1042"],
    ["/my-tasks/1042/complete", "/offline#/taak/1042"],
    ["/my-tasks?tab=done", "/offline#/afgewerkt"],
  ])("without a connection %s goes to %s", async (path, target) => {
    await dispatch("install");
    network = offline;
    const response = await handle(path);
    expect(response?.headers.get("location")).toBe(target);
  });

  it("passes the request on untouched, so the server still sees a navigation", async () => {
    await dispatch("install");
    fetchCalls = [];
    const response = await handle("/my-tasks");
    expect(await response?.text()).toBe("/my-tasks");
    expect(fetchCalls).toHaveLength(1);
    expect(fetchCalls[0]).toHaveLength(1);
  });

  it("waits 5 seconds for the network before it shows the shell", async () => {
    await dispatch("install");
    network = () => new Promise(() => undefined);
    vi.useFakeTimers();
    let response: Response | undefined;
    void handle("/my-tasks")?.then((answer) => (response = answer));
    await vi.advanceTimersByTimeAsync(4999);
    expect(response).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(response?.headers.get("location")).toBe("/offline#/");
  });

  it("leaves a browser without a kept shell to the network", async () => {
    network = offline;
    await expect(handle("/my-tasks")).rejects.toThrow("offline");
  });

  it("answers the shell from the cache, whatever the query says", async () => {
    await dispatch("install");
    network = offline;
    const response = await handle("/offline?signed-out");
    expect(await response?.text()).toBe(SHELL);
    expect(kept()).not.toContain("/offline?signed-out");
  });

  it.each([
    "/tasks",
    "/tasks/12/edit",
    "/tasks/export/download",
    "/customers",
    "/technicians",
    "/login",
    "/",
    "/my-tasks-evil",
  ])(
    "leaves a slow navigation to %s to the browser: no time limit and no shell (#292)",
    async (path) => {
      await dispatch("install");
      network = () => new Promise(() => undefined);
      expect(handle(path)).toBeUndefined();
    },
  );

  it.each([
    ["/auth/finish-sign-out", {}],
    ["/api/offline/v1/snapshot", {}],
    ["/my-tasks", { method: "POST" }],
    ["http://elsewhere.test/page", {}],
  ])("does not touch %s", async (path, options) => {
    await dispatch("install");
    expect(handle(path, options)).toBeUndefined();
  });
});
