import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { checkRoleAccess } from "@/lib/auth/role-access";
import { periodTitle } from "@/lib/planning/block-text";
import { getCalendar } from "@/lib/planning/calendar";
import type { Calendar } from "@/lib/planning/calendar-view";
import { CALENDAR_MESSAGES, NO_TECHNICIANS_MESSAGES } from "@/lib/planning/labels";

import { TaskViewSwitch } from "../view-switch";
import { CalendarBoard } from "./calendar-board";
import { CalendarGrid } from "./calendar-grid";
import { CalendarToolbar } from "./calendar-toolbar";
import { DayList } from "./day-list";
import { UnplannedList } from "./unplanned-list";

export const metadata: Metadata = { title: "Kalender" };

function NoTechnicians() {
  return (
    <div className="mt-6 rounded-lg border border-dashed border-border bg-card px-6 py-10 text-center">
      <p className="font-medium">
        {NO_TECHNICIANS_MESSAGES.none} {CALENDAR_MESSAGES.addTechnicianFirst}
      </p>
      <Link href="/technicians" className="mt-2 inline-block underline underline-offset-4">
        {NO_TECHNICIANS_MESSAGES.toTechnicians}
      </Link>
    </div>
  );
}

function NoTasks({ calendar }: { calendar: Calendar }) {
  const days = calendar.columns.map((column) => column.day);
  const title = periodTitle(calendar.view, days);
  return (
    <p className="mt-4 rounded-md border border-dashed border-border bg-card px-4 py-3 text-sm">
      {CALENDAR_MESSAGES.noTasksInPeriod(`${calendar.view === "day" ? "op" : "in"} ${title}`)}{" "}
      <Link href="/tasks/new" className="font-medium underline underline-offset-4">
        {CALENDAR_MESSAGES.newTaskFromEmpty}
      </Link>
      .
    </p>
  );
}

/**
 * B8: the tasks per technician on a calendar, per day or per week (all in the URL). A grid on a
 * wide screen, a list of the day of one technician on a phone.
 */
export default async function CalendarPage({ searchParams }: PageProps<"/tasks/calendar">) {
  // Every page checks the role itself (ADR-0002, rule 3); the layout only handles the display.
  const access = await checkRoleAccess("backoffice");
  if (access.kind !== "allowed") {
    return null; // The layout shows the "not for you" or "unavailable" message.
  }
  const calendar = await getCalendar(await searchParams);
  const hasTasks = calendar.columns.some((column) => column.plan.tasks.length > 0);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">Taken</h1>
          <TaskViewSwitch current="calendar" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="h-11 px-4 md:h-10">
            <Link href="/tasks/calendar/settings">Depot en startuur</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 px-4 md:h-10">
            <Link href="/tasks/new">
              <Plus aria-hidden="true" />
              Nieuwe taak
            </Link>
          </Button>
        </div>
      </div>

      {calendar.columns.length === 0 ? null : <CalendarToolbar calendar={calendar} />}
      <CalendarBoard>
        <div className="lg:flex lg:items-start lg:gap-4">
          <div className="min-w-0 flex-1">
            {calendar.columns.length === 0 ? (
              <NoTechnicians />
            ) : (
              <>
                {hasTasks ? null : <NoTasks calendar={calendar} />}
                <CalendarGrid calendar={calendar} />
                <DayList calendar={calendar} />
              </>
            )}
          </div>
          <UnplannedList unplanned={calendar.unplanned} today={calendar.today} />
        </div>
      </CalendarBoard>
    </>
  );
}
