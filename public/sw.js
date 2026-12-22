// @ts-check
/**
 * Service worker (design offline 8.3, ADR-0013). Hand written on purpose: it must be clear what
 * it keeps. It keeps the static offline shell, the files under /_next/static and the icons and
 * manifest. It never keeps pages of a signed-in user, RSC data or answers of /api and /auth.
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

/** @param {string} keep */
async function deleteOtherShells(keep) {
  for (const name of await caches.keys()) {
    if (name.startsWith(CACHE_PREFIX) && name !== keep) await caches.delete(name);
  }
}

/**
 * Builds a new cache with the shell and its files and only then removes the old one, so the shell
 * always belongs to one release and is never half there.
 */
async function buildShell() {
  const name = `${CACHE_PREFIX}${Date.now()}`;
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
  await deleteOtherShells(name);
}

/** One build at a time, also across an old and a new version of this worker. */
function refreshShell() {
  return navigator.locks.request("offline-shell", buildShell);
}

/** @param {Request} request @param {CacheQueryOptions} [options] */
async function cachedOrNetwork(request, options) {
  return (await caches.match(request, { ignoreVary: true, ...options })) ?? fetch(request);
}

/** Files under /_next/static carry a hash in their name: a kept copy is always right. */
async function staticFile(/** @type {Request} */ request) {
  const kept = await caches.match(request, { ignoreVary: true });
  if (kept) return kept;
  const response = await fetch(request);
  if (isCacheable(response)) {
    const cache = await findShellCache();
    await cache?.put(request, response.clone());
  }
  return response;
}

/** Where the shell shows what was asked for: `/my-tasks/1042` is `/offline#/taak/1042`. */
function shellAddress(/** @type {URL} */ url) {
  const task = /^\/my-tasks\/(\d+)$/.exec(url.pathname);
  return `${SHELL_PATH}#/${task ? `taak/${task[1]}` : ""}`;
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
    if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;
    // The shell itself comes from the cache at once, whatever the query says (`?signed-out`).
    event.respondWith(
      url.pathname === SHELL_PATH
        ? cachedOrNetwork(request, { ignoreSearch: true })
        : navigation(request, url),
    );
  } else if (url.pathname.startsWith(STATIC_PREFIX)) {
    event.respondWith(staticFile(request));
  } else if (APP_FILES.includes(url.pathname)) {
    event.respondWith(cachedOrNetwork(request, { ignoreSearch: true }));
  }
});
