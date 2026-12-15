import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { login } = vi.hoisted(() => ({ login: vi.fn() }));
vi.mock("./actions", () => ({ login }));

import { LoginForm } from "./login-form";

beforeEach(() => {
  login.mockReset();
});

function submit() {
  fireEvent.submit(screen.getByRole("button", { name: "Aanmelden" }).closest("form")!);
}

describe("LoginForm", () => {
  it("has labelled fields, a submit button and the link 'Wachtwoord vergeten?'", () => {
    render(<LoginForm />);
    expect(screen.getByLabelText("E-mailadres")).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("Wachtwoord")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Aanmelden" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Wachtwoord vergeten?" })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("puts the reminder link after the password field, so Tab goes e-mail, password, link, button", () => {
    render(<LoginForm />);
    const order = [
      screen.getByLabelText("E-mailadres"),
      screen.getByLabelText("Wachtwoord"),
      screen.getByRole("link", { name: "Wachtwoord vergeten?" }),
      screen.getByRole("button", { name: "Aanmelden" }),
    ];
    for (let i = 0; i < order.length - 1; i++) {
      expect(
        order[i].compareDocumentPosition(order[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it("marks the form as hydrated, for the end-to-end tests", () => {
    const { container } = render(<LoginForm />);
    expect(container.querySelector("form")).toHaveAttribute("data-hydrated", "true");
  });

  it("shows a notice that was decided before the form was shown", () => {
    render(<LoginForm notice="Je account is uitgeschakeld. Neem contact op met kantoor." />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Je account is uitgeschakeld. Neem contact op met kantoor.",
    );
  });

  it("links field errors to their fields and summarizes them", async () => {
    login.mockResolvedValue({
      email: "",
      fieldErrors: { email: "Vul je e-mailadres in.", password: "Vul je wachtwoord in." },
    });
    render(<LoginForm />);
    submit();

    await waitFor(() => expect(screen.getByRole("status")).toBeInTheDocument());
    expect(screen.getByRole("status")).toHaveTextContent("Vul de 2 gemarkeerde velden in.");

    const email = screen.getByLabelText("E-mailadres");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription("Vul je e-mailadres in.");
    const password = screen.getByLabelText("Wachtwoord");
    expect(password).toHaveAttribute("aria-invalid", "true");
    expect(password).toHaveAccessibleDescription("Vul je wachtwoord in.");
    // The focus moves to the message so a screen reader announces it.
    await waitFor(() => expect(screen.getByRole("status")).toHaveFocus());
  });

  it("uses the singular in the summary of one field error", async () => {
    login.mockResolvedValue({
      email: "kevin@frisair.be",
      fieldErrors: { password: "Vul je wachtwoord in." },
    });
    render(<LoginForm />);
    submit();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Vul het gemarkeerde veld in."),
    );
    expect(screen.getByLabelText("E-mailadres")).not.toHaveAttribute("aria-invalid");
  });

  it("shows the form error and keeps the typed e-mail address", async () => {
    login.mockResolvedValue({
      email: "kevin@frisair.be",
      fieldErrors: {},
      formError: "Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer opnieuw.",
    });
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText("E-mailadres"), {
      target: { value: "kevin@frisair.be" },
    });
    submit();

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer opnieuw.",
      ),
    );
    expect(screen.getByLabelText("E-mailadres")).toHaveValue("kevin@frisair.be");
  });

  describe("the message after too many attempts (ADR-0005)", () => {
    const TOO_MANY = "Te veel pogingen. Probeer het over enkele minuten opnieuw.";
    const MISMATCH = "Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer opnieuw.";

    it("shows it in the same place and the same way as a wrong password: one status, no alert", async () => {
      login.mockResolvedValueOnce({ email: "a@frisair.be", fieldErrors: {}, formError: MISMATCH });
      const { unmount } = render(<LoginForm />);
      submit();
      const wrong = await screen.findByRole("status");
      const wrongClasses = wrong.className;
      expect(wrong).toHaveTextContent(MISMATCH);
      unmount();

      login.mockResolvedValueOnce({ email: "a@frisair.be", fieldErrors: {}, formError: TOO_MANY });
      render(<LoginForm />);
      submit();
      const blocked = await screen.findByRole("status");
      expect(blocked).toHaveTextContent(TOO_MANY);
      expect(blocked.className).toBe(wrongClasses);
      // One announcement: the message gets the focus, so it must not be an alert as well.
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(blocked).not.toHaveAttribute("aria-live");
      expect(blocked).toHaveAttribute("tabindex", "-1");
      await waitFor(() => expect(blocked).toHaveFocus());
    });

    it("keeps the address, shows no time or counter, and keeps the button usable", async () => {
      login.mockResolvedValue({ email: "a@frisair.be", fieldErrors: {}, formError: TOO_MANY });
      render(<LoginForm />);
      submit();
      await screen.findByRole("status");
      expect(screen.getByLabelText("E-mailadres")).toHaveValue("a@frisair.be");
      expect(screen.getByLabelText("Wachtwoord")).toHaveValue("");
      expect(screen.getByRole("status").textContent).toBe(TOO_MANY);
      expect(screen.getByRole("button", { name: "Aanmelden" })).toBeEnabled();
    });

    it("moves the focus to the button on submit, so the same message twice is read again", async () => {
      // A new object per answer, as the real action gives.
      login.mockImplementation(async () => ({
        email: "a@frisair.be",
        fieldErrors: {},
        formError: TOO_MANY,
      }));
      render(<LoginForm />);
      submit();
      await waitFor(() => expect(screen.getByRole("status")).toHaveFocus());

      submit();
      expect(screen.getByRole("button", { name: /Aanmelden|Bezig/ })).toHaveFocus();
      await waitFor(() => expect(screen.getByRole("status")).toHaveFocus());
    });
  });
});
