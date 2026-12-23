import Link from "next/link";

import { calendarHref } from "@/lib/validation/calendar";
import { cn } from "@/lib/utils";

/**
 * The switch "Lijst | Kalender" next to the title of B1 and B8 (US-06 AC-5): two links, since
 * each view has its own address. The calendar opens on today, with the technician of the list
 * (assumption AO-K14).
 */
export function TaskViewSwitch({
  current,
  technician = null,
}: {
  current: "list" | "calendar";
  technician?: string | null;
}) {
  const views = [
    { key: "list", label: "Lijst", href: "/tasks" },
    { key: "calendar", label: "Kalender", href: calendarHref({ technician }) },
  ] as const;
  return (
    <nav aria-label="Weergave" className="flex rounded-md bg-muted p-1 text-sm font-medium">
      {views.map((view) => (
        <Link
          key={view.key}
          href={view.href}
          aria-current={view.key === current ? "page" : undefined}
          className={cn(
            "inline-flex min-h-11 items-center rounded px-3 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 md:min-h-9",
            view.key === current
              ? "bg-background shadow-sm"
              : "text-foreground/80 hover:bg-background/60 hover:text-foreground",
          )}
        >
          {view.label}
        </Link>
      ))}
    </nav>
  );
}
