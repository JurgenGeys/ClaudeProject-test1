"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { ConnectionBar } from "@/components/offline/connection-bar";
import { useSavedCopy } from "@/components/offline/use-saved-copy";
import { markTechnicianDocument } from "@/lib/offline/sign-out/leave";
import { requestSync } from "@/lib/offline/sync/request-sync";

/**
 * Keeps the copy on the phone of the signed-in technician up to date (design offline 8.6), on a
 * device that may keep data, and shows the connection bar above the page. The pages themselves
 * show what the server says.
 */
export function OfflineProvider({ accountId }: { accountId: string }) {
  const pathname = usePathname();
  const { copy, checkedAt, connection } = useSavedCopy({ accountId, initialConnection: "ok" });
  const snapshot = copy.status === "ready" ? copy.snapshot : null;

  useEffect(markTechnicianDocument, []);

  // Opening a page of the technician. After the hook above, which listens for the request.
  useEffect(() => {
    requestSync();
  }, [pathname, accountId]);

  return (
    <ConnectionBar
      connection={connection}
      syncedAt={snapshot?.syncedAt}
      now={checkedAt}
      companyPhone={snapshot?.companyPhone}
    />
  );
}
