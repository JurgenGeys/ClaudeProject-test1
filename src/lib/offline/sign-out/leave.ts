/**
 * Leaving a document that may show data of somebody who signed out (design offline 8.5,
 * "Wegnavigeren"). Always with a full page load: the router of Next.js keeps earlier pages in the
 * memory of the document, and "back" would show them without asking the server. Client only.
 */

/** Hides everything at once. Also what a browser keeps for "back" is then empty. */
export function hidePage(): void {
  for (const element of document.body.children) {
    element.setAttribute("hidden", "");
  }
  const message = document.createElement("p");
  message.setAttribute("role", "status");
  message.className = "px-4 py-10 text-center";
  message.textContent = "Even geduld…";
  document.body.append(message);
}

/** The address without the part after `#`, which does not make another document. */
export function isCurrentDocument(path: string): boolean {
  return `${window.location.pathname}${window.location.search}` === path;
}

let isLeaving = false;

/**
 * `replace`: the page that is left does not stay in the history. Only the first call of a document
 * counts: a navigation that is under way aborts requests, such as the look whether the server can
 * be reached, and that must not turn it into a navigation to somewhere else.
 */
export function leaveSignedOutDocument(path: string): void {
  if (isLeaving) {
    return;
  }
  isLeaving = true;
  window.location.replace(path);
}

let showedTechnicianPage = false;

/** A technician page was shown in this document, so its memory may hold customer data. */
export function markTechnicianDocument(): void {
  showedTechnicianPage = true;
}

export function isTechnicianDocument(): boolean {
  return showedTechnicianPage;
}

/** Shorter than the time the service worker waits: this is a tiny static file. */
const REACHABLE_TIMEOUT_MS = 3000;

/**
 * Whether a navigation to the server would work. `navigator.onLine` alone says "online" in a
 * cellar with one bar. The service worker leaves `HEAD` requests alone, so this goes to the network.
 */
export async function isServerReachable(): Promise<boolean> {
  if (!navigator.onLine) {
    return false;
  }
  try {
    await fetch("/manifest.webmanifest", {
      method: "HEAD",
      cache: "no-store",
      signal: AbortSignal.timeout(REACHABLE_TIMEOUT_MS),
    });
    return true;
  } catch {
    return false;
  }
}
