import type { Metadata } from "next";

import { OfflineShell } from "./offline-shell";

export const metadata: Metadata = { title: "Mijn taken", robots: { index: false } };

/**
 * The page the service worker shows when a page of the technician cannot be loaded (design
 * offline 8.3). The page itself is static and holds no data: the service worker keeps a copy on
 * the phone, and the tasks come from the store on the phone.
 */
export default function OfflinePage() {
  return <OfflineShell />;
}
