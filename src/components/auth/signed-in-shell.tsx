import type { ReactNode } from "react";

import { AppHeader } from "@/components/app-header";
import type { CurrentUser } from "@/lib/auth/session";
import { getCompanyName } from "@/lib/company";
import { cn } from "@/lib/utils";

/**
 * Header and content area of a signed-in page. Both follow the role of the signed-in user, not the
 * role the page is meant for: a technician on a backoffice URL sees the technician header.
 */
export function SignedInShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  return (
    <>
      <AppHeader role={user.role} userName={user.fullName} companyName={getCompanyName()} />
      <main
        className={cn(
          "mx-auto w-full flex-1 px-4 py-6",
          user.role === "technician" ? "max-w-md" : "max-w-6xl sm:px-6",
        )}
      >
        {children}
      </main>
    </>
  );
}
