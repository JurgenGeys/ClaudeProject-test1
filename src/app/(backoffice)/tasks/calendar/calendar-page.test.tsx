import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const checkRoleAccess = vi.fn();
vi.mock("@/lib/auth/role-access", () => ({ checkRoleAccess: () => checkRoleAccess() }));
const getCalendar = vi.fn();
vi.mock("@/lib/planning/calendar", () => ({ getCalendar: () => getCalendar() }));

import {
  buildCalendar,
  type CalendarTask,
  type CalendarTechnician,
} from "@/lib/planning/calendar-view";
import { groupUnplanned, type UnplannedTask } from "@/lib/planning/unplanned";
import type { CalendarParams } from "@/lib/validation/calendar";

import CalendarPage from "./page";

const TODAY = "2026-11-23";
const KEVIN: CalendarTechnician = {
  id: "11111111-1111-4111-8111-111111111111",
  fullName: "Kevin Wouters",
  isActive: true,
  startTime: "07:30",
};
const TOM: CalendarTechnician = {
  id: "22222222-2222-4222-8222-222222222222",
  fullName: "Tom Hendrickx",
  isActive: false,
  startTime: null,
};
const SARAH: CalendarTechnician = {
  id: "33333333-3333-4333-8333-333333333333",
  fullName: "Sarah Aerts",
  isActive: true,
  startTime: null,
};
const task = (number: number, changes: Partial<CalendarTask> = {}): CalendarTask => ({
  version: "2026-11-23T09:00:00.000000Z",
  number,
  technicianId: KEVIN.id,
  day: TODAY,
  startTime: "10:00",
  estimatedMinutes: 90,
  status: "assigned",
  workType: "maintenance",
  customerName: "Bakkerij De Korst",
  city: "Turnhout",
  ...changes,
});

function show(
  params: Partial<CalendarParams> = {},
  tasks: CalendarTask[] = [],
  technicians = [KEVIN, SARAH, TOM],
  open: UnplannedTask[] = [],
  later = 0,
) {
  getCalendar.mockResolvedValue({
    ...buildCalendar(
      { view: "day", date: null, technician: null, ...params },
      TODAY,
      technicians,
      tasks,
    ),
    unplanned: groupUnplanned(TODAY, open, later),
  });
}

async function renderPage() {
  render(await CalendarPage({ params: Promise.resolve({}), searchParams: Promise.resolve({}) }));
}

/** The grid of a wide screen; the list for a phone is in the document as well. */
const grid = () => within(screen.getByRole("region", { name: "Kalender" }));
const column = (name: string) => within(grid().getByRole("region", { name }));

beforeEach(() => {
  vi.resetAllMocks();
  checkRoleAccess.mockResolvedValue({ kind: "allowed" });
});

describe("B8 Kalender", () => {
  it("reads nothing for somebody without access", async () => {
    checkRoleAccess.mockResolvedValue({ kind: "forbidden" });
    expect(
      await CalendarPage({ params: Promise.resolve({}), searchParams: Promise.resolve({}) }),
    ).toBeNull();
    expect(getCalendar).not.toHaveBeenCalled();
  });

  it("US-06 AC-5: switches between the list and the calendar", async () => {
    show();
    await renderPage();
    const views = within(screen.getByRole("navigation", { name: "Weergave" }));
    expect(views.getByRole("link", { name: "Lijst" })).toHaveAttribute("href", "/tasks");
    expect(views.getByRole("link", { name: "Kalender" })).toHaveAttribute("aria-current", "page");
  });

  it("US-15 AC-1: shows a block with number, customer, city, kind of work and status", async () => {
    show({}, [task(1043)]);
    await renderPage();
    const block = column("Kevin Wouters").getByRole("link", {
      name: /^Taak #1043 · 10:00 Toegewezen Bakkerij De Korst Turnhout · Onderhoud tot 11:30$/,
    });
    for (const text of ["#1043 · 10:00", "Bakkerij De Korst", "Turnhout · Onderhoud"]) {
      expect(block).toHaveTextContent(text);
    }
    expect(column("Kevin Wouters").getByText("eerste taak 10:00 · einde 11:30")).toBeVisible();
  });

  it("US-15 AC-4: writes every status out, and marks a task that cannot move", async () => {
    show({}, [
      task(1, { startTime: "07:00", estimatedMinutes: 60 }),
      task(2, { startTime: "08:00", status: "picked_up" }),
      task(3, { startTime: "11:00", status: "completed" }),
      task(4, { startTime: "14:00", status: "invoiced" }),
    ]);
    await renderPage();
    const links = column("Kevin Wouters").getAllByRole("link", { name: /^Taak #/ });
    expect(links.map((link) => link.textContent)).toEqual([
      expect.stringContaining("Toegewezen"),
      expect.stringContaining("Opgepikt"),
      expect.stringContaining("Afgewerkt"),
      expect.stringContaining("Gefactureerd"),
    ]);
    expect(links.map((link) => link.textContent!.includes("ligt vast"))).toEqual([
      false,
      true,
      true,
      true,
    ]);
  });

  it("US-15 AC-6: every block is a link to the task", async () => {
    show({}, [task(1043)]);
    await renderPage();
    expect(column("Kevin Wouters").getByRole("link", { name: /#1043/ })).toHaveAttribute(
      "href",
      "/tasks/1043",
    );
  });

  it("BT-K04: shows the start time, or a link to set it", async () => {
    show({}, [], [KEVIN, SARAH]);
    await renderPage();
    expect(column("Kevin Wouters").getByText("startuur depot 07:30")).toBeVisible();
    expect(
      column("Sarah Aerts").getByRole("link", { name: "startuur niet ingesteld" }),
    ).toHaveAttribute("href", "/tasks/calendar/settings");
  });

  it("warns for an overlap in the blocks, the column head and the list of the phone", async () => {
    show({ technician: KEVIN.id }, [
      task(1, { estimatedMinutes: 15 }),
      task(2, { estimatedMinutes: 30 }),
    ]);
    await renderPage();
    expect(column("Kevin Wouters").getByText("2 waarschuwingen")).toBeVisible();
    // Also in the block of a quarter, which only shows an icon: there it is read aloud.
    expect(screen.getAllByText("overlapt: 15 minuten te weinig tijd")).toHaveLength(4);
    expect(
      column("Kevin Wouters").getByRole("link", {
        name: /^Taak #1 · 10:00.*te weinig tijd.*tot 10:15$/,
      }),
    ).toBeVisible();
  });

  it("BT-K07: writes another start time of the day on the line and in the list", async () => {
    const other = (day: string) => ({ technicianId: KEVIN.id, day, startTime: "09:00" });
    getCalendar.mockResolvedValue({
      ...buildCalendar(
        { view: "week", date: null, technician: KEVIN.id },
        TODAY,
        [KEVIN],
        [],
        [other(TODAY), other("2026-11-26")],
      ),
      unplanned: groupUnplanned(TODAY, [], 0),
    });
    await renderPage();
    const button = (day: string) => column(day).getByRole("button");
    expect(button("ma 23/11 · vandaag")).toHaveTextContent("startuur depot 09:00 (enkel vandaag)");
    expect(button("do 26/11")).toHaveTextContent("startuur depot 09:00 (enkel deze dag)");
    expect(button("di 24/11")).toHaveTextContent(/^startuur depot 07:30 ,/);
    expect(screen.getByText("09:00 vertrek depot (startuur, enkel vandaag)")).toBeInTheDocument();
  });

  it("US-15 AC-5: names a switched-off technician as such, with no link to set a start time", async () => {
    show({ technician: TOM.id }, [task(1, { technicianId: TOM.id })]);
    await renderPage();
    expect(column("Tom Hendrickx (uitgeschakeld)").getByRole("link")).toHaveAccessibleName(
      /^Taak #1 /,
    );
    expect(screen.queryByText("startuur niet ingesteld")).not.toBeInTheDocument();
  });

  it("US-15 AC-5: goes to the previous and next day and week, keeping the filter", async () => {
    show({ view: "week", date: "2026-11-30", technician: KEVIN.id });
    await renderPage();
    const base = `/tasks/calendar?view=week`;
    const hrefs = Object.fromEntries(
      ["Vandaag", "Vorige", "Volgende"].map((name) => [
        name,
        screen.getByRole("link", { name }).getAttribute("href"),
      ]),
    );
    expect(hrefs).toEqual({
      Vandaag: `${base}&technician=${KEVIN.id}`,
      Vorige: `${base}&date=2026-11-23&technician=${KEVIN.id}`,
      Volgende: `${base}&date=2026-12-07&technician=${KEVIN.id}`,
    });
    expect(screen.getByRole("heading", { name: "week 30/11 tot 04/12" })).toBeVisible();
    expect(grid().getAllByText("Geen taken")).toHaveLength(5);
    expect(screen.getByText(/^Er zijn geen taken in week 30\/11 tot 04\/12\./)).toBeVisible();
  });

  it("US-17 AC-1: lists the open tasks with all their data, too late first", async () => {
    const open = (number: number, day: string): UnplannedTask => ({
      version: "2026-11-23T09:00:00.000000Z",
      number,
      day,
      startTime: "13:00",
      estimatedMinutes: 45,
      workType: "repair",
      customerName: "Fam. Peeters",
      city: "Mol",
    });
    show({}, [], undefined, [open(1060, "2026-11-20"), open(1064, TODAY)], 3);
    await renderPage();
    const list = within(screen.getByRole("complementary", { name: "Niet ingepland 2" }));
    expect(list.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Te laat",
      "ma 23/11 (vandaag)",
    ]);
    expect(
      within(list.getByRole("list", { name: "ma 23/11 (vandaag)" })).getByRole("link"),
    ).toHaveAccessibleName("#1064 ma 23/11 · 13:00 · 0u45 Fam. Peeters Mol · Herstelling");
    expect(list.getByRole("link", { name: /#1064/ })).toHaveAttribute("href", "/tasks/1064");
    expect(list.getByRole("link", { name: "Nog 3 andere open taken" })).toHaveAttribute(
      "href",
      "/tasks?status=open",
    );
  });

  it("US-17 AC-1: says that every task has a technician only without open tasks", async () => {
    show();
    await renderPage();
    expect(screen.getByText("Alle taken hebben een technieker.")).toBeVisible();
    expect(screen.queryByRole("link", { name: /open ta/ })).not.toBeInTheDocument();
  });

  it("US-17 AC-1: only counts open tasks outside the period", async () => {
    show({}, [], undefined, [], 1);
    await renderPage();
    expect(screen.getByRole("link", { name: "Nog 1 andere open taak" })).toBeVisible();
    expect(screen.queryByText("Alle taken hebben een technieker.")).not.toBeInTheDocument();
  });

  it("marks today in the week view", async () => {
    show({ view: "week" });
    await renderPage();
    expect(grid().getByRole("region", { name: "ma 23/11 · vandaag" })).toBeInTheDocument();
  });

  it("lists one technician on a phone: the start time, the tasks and no dragging", async () => {
    show({}, [task(1043), task(1044, { technicianId: SARAH.id })]);
    await renderPage();
    const list = within(screen.getByRole("region", { name: "Kevin Wouters · ma 23/11" }));
    expect(list.getByText("07:30 vertrek depot (startuur)")).toBeVisible();
    expect(list.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByText("Iets verplaatsen? Tik op de taak en kies Bewerken.")).toBeVisible();
  });

  it("says that there are no technicians yet, next to the open tasks", async () => {
    show({}, [], []);
    await renderPage();
    expect(screen.getByText(/^Er zijn nog geen techniekers\./)).toBeVisible();
    expect(screen.getByRole("link", { name: "Naar Techniekers" })).toHaveAttribute(
      "href",
      "/technicians",
    );
    expect(screen.getByRole("complementary", { name: "Niet ingepland 0" })).toBeVisible();
  });
});
