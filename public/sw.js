// @ts-check
/**
 * Service worker (design offline 8.3, ADR-0013). Hand written on purpose: it must be clear what
 * it keeps. It keeps the static offline shell, the files under /_next/static and the icons and
 * manifest. It never keeps pages made for somebody who signed in, RSC data or answers of /api and /auth.
 */

const worker = /** @type {ServiceWorkerGlobalScope} */ (/** @type {unknown} */ (self));

const SHELL_PATH = "/offline";
const STATIC_PREFIX = "/_next/static/";
const APP_FILES = [
  "/manifest.webmanifest",
  "/apple-icon/180",
  "/apple-icon/192",
  "/apple-icon/512",
];
const CACHE_PREFIX = "offline-shell-";
/** How long a page may take before the kept copy is shown (decision N-3, #268). */
const NAVIGATION_TIMEOUT_MS = 5000;

/**
 * Downloads a file that may be kept: a successful answer of that address itself. An error page or
 * a redirect to the login page never ends up in the cache.
 * @param {string} path
 */
async function download(path) {
  const response = await fetch(path, { cache: "no-cache" });
  if (!isCacheable(response)) throw new Error(`Not cacheable: ${path}`);
  return response;
}

/** @param {Response} response */
function isCacheable(response) {
  return response.ok && !response.redirected;
}

/** @param {string} html */
function staticFilesIn(html) {
  return [...new Set(html.match(/\/_next\/static\/[^"'\\\s<>)]+/g) ?? [])];
}

/** The complete shell cache: the shell itself is put in last. */
async function findShellCache() {
  for (const name of await caches.keys()) {
    if (!name.startsWith(CACHE_PREFIX)) continue;
    const cache = await caches.open(name);
    if (await cache.match(SHELL_PATH, { ignoreVary: true })) return cache;
  }
  return undefined;
}

/**
 * The app has no other use for Cache Storage, so everything else goes, also a cache that is not
 * ours.
 * @param {string} keep
 */
async function deleteOtherCaches(keep) {
  for (const name of await caches.keys()) {
    if (name !== keep) await caches.delete(name);
  }
}

/**
 * Builds a new cache with the shell and its files and only then removes the old one, so the shell
 * always belongs to one release and is never half there.
 */
async function buildShell() {
  // Unique: a failed build deletes its cache, which must never be the one in use.
  const name = `${CACHE_PREFIX}${crypto.randomUUID()}`;
  const cache = await caches.open(name);
  try {
    const shell = await download(SHELL_PATH);
    const files = [...staticFilesIn(await shell.clone().text()), ...APP_FILES];
    await Promise.all(files.map(async (path) => cache.put(path, await download(path))));
    await cache.put(SHELL_PATH, shell);
  } catch (error) {
    await caches.delete(name);
    throw error;
  }
  await deleteOtherCaches(name);
}

/** One build at a time, also across an old and a new version of this worker. */
function refreshShell() {
  return navigator.locks.request("offline-shell", buildShell);
}

/**
 * Only our own shell cache is read, never `caches.match`: that would also answer out of a cache
 * that a script on a page made, for as long as that cache exists.
 * @param {Request} request @param {CacheQueryOptions} [options]
 */
async function findKept(request, options) {
  const cache = await findShellCache();
  return cache?.match(request, { ignoreVary: true, ...options });
}

/** @param {Request} request @param {CacheQueryOptions} [options] */
async function cachedOrNetwork(request, options) {
  return (await findKept(request, options)) ?? fetch(request);
}

/** Files under /_next/static carry a hash in their name: a kept copy is always right. */
async function staticFile(/** @type {Request} */ request) {
  const kept = await findKept(request);
  if (kept) return kept;
  const response = await fetch(request);
  if (isCacheable(response)) {
    const cache = await findShellCache();
    await cache?.put(request, response.clone());
  }
  return response;
}

/**
 * Only the screens of the technician fall back to the shell (decision #292): working offline is
 * for the technician, the office is assumed to have a connection.
 * @param {string} pathname
 */
function isTechnicianScreen(pathname) {
  return pathname === "/my-tasks" || pathname.startsWith("/my-tasks/");
}

/** The address in the shell for what was asked: `/my-tasks/1042` is `/offline#/taak/1042`. */
function shellAddress(/** @type {URL} */ url) {
  // The form to complete a task does not work without a connection: the task itself is shown.
  const task = /^\/my-tasks\/(\d+)(?:\/complete)?$/.exec(url.pathname);
  if (task) return `${SHELL_PATH}#/taak/${task[1]}`;
  const isDoneTab = url.pathname === "/my-tasks" && url.searchParams.get("tab") === "done";
  return `${SHELL_PATH}#/${isDoneTab ? "afgewerkt" : ""}`;
}

/**
 * Network first. Without an answer in time, or without a connection, the browser is sent to the
 * shell. The request is passed on untouched: with options of our own the server would no longer
 * see it as a navigation (`Sec-Fetch-Mode`).
 */
async function navigation(/** @type {Request} */ request, /** @type {URL} */ url) {
  if (!(await findShellCache())) return fetch(request);
  /** @type {Promise<null>} */
  const tooSlow = new Promise((resolve) => setTimeout(resolve, NAVIGATION_TIMEOUT_MS, null));
  const response = await Promise.race([fetch(request).catch(() => null), tooSlow]);
  return response ?? Response.redirect(shellAddress(url));
}

worker.addEventListener("install", (event) => {
  event.waitUntil(refreshShell().then(() => worker.skipWaiting()));
});

worker.addEventListener("activate", (event) => {
  event.waitUntil(worker.clients.claim());
});

worker.addEventListener("message", (event) => {
  if (event.data?.type !== "refresh-shell") return;
  // Without a connection the refresh fails; the shell that is there stays.
  event.waitUntil(refreshShell().catch(() => undefined));
});

worker.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== worker.location.origin) return;

  if (request.mode === "navigate") {
    // The shell itself is answered out of the cache at once, whatever follows the `?` in its address.
    // Every other navigation is left to the browser: no time limit and no shell.
    if (url.pathname === SHELL_PATH) {
      event.respondWith(cachedOrNetwork(request, { ignoreSearch: true }));
    } else if (isTechnicianScreen(url.pathname)) {
      event.respondWith(navigation(request, url));
    }
  } else if (url.pathname.startsWith(STATIC_PREFIX)) {
    event.respondWith(staticFile(request));
  } else if (APP_FILES.includes(url.pathname)) {
    event.respondWith(cachedOrNetwork(request, { ignoreSearch: true }));
  }
});
