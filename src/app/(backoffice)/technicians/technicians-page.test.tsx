import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const {
  checkRoleAccess,
  listTechnicians,
  inviteTechnician,
  resendInvite,
  deactivateTechnician,
  reactivateTechnician,
  revokeInvitation,
  unblockLogin,
  listOfficeUsers,
  listLoginBlocks,
  findActiveProfileName,
  refresh,
} = vi.hoisted(() => ({
  checkRoleAccess: vi.fn(),
  listTechnicians: vi.fn(),
  listOfficeUsers: vi.fn(),
  listLoginBlocks: vi.fn(),
  findActiveProfileName: vi.fn(),
  unblockLogin: vi.fn(),
  refresh: vi.fn(),
  inviteTechnician: vi.fn(),
  resendInvite: vi.fn(),
  deactivateTechnician: vi.fn(),
  reactivateTechnician: vi.fn(),
  revokeInvitation: vi.fn(),
}));
vi.mock("@/lib/auth/role-access", () => ({ checkRoleAccess }));
vi.mock("@/lib/technicians/queries", () => ({ listTechnicians, findActiveProfileName }));
vi.mock("@/lib/technicians/login-blocks", () => ({ listOfficeUsers, listLoginBlocks }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("./actions", () => ({
  inviteTechnician,
  resendInvite,
  deactivateTechnician,
  reactivateTechnician,
  revokeInvitation,
  unblockLogin,
}));

import TechniciansPage from "./page";

const sofie = { id: "s1", email: "s@x.be", fullName: "Sofie Peeters", role: "backoffice" as const };

const technicians = [
  {
    id: "t1",
    fullName: "Kevin Wouters",
    email: "kevin@frisair.be",
    status: "active",
    openTasks: 6,
  },
  { id: "t2", fullName: "Yana Willems", email: "yana@frisair.be", status: "invited", openTasks: 0 },
  {
    id: "t3",
    fullName: "Tom Hendrickx",
    email: "tom@frisair.be",
    status: "disabled",
    openTasks: 0,
  },
];

async function renderPage(search: Record<string, string | string[] | undefined> = {}) {
  render(await TechniciansPage({ searchParams: Promise.resolve(search) } as never));
}

beforeEach(() => {
  vi.resetAllMocks();
  checkRoleAccess.mockResolvedValue({ kind: "allowed", user: sofie });
  listTechnicians.mockResolvedValue(technicians);
  listOfficeUsers.mockResolvedValue([
    { id: "s1", fullName: "Sofie Peeters", email: "sofie@frisair.be" },
    { id: "m1", fullName: "Marc Janssens", email: "marc@frisair.be" },
  ]);
  listLoginBlocks.mockResolvedValue(new Map());
  findActiveProfileName.mockResolvedValue(null);
});

describe("B7 Techniekers: the list", () => {
  it("checks the backoffice role itself and shows nothing for another role", async () => {
    checkRoleAccess.mockResolvedValue({ kind: "wrong-role", user: sofie });
    expect(await TechniciansPage({ searchParams: Promise.resolve({}) } as never)).toBeNull();
    expect(checkRoleAccess).toHaveBeenCalledWith("backoffice");
    expect(listTechnicians).not.toHaveBeenCalled();
  });

  it("shows name, e-mail address, status and open tasks per technician", async () => {
    await renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Techniekers" })).toBeInTheDocument();
    const [list] = screen.getAllByRole("table");
    for (const name of ["Naam", "E-mailadres", "Status", "Open taken"]) {
      expect(within(list).getByRole("columnheader", { name })).toBeInTheDocument();
    }

    const kevin = screen.getByRole("row", { name: /Kevin Wouters/ });
    expect(within(kevin).getByText("kevin@frisair.be")).toBeInTheDocument();
    expect(within(kevin).getByText("Actief")).toBeInTheDocument();
    expect(within(kevin).getByText("6")).toBeInTheDocument();
    expect(
      within(screen.getByRole("row", { name: /Yana/ })).getByText("Uitgenodigd"),
    ).toBeVisible();
    expect(
      within(screen.getByRole("row", { name: /Tom/ })).getByText("Uitgeschakeld"),
    ).toBeVisible();
  });

  it("offers 'Uitnodiging opnieuw versturen' only for a technician who has not accepted yet", async () => {
    await renderPage();
    const buttons = screen.getAllByRole("button", { name: "Uitnodiging opnieuw versturen" });
    expect(buttons).toHaveLength(1);
    expect(screen.getByRole("row", { name: /Yana/ })).toContainElement(buttons[0]);
  });

  it("offers 'Uitnodiging intrekken' only for an invited technician", async () => {
    await renderPage();
    const buttons = screen.getAllByRole("button", { name: /^Uitnodiging intrekken: / });
    expect(buttons).toHaveLength(1);
    expect(screen.getByRole("row", { name: /Yana/ })).toContainElement(buttons[0]);
  });

  it("confirms 'Uitnodiging intrekken' in a dialog and shows the confirmation above the list", async () => {
    revokeInvitation.mockResolvedValue({
      ok: true,
      message:
        "De uitnodiging van Yana Willems is ingetrokken. De link in de mail werkt niet meer.",
    });
    await renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Uitnodiging intrekken: Yana Willems" }));

    const dialog = await screen.findByRole("dialog", {
      name: "De uitnodiging van Yana Willems intrekken?",
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Uitnodiging intrekken" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "De uitnodiging van Yana Willems is ingetrokken.",
      ),
    );
    expect((revokeInvitation.mock.calls[0][1] as FormData).get("id")).toBe("t2");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps the dialog open and shows the reason when revoking is refused", async () => {
    revokeInvitation.mockResolvedValue({
      ok: false,
      fieldErrors: {},
      formError: "Yana Willems heeft al een wachtwoord gekozen. Laad de pagina opnieuw.",
    });
    await renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Uitnodiging intrekken: Yana Willems" }));
    const dialog = await screen.findByRole("dialog", {
      name: "De uitnodiging van Yana Willems intrekken?",
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Uitnodiging intrekken" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Laad de pagina opnieuw.");
  });

  it("offers 'Opnieuw activeren' only for a switched-off technician", async () => {
    await renderPage();
    const buttons = screen.getAllByRole("button", { name: "Opnieuw activeren" });
    expect(buttons).toHaveLength(1);
    expect(screen.getByRole("row", { name: /Tom/ })).toContainElement(buttons[0]);
  });

  it("confirms 'Opnieuw activeren' in a dialog and shows the confirmation above the list", async () => {
    reactivateTechnician.mockResolvedValue({
      ok: true,
      message: "Tom Hendrickx is opnieuw actief. Je kan hem weer taken toewijzen.",
    });
    await renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Opnieuw activeren" }));

    const dialog = await screen.findByRole("dialog", { name: "Tom Hendrickx opnieuw activeren?" });
    expect(dialog).toHaveTextContent(
      'Hij kan zich dan weer aanmelden met zijn vorige wachtwoord. Weet hij dat niet meer, dan gebruikt hij "Wachtwoord vergeten" op het aanmeldscherm.',
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "Opnieuw activeren" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Tom Hendrickx is opnieuw actief. Je kan hem weer taken toewijzen.",
      ),
    );
    const formData = reactivateTechnician.mock.calls[0][1] as FormData;
    expect(formData.get("id")).toBe("t3");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps the dialog open and shows the reason when switching on is refused", async () => {
    reactivateTechnician.mockResolvedValue({
      ok: false,
      fieldErrors: {},
      formError: "Tom Hendrickx is al actief. Laad de pagina opnieuw.",
    });
    await renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Opnieuw activeren" }));
    const dialog = await screen.findByRole("dialog", { name: "Tom Hendrickx opnieuw activeren?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Opnieuw activeren" }));

    expect(await within(dialog).findByText(/is al actief/)).toBeVisible();
  });

  it("offers 'Uitschakelen' only for an active technician, not for invited or switched-off ones", async () => {
    await renderPage();
    const buttons = screen.getAllByRole("button", { name: "Uitschakelen" });
    expect(buttons).toHaveLength(1);
    expect(screen.getByRole("row", { name: /Kevin/ })).toContainElement(buttons[0]);
    expect(
      within(screen.getByRole("row", { name: /Tom/ })).queryByRole("button", {
        name: "Uitschakelen",
      }),
    ).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("row", { name: /Yana/ })).queryByRole("button", {
        name: "Uitschakelen",
      }),
    ).not.toBeInTheDocument();
  });

  it("shows the empty state, with a way to add the first technician", async () => {
    listTechnicians.mockResolvedValue([]);
    await renderPage();
    expect(screen.getByText("Er zijn nog geen techniekers.")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Voeg je eerste technieker toe. Hij krijgt een mail om een wachtwoord te kiezen.",
      ),
    ).toBeInTheDocument();
    // Only the table of the office colleagues is left.
    expect(screen.getAllByRole("table")).toHaveLength(1);
    expect(screen.getByRole("region", { name: "Kantoor" })).toContainElement(
      screen.getByRole("table"),
    );
    expect(screen.getAllByRole("button", { name: "Technieker toevoegen" }).length).toBeGreaterThan(
      0,
    );
  });
});

describe("B7 Techniekers: Technieker toevoegen", () => {
  async function openDialog() {
    await renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Technieker toevoegen" }));
    return screen.findByRole("dialog", { name: "Technieker toevoegen" });
  }

  it("opens a dialog with the explanation, two labelled fields and the two buttons", async () => {
    const dialog = await openDialog();
    expect(
      within(dialog).getByText(
        "De technieker krijgt een mail met een link om een wachtwoord te kiezen.",
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/^Naam/)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/^E-mailadres/)).toHaveAttribute("type", "email");
    expect(
      within(dialog).getByRole("button", { name: "Uitnodiging versturen" }),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Annuleren" })).toBeInTheDocument();
  });

  it("closes the dialog and confirms at the top after a successful invitation", async () => {
    inviteTechnician.mockResolvedValue({
      ok: true,
      message:
        "Uitnodiging verstuurd naar nieuw@frisair.be. De technieker krijgt een mail met een link om een wachtwoord te kiezen.",
    });
    const dialog = await openDialog();
    fireEvent.change(within(dialog).getByLabelText(/^Naam/), { target: { value: "Nieuwe Tech" } });
    fireEvent.change(within(dialog).getByLabelText(/^E-mailadres/), {
      target: { value: "nieuw@frisair.be" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Uitnodiging versturen" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("status")).toHaveTextContent(
      "Uitnodiging verstuurd naar nieuw@frisair.be.",
    );
    const data = inviteTechnician.mock.calls[0][1] as FormData;
    expect(data.get("fullName")).toBe("Nieuwe Tech");
    expect(data.get("email")).toBe("nieuw@frisair.be");
  });

  it("keeps the dialog open and shows the messages under the fields when the server refuses", async () => {
    inviteTechnician.mockResolvedValue({
      ok: false,
      fieldErrors: { email: "Er bestaat al een gebruiker met dit e-mailadres." },
      values: { fullName: "Kevin", email: "kevin@frisair.be" },
    });
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Uitnodiging versturen" }));

    await waitFor(() =>
      expect(within(dialog).getByLabelText(/^E-mailadres/)).toHaveAttribute("aria-invalid", "true"),
    );
    expect(within(dialog).getByLabelText(/^E-mailadres/)).toHaveAccessibleDescription(
      "Er bestaat al een gebruiker met dit e-mailadres.",
    );
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Vul het gemarkeerde veld in.");
    expect(within(dialog).getByLabelText(/^E-mailadres/)).toHaveValue("kevin@frisair.be");
    expect(within(dialog).getByLabelText(/^Naam/)).toHaveValue("Kevin");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows a form error such as 'too many mails' in the dialog", async () => {
    inviteTechnician.mockResolvedValue({
      ok: false,
      fieldErrors: {},
      formError: "Er zijn te veel mails verstuurd. Probeer het over enkele minuten opnieuw.",
    });
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Uitnodiging versturen" }));
    await waitFor(() =>
      expect(within(dialog).getByRole("alert")).toHaveTextContent(
        "Er zijn te veel mails verstuurd.",
      ),
    );
  });

  it("starts with an empty form every time the dialog is opened", async () => {
    inviteTechnician.mockResolvedValue({
      ok: false,
      fieldErrors: { fullName: "Vul de naam in." },
      values: { fullName: "", email: "x@y.be" },
    });
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Uitnodiging versturen" }));
    await waitFor(() => expect(within(dialog).getByRole("alert")).toBeInTheDocument());

    fireEvent.click(within(dialog).getByRole("button", { name: "Annuleren" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Technieker toevoegen" }));
    const again = await screen.findByRole("dialog", { name: "Technieker toevoegen" });
    expect(within(again).queryByRole("alert")).not.toBeInTheDocument();
    expect(within(again).getByLabelText(/^E-mailadres/)).toHaveValue("");
  });
});

describe("B7 Techniekers: Uitnodiging opnieuw versturen", () => {
  it("sends the id of the technician and confirms at the top", async () => {
    resendInvite.mockResolvedValue({
      ok: true,
      message: "Uitnodiging opnieuw verstuurd naar yana@frisair.be.",
    });
    await renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Uitnodiging opnieuw versturen" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Uitnodiging opnieuw verstuurd naar yana@frisair.be.",
      ),
    );
    expect((resendInvite.mock.calls[0][1] as FormData).get("id")).toBe("t2");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows the reason at the top, as an alert, when the server refuses", async () => {
    resendInvite.mockResolvedValue({
      ok: false,
      fieldErrors: {},
      formError: "Yana Willems heeft al een wachtwoord gekozen. Laad de pagina opnieuw.",
    });
    await renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Uitnodiging opnieuw versturen" }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Yana Willems heeft al een wachtwoord gekozen.",
      ),
    );
  });
});

describe("B7 Techniekers: Uitschakelen", () => {
  const bram = {
    id: "t4",
    fullName: "Bram Claes",
    email: "bram@frisair.be",
    status: "active",
    openTasks: 0,
  };

  async function openConfirmation() {
    listTechnicians.mockResolvedValue([bram]);
    await renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Uitschakelen" }));
    return screen.findByRole("dialog", { name: "Bram Claes uitschakelen?" });
  }

  it("asks for confirmation with the text of the design, and Annuleren changes nothing", async () => {
    const dialog = await openConfirmation();
    expect(
      within(dialog).getByText(
        "Hij kan zich dan niet meer aanmelden. Zijn afgewerkte taken en uren blijven bewaard.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Annuleren" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(deactivateTechnician).not.toHaveBeenCalled();
  });

  it("sends only the id, closes the dialog and confirms at the top", async () => {
    deactivateTechnician.mockResolvedValue({
      ok: true,
      message: "Bram Claes is uitgeschakeld. Zijn afgewerkte taken en uren blijven bewaard.",
    });
    const dialog = await openConfirmation();
    fireEvent.click(within(dialog).getByRole("button", { name: "Uitschakelen" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("status")).toHaveTextContent(
      "Bram Claes is uitgeschakeld. Zijn afgewerkte taken en uren blijven bewaard.",
    );
    const data = deactivateTechnician.mock.calls[0][1] as FormData;
    expect([...data.keys()]).toEqual(["id"]);
    expect(data.get("id")).toBe("t4");
  });

  it("shows the reason in the dialog when the switch-off fails", async () => {
    deactivateTechnician.mockResolvedValue({
      ok: false,
      fieldErrors: {},
      formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    });
    const dialog = await openConfirmation();
    fireEvent.click(within(dialog).getByRole("button", { name: "Uitschakelen" }));
    await waitFor(() =>
      expect(within(dialog).getByRole("alert")).toHaveTextContent("Dat is niet gelukt."),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows 'Uitschakelen kan nog niet' at once for a technician with open tasks", async () => {
    await renderPage();
    fireEvent.click(
      within(screen.getByRole("row", { name: /Kevin/ })).getByRole("button", {
        name: "Uitschakelen",
      }),
    );
    const dialog = await screen.findByRole("dialog", { name: "Uitschakelen kan nog niet" });
    expect(dialog).toHaveTextContent(
      "Kevin Wouters heeft nog taken die niet afgewerkt zijn (6). Wijs die eerst aan een andere technieker toe.",
    );
    expect(within(dialog).getByRole("link", { name: "Toon zijn taken" })).toHaveAttribute(
      "href",
      "/tasks?technician=t1",
    );
    expect(within(dialog).queryByRole("button", { name: "Uitschakelen" })).not.toBeInTheDocument();
    expect(deactivateTechnician).not.toHaveBeenCalled();
  });

  it("replaces the confirmation by the refusal when the server finds open tasks after all", async () => {
    deactivateTechnician.mockResolvedValue({
      ok: false,
      fieldErrors: {},
      formError: "Uitschakelen kan nog niet. …",
      openTasks: 2,
    });
    const dialog = await openConfirmation();
    fireEvent.click(within(dialog).getByRole("button", { name: "Uitschakelen" }));

    const refusal = await screen.findByRole("dialog", { name: "Uitschakelen kan nog niet" });
    expect(refusal).toHaveTextContent("Bram Claes heeft nog taken die niet afgewerkt zijn (2).");
    expect(within(refusal).getByRole("link", { name: "Toon zijn taken" })).toBeInTheDocument();

    // Closing and opening again starts from what the list shows.
    // Only the footer button of the design: the corner cross is off in this dialog.
    fireEvent.click(within(refusal).getByRole("button", { name: "Sluiten" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Uitschakelen" }));
    expect(await screen.findByRole("dialog", { name: "Bram Claes uitschakelen?" })).toBeVisible();
  });
});

describe("B7 Techniekers: aanmelden geblokkeerd (ADR-0005)", () => {
  // 13:35 UTC is 14:35 in Belgium in winter; the label must use Belgian time.
  const kevinUntil = new Date("2026-12-15T13:35:00Z");
  const marcUntil = new Date("2026-12-15T13:41:00Z");
  const blocked = (...entries: [string, Date][]) =>
    listLoginBlocks.mockResolvedValue(new Map(entries));

  it("shows no label and no button when nobody is blocked, and no list of blocked accounts", async () => {
    await renderPage();
    expect(screen.queryByText(/Aanmelden geblokkeerd/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Blokkering/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Niemand is geblokkeerd/)).not.toBeInTheDocument();
  });

  it("asks the counter only about active accounts: active technicians and the office", async () => {
    await renderPage();
    const asked = listLoginBlocks.mock.calls[0][0] as { id: string }[];
    expect(asked.map((account) => account.id).sort()).toEqual(["m1", "s1", "t1"]);
  });

  it("shows the label in Belgian time and the button, for a blocked technician", async () => {
    blocked(["t1", kevinUntil]);
    await renderPage();
    const kevin = screen.getByRole("row", { name: /Kevin Wouters/ });
    expect(within(kevin).getByText("Aanmelden geblokkeerd tot 14:35")).toBeVisible();
    expect(within(kevin).getByText("Actief")).toBeVisible();
    const button = within(kevin).getByRole("button", {
      name: "Blokkering opheffen: Kevin Wouters",
    });
    expect(button).toHaveTextContent("Blokkering opheffen");
    // The first button of the actions, before "Uitschakelen".
    expect(within(kevin).getAllByRole("button")[0]).toBe(button);
    // Nobody else is shown as blocked.
    expect(screen.getAllByText(/Aanmelden geblokkeerd/)).toHaveLength(1);
  });

  it("never shows a label or a button for an invited or switched-off account, whatever the counter says", async () => {
    blocked(["t2", kevinUntil], ["t3", kevinUntil]);
    await renderPage();
    expect(screen.queryByText(/Aanmelden geblokkeerd/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Blokkering/ })).not.toBeInTheDocument();
  });

  it("shows the block Kantoor with the colleagues, '(jij)' for the signed-in user, and the explanation", async () => {
    await renderPage();
    const section = screen.getByRole("region", { name: "Kantoor" });
    expect(
      within(section).getByText(
        "Collega's van kantoor. Toevoegen of uitschakelen doet je IT-partner.",
      ),
    ).toBeVisible();
    for (const name of ["Naam", "E-mailadres", "Status"]) {
      expect(within(section).getByRole("columnheader", { name })).toBeInTheDocument();
    }
    const sofieRow = within(section).getByRole("row", { name: /Sofie Peeters/ });
    expect(sofieRow).toHaveTextContent("Sofie Peeters (jij)");
    expect(within(sofieRow).getByText("sofie@frisair.be")).toBeVisible();
    expect(within(sofieRow).getByText("Actief")).toBeVisible();
    const marc = within(section).getByRole("row", { name: /Marc Janssens/ });
    expect(marc).not.toHaveTextContent("(jij)");
    // Read-only: no other action than "Blokkering opheffen".
    expect(within(section).queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows label and button for a blocked colleague, also for oneself", async () => {
    blocked(["m1", marcUntil], ["s1", kevinUntil]);
    await renderPage();
    const section = screen.getByRole("region", { name: "Kantoor" });
    const marc = within(section).getByRole("row", { name: /Marc Janssens/ });
    expect(within(marc).getByText("Aanmelden geblokkeerd tot 14:41")).toBeVisible();
    expect(
      within(marc).getByRole("button", { name: "Blokkering opheffen: Marc Janssens" }),
    ).toBeVisible();
    const own = within(section).getByRole("row", { name: /Sofie Peeters/ });
    expect(
      within(own).getByRole("button", { name: "Blokkering opheffen: Sofie Peeters" }),
    ).toBeVisible();
  });

  it("shows the fixed help sentence under both tables, also without technicians", async () => {
    const sentence =
      'Kan iemand zich niet aanmelden en staat er hierboven geen blokkering? Laat hem "Wachtwoord vergeten?" gebruiken, of probeer het over een kwartier opnieuw.';
    await renderPage();
    expect(screen.getByText(sentence)).toBeVisible();

    listTechnicians.mockResolvedValue([]);
    document.body.innerHTML = "";
    await renderPage();
    expect(screen.getByText(sentence)).toBeVisible();
    expect(screen.getByRole("region", { name: "Kantoor" })).toBeVisible();
  });

  it("gives the page nothing to show about IP addresses or numbers of attempts", async () => {
    blocked(["t1", kevinUntil]);
    await renderPage();
    expect(document.body).not.toHaveTextContent(/\bIP\b|pogingen|\d+\.\d+\.\d+\.\d+/i);
  });

  describe("the dialog", () => {
    async function openDialog() {
      blocked(["t1", kevinUntil]);
      await renderPage();
      fireEvent.click(screen.getByRole("button", { name: "Blokkering opheffen: Kevin Wouters" }));
      return screen.findByRole("dialog", { name: "Blokkering van Kevin Wouters opheffen?" });
    }

    it("explains what is going on, has no corner cross and starts on Annuleren", async () => {
      const dialog = await openDialog();
      expect(dialog).toHaveTextContent(
        "Er werd te vaak een verkeerd wachtwoord ingegeven voor kevin@frisair.be. Daarom kan dit account zich tot 14:35 niet aanmelden. Hef de blokkering enkel op als je zeker weet dat Kevin het zelf was, bijvoorbeeld omdat hij je net belde. Was hij het niet, laat de blokkering dan staan en verwittig je IT-partner.",
      );
      expect(within(dialog).queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
      expect(
        within(dialog)
          .getAllByRole("button")
          .map((b) => b.textContent),
      ).toEqual(["Annuleren", "Blokkering opheffen"]);
      await waitFor(() =>
        expect(within(dialog).getByRole("button", { name: "Annuleren" })).toHaveFocus(),
      );
    });

    it("closes on Annuleren without doing anything", async () => {
      const dialog = await openDialog();
      fireEvent.click(within(dialog).getByRole("button", { name: "Annuleren" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      expect(unblockLogin).not.toHaveBeenCalled();
    });

    it("sends only the id of the profile", async () => {
      unblockLogin.mockResolvedValue(null);
      const dialog = await openDialog();
      fireEvent.click(within(dialog).getByRole("button", { name: "Blokkering opheffen" }));
      await waitFor(() => expect(unblockLogin).toHaveBeenCalledTimes(1));
      const data = unblockLogin.mock.calls[0][1] as FormData;
      expect([...data.keys()]).toEqual(["profileId"]);
      expect(data.get("profileId")).toBe("t1");
    });

    it("shows 'Bezig met opheffen…' while the answer is on its way", async () => {
      let answer: (value: unknown) => void = () => {};
      unblockLogin.mockReturnValue(new Promise((resolve) => (answer = resolve)));
      const dialog = await openDialog();
      fireEvent.click(within(dialog).getByRole("button", { name: "Blokkering opheffen" }));
      expect(
        await within(dialog).findByRole("button", { name: "Bezig met opheffen…" }),
      ).toBeDisabled();
      answer(null);
    });

    it("keeps the dialog open and shows a technical failure, with focus on the message", async () => {
      unblockLogin.mockResolvedValue({
        ok: false,
        fieldErrors: {},
        formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
      });
      const dialog = await openDialog();
      fireEvent.click(within(dialog).getByRole("button", { name: "Blokkering opheffen" }));
      const alert = await within(dialog).findByRole("alert");
      expect(alert).toHaveTextContent(
        "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
      );
      expect(
        within(dialog).queryByRole("button", { name: "Pagina herladen" }),
      ).not.toBeInTheDocument();
      await waitFor(() => expect(alert).toHaveFocus());
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("offers 'Pagina herladen' when the user is not active any more, and reloads the page", async () => {
      unblockLogin.mockResolvedValue({
        ok: false,
        fieldErrors: {},
        formError: "Deze gebruiker is niet (meer) actief. Laad de pagina opnieuw.",
      });
      const dialog = await openDialog();
      fireEvent.click(within(dialog).getByRole("button", { name: "Blokkering opheffen" }));
      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "Deze gebruiker is niet (meer) actief. Laad de pagina opnieuw.",
      );
      fireEvent.click(within(dialog).getByRole("button", { name: "Pagina herladen" }));
      expect(refresh).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });
  });
});

describe("B7 Techniekers: bevestiging na het opheffen", () => {
  it("shows the confirmation in a status, with the name the server looked up", async () => {
    findActiveProfileName.mockResolvedValue("Kevin Wouters");
    await renderPage({ unblocked: "11111111-1111-4111-8111-111111111111" });
    expect(findActiveProfileName).toHaveBeenCalledWith("11111111-1111-4111-8111-111111111111");
    // (The live region of the other messages is in the page as well, empty and hidden by CSS.)
    expect(
      screen
        .getAllByRole("status")
        .map((status) => status.textContent)
        .filter(Boolean),
    ).toEqual([
      "De blokkering van Kevin Wouters is opgeheven. Hij kan zich meteen opnieuw aanmelden.",
    ]);
  });

  it("shows nothing for an id that does not exist or is not a valid id", async () => {
    findActiveProfileName.mockResolvedValue(null);
    await renderPage({ unblocked: "geen-id" });
    expect(screen.queryByText(/is opgeheven/)).not.toBeInTheDocument();
  });

  it("ignores a repeated parameter (a list), without a lookup by a made-up value", async () => {
    await renderPage({ unblocked: ["a", "b"] });
    expect(findActiveProfileName).toHaveBeenCalledWith(undefined);
    expect(screen.queryByText(/is opgeheven/)).not.toBeInTheDocument();
  });

  it("removes the parameter from the address once it is shown", async () => {
    findActiveProfileName.mockResolvedValue("Kevin Wouters");
    window.history.replaceState(null, "", "/technicians?unblocked=abc");
    await renderPage({ unblocked: "abc" });
    await waitFor(() => expect(window.location.search).toBe(""));
  });
});
