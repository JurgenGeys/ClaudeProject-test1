"use client";

import { useEffect } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

/**
 * The green confirmation after an action ("Taak #1043 bewaard.", "Taak afgemeld. Bedankt!").
 * The action redirects with a parameter in the address (`?saved=1`, `?invoiced=marked`,
 * `?completed=1`); the page reads it on the server and only renders this component when it is
 * valid. Once the message is shown the parameter is removed from the address, so that a reload
 * or a bookmark does not show the message again. The message itself stays on the page. The
 * effect also runs again when the message changes, for a component that stays mounted between
 * two actions. A form that stays on its page after a save (B9) has no parameter to remove and
 * leaves `param` out. One component for the backoffice and the technician, so the style cannot drift.
 */
export function FlashNotice({
  children,
  param,
  className,
}: {
  children: string;
  /** The address parameter that asked for this message; it is removed once shown. */
  param?: string;
  className?: string;
}) {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (param && url.searchParams.has(param)) {
      url.searchParams.delete(param);
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
    }
  }, [param, children]);

  return (
    <Alert
      role="status"
      className={cn(
        "mb-4 border-green-200 bg-green-50 text-green-900 *:data-[slot=alert-description]:text-green-900",
        className,
      )}
    >
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}
