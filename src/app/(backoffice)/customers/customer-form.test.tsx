import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { createCustomer, updateCustomer } = vi.hoisted(() => ({
  createCustomer: vi.fn(),
  updateCustomer: vi.fn(),
}));
vi.mock("./actions", () => ({ createCustomer, updateCustomer }));

import { findProblem, getProblem } from "@/components/focus-alert-test-helpers";
import { CustomerForm } from "./customer-form";

const existing = {
  id: "6f1c1c7e-4f55-4c3b-9d33-0a5b0f2a9c11",
  name: "Bakkerij De Gouden Korst",
  street: "Gasthuisstraat 23",
  postalCode: "2300",
  city: "Turnhout",
  phone: "014 41 22 87",
  email: "info@bakkerijgoudenkorst.be",
  notes: "Ingang via de achterdeur.",
  customerKind: null,
  enterpriseNumber: null,
  billingStreet: null,
  billingPostalCode: null,
  billingCity: null,
  packageCustomerNumber: null,
  version: "2026-12-17T20:18:36.123456Z",
};

beforeEach(() => {
  vi.resetAllMocks();
  createCustomer.mockResolvedValue(null);
  updateCustomer.mockResolvedValue(null);
});

const field = (label: string) => screen.getByLabelText(new RegExp(`^${label}( \\*)?$`));
const submit = () =>
  act(async () => {
    fireEvent.submit(screen.getByRole("button", { name: "Klant bewaren" }).closest("form")!);
  });

describe("CustomerForm: layout", () => {
  it("has a visible label for every field and marks only the name as required", () => {
    render(<CustomerForm />);
    for (const label of [
      "Naam",
      "Straat en nummer",
      "Postcode",
      "Gemeente",
      "Telefoon",
      "E-mail",
      "Opmerkingen",
    ]) {
      expect(field(label)).toBeInTheDocument();
    }
    expect(field("Naam")).toHaveAttribute("aria-required", "true");
    expect(field("Postcode")).not.toHaveAttribute("aria-required");
    expect(field("Opmerkingen")).toHaveAccessibleDescription(
      "De technieker ziet deze opmerking bij elke taak voor deze klant.",
    );
    expect(screen.getByRole("button", { name: "Klant bewaren" })).toBeEnabled();
    expect(screen.getByRole("link", { name: "Annuleren" })).toHaveAttribute("href", "/customers");
  });

  it("is empty for a new customer and says nothing about tasks", () => {
    render(<CustomerForm />);
    expect(field("Naam")).toHaveValue("");
    expect(document.querySelector('input[name="id"]')).toBeNull();
    expect(screen.queryByText(/past de locatie van bestaande taken niet aan/)).toBeNull();
  });

  it("shows the saved customer when editing, with the id and the note about tasks", () => {
    render(<CustomerForm customer={existing} />);
    expect(field("Naam")).toHaveValue("Bakkerij De Gouden Korst");
    expect(field("Postcode")).toHaveValue("2300");
    expect(field("Telefoon")).toHaveValue("014 41 22 87");
    expect(field("Opmerkingen")).toHaveValue("Ingang via de achterdeur.");
    expect(document.querySelector<HTMLInputElement>('input[name="id"]')?.value).toBe(existing.id);
    expect(
      screen.getByText("Een adreswijziging hier past de locatie van bestaande taken niet aan."),
    ).toBeInTheDocument();
  });

  it("shows empty fields of a saved customer as empty", () => {
    render(
      <CustomerForm
        customer={{ ...existing, street: null, postalCode: null, phone: null, notes: null }}
      />,
    );
    expect(field("Straat en nummer")).toHaveValue("");
    expect(field("Opmerkingen")).toHaveValue("");
  });
});

describe("CustomerForm: sending", () => {
  it("sends the typed values to createCustomer for a new customer", async () => {
    render(<CustomerForm />);
    fireEvent.change(field("Naam"), { target: { value: "Fam. Hermans" } });
    fireEvent.change(field("Gemeente"), { target: { value: "Vosselaar" } });
    await submit();
    expect(createCustomer).toHaveBeenCalledTimes(1);
    expect(updateCustomer).not.toHaveBeenCalled();
    const data = createCustomer.mock.calls[0][1] as FormData;
    expect(data.get("name")).toBe("Fam. Hermans");
    expect(data.get("city")).toBe("Vosselaar");
    expect(data.get("id")).toBeNull();
  });

  it("sends the id and the version it was opened with to updateCustomer when editing", async () => {
    render(<CustomerForm customer={existing} />);
    await submit();
    expect(updateCustomer).toHaveBeenCalledTimes(1);
    expect(createCustomer).not.toHaveBeenCalled();
    const data = updateCustomer.mock.calls[0][1] as FormData;
    expect(data.get("id")).toBe(existing.id);
    expect(data.get("version")).toBe(existing.version);
  });

  it("sends no version for a new customer", async () => {
    render(<CustomerForm />);
    await submit();
    expect((createCustomer.mock.calls[0][1] as FormData).get("version")).toBeNull();
  });
});

describe("CustomerForm: refusals", () => {
  it("shows a summary with the focus and a message under every wrong field", async () => {
    createCustomer.mockResolvedValue({
      ok: false,
      fieldErrors: {
        name: "Vul de naam van de klant in.",
        email: "Dit e-mailadres is niet geldig. Controleer het of laat het leeg.",
      },
    });
    render(<CustomerForm />);
    fireEvent.change(field("E-mail"), { target: { value: "geen-mail" } });
    await submit();

    const summary = await findProblem(document.body);
    expect(summary).toHaveTextContent(
      "De klant is niet bewaard. Verbeter de 2 gemarkeerde velden.",
    );
    expect(summary).toHaveFocus();
    // The focus makes a screen reader read it; `role="alert"` would read it twice.
    expect(summary).not.toHaveAttribute("role");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(field("Naam")).toHaveAttribute("aria-invalid", "true");
    expect(field("Naam")).toHaveAccessibleDescription("Vul de naam van de klant in.");
    expect(field("E-mail")).toHaveAccessibleDescription(
      "Dit e-mailadres is niet geldig. Controleer het of laat het leeg.",
    );
    expect(field("Telefoon")).not.toHaveAttribute("aria-invalid");
    // A refused form keeps what was typed.
    expect(field("E-mail")).toHaveValue("geen-mail");
  });

  it("uses the singular for one wrong field", async () => {
    createCustomer.mockResolvedValue({
      ok: false,
      fieldErrors: { name: "Vul de naam van de klant in." },
    });
    render(<CustomerForm />);
    await submit();
    expect(await findProblem(document.body)).toHaveTextContent(
      "De klant is niet bewaard. Verbeter het gemarkeerde veld.",
    );
  });

  it("shows only the message of the problem for a refusal without a field", async () => {
    updateCustomer.mockResolvedValue({
      ok: false,
      fieldErrors: {},
      formError: "Deze klant bestaat niet (meer).",
    });
    render(<CustomerForm customer={existing} />);
    await submit();
    expect(await findProblem(document.body)).toHaveTextContent("Deze klant bestaat niet (meer).");
    expect(getProblem(document.body)).not.toHaveTextContent("niet bewaard");
  });

  it("offers a button that reloads the page when the customer changed meanwhile, and keeps what was typed", async () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, reload });
    updateCustomer.mockResolvedValue({
      ok: false,
      fieldErrors: {},
      formError: "Deze klant is intussen gewijzigd. Bekijk de klant opnieuw.",
      reload: true,
    });
    render(<CustomerForm customer={existing} />);
    fireEvent.change(field("Telefoon"), { target: { value: "0472 58 61 14" } });
    await submit();

    const alert = await findProblem(document.body);
    expect(alert).toHaveTextContent("Deze klant is intussen gewijzigd. Bekijk de klant opnieuw.");
    expect(alert).toHaveFocus();
    expect(alert).not.toHaveAttribute("role");
    expect(field("Telefoon")).toHaveValue("0472 58 61 14");
    fireEvent.click(screen.getByRole("button", { name: "Pagina herladen" }));
    expect(reload).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it("offers no reload button for other refusals", async () => {
    updateCustomer.mockResolvedValue({
      ok: false,
      fieldErrors: {},
      formError: "Deze klant bestaat niet (meer).",
    });
    render(<CustomerForm customer={existing} />);
    await submit();
    await findProblem(document.body);
    expect(screen.queryByRole("button", { name: "Pagina herladen" })).toBeNull();
  });

  it("keeps the remarks hint described next to an error", async () => {
    createCustomer.mockResolvedValue({
      ok: false,
      fieldErrors: { notes: "Deze tekst is te lang. Maak hem korter." },
    });
    render(<CustomerForm />);
    await submit();
    await findProblem(document.body);
    expect(field("Opmerkingen")).toHaveAccessibleDescription(
      "De technieker ziet deze opmerking bij elke taak voor deze klant. Deze tekst is te lang. Maak hem korter.",
    );
  });
});

describe("US-65 AC-1: the block Facturatie", () => {
  const kind = (label: string) => screen.getByRole("radio", { name: label });
  const numberField = () => screen.queryByLabelText("Ondernemingsnummer (btw-nummer)");
  const differs = () =>
    screen.getByRole("checkbox", { name: "Het facturatieadres verschilt van het klantadres" });

  it("US-65 AC-1: a new customer has no kind yet and asks a number only of a business", () => {
    render(<CustomerForm />);
    expect(kind("Particulier")).not.toBeChecked();
    expect(kind("Onderneming")).not.toBeChecked();
    expect(numberField()).not.toBeInTheDocument();
    fireEvent.click(kind("Onderneming"));
    expect(numberField()).toBeInTheDocument();
    fireEvent.click(kind("Particulier"));
    expect(numberField()).not.toBeInTheDocument();
  });

  it("US-65 AC-1: shows the saved number of a business in the usual notation", () => {
    render(
      <CustomerForm
        customer={{ ...existing, customerKind: "business", enterpriseNumber: "0000000097" }}
      />,
    );
    expect(kind("Onderneming")).toBeChecked();
    expect(numberField()).toHaveValue("BE 0000.000.097");
  });

  it("opens the billing address only when it differs", () => {
    render(<CustomerForm />);
    expect(screen.queryByRole("group", { name: "Facturatieadres" })).not.toBeInTheDocument();
    fireEvent.click(differs());
    expect(screen.getByRole("group", { name: "Facturatieadres" })).toBeInTheDocument();
  });

  it("US-65 AC-7: ticking the box adds the three fields of the address and no hint", () => {
    render(<CustomerForm />);
    fireEvent.click(differs());
    // What follows the checkbox holds the legend and the labels, and no other text.
    const added = differs().closest("label")!.nextElementSibling!;
    expect(added.textContent).toBe("FacturatieadresStraat en nummerPostcodeGemeente");
    const address = within(screen.getByRole("group", { name: "Facturatieadres" }));
    for (const input of [differs(), ...address.getAllByRole("textbox")]) {
      expect(input).not.toHaveAccessibleDescription();
    }
  });

  it("shows a saved billing address and number in the package", () => {
    render(
      <CustomerForm
        customer={{
          ...existing,
          billingStreet: "Voorbeeldstraat 1",
          billingPostalCode: "2300",
          billingCity: "Turnhout",
          packageCustomerNumber: "40187",
        }}
      />,
    );
    expect(differs()).toBeChecked();
    const address = within(screen.getByRole("group", { name: "Facturatieadres" }));
    expect(address.getByLabelText("Straat en nummer")).toHaveValue("Voorbeeldstraat 1");
    expect(screen.getByLabelText(/^Klantnummer in het boekhoudpakket/)).toHaveValue("40187");
  });

  it("US-65 AC-4: puts the message under the number", async () => {
    updateCustomer.mockResolvedValue({
      ok: false,
      fieldErrors: { enterpriseNumber: "Dit ondernemingsnummer klopt niet." },
    });
    render(<CustomerForm customer={{ ...existing, customerKind: "business" }} />);
    await submit();
    expect(numberField()).toHaveAttribute("aria-invalid", "true");
    expect(numberField()).toHaveAccessibleDescription(/Dit ondernemingsnummer klopt niet\./);
  });
});
