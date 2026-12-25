import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const setDayStartTime = vi.fn();
const clearDayStartTime = vi.fn();
vi.mock("./actions", () => ({
  setDayStartTime: (...args: unknown[]) => setDayStartTime(...args),
  clearDayStartTime: (...args: unknown[]) => clearDayStartTime(...args),
}));
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

import { DayStartLine, type DayStartLineProps } from "./day-start-line";

const PROPS: DayStartLineProps = {
  technician: { id: "t1", fullName: "Dries Vermeulen", startTime: "07:30" },
  day: "2026-11-23",
  dayLabel: "ma 23/11",
  time: "07:30",
  deviation: false,
  text: "startuur depot 07:30",
  top: 24,
};

async function openDialog(changes: Partial<DayStartLineProps> = {}) {
  render(<DayStartLine {...PROPS} {...changes} />);
  fireEvent.click(screen.getByRole("button", { name: /^startuur depot/ }));
  return { dialog: within(await screen.findByRole("dialog")) };
}

const submitted = (action: typeof setDayStartTime) =>
  Object.fromEntries((action.mock.calls[0]![1] as FormData).entries());

beforeEach(() => {
  vi.resetAllMocks();
});

describe("Startuur voor één dag (B8)", () => {
  it("BT-K07: opens from the start line with the texts of the design", async () => {
    const { dialog } = await openDialog();
    expect(
      dialog.getByRole("heading", { name: "Startuur van Dries Vermeulen op ma 23/11" }),
    ).toBeInTheDocument();
    expect(dialog.getByText("Standaard vertrekt Dries om 07:30 op het depot.")).toBeVisible();
    const field = dialog.getByLabelText("Startuur voor deze dag");
    expect(field).toHaveValue("07:30");
    expect(field).toHaveAttribute("min", "05:00");
    expect(field).toHaveAttribute("max", "18:00");
    expect(dialog.queryByRole("button", { name: "Terug naar standaard" })).toBeNull();
  });

  it("BT-K07: saves when the form is submitted, and confirms", async () => {
    setDayStartTime.mockResolvedValue({ ok: true, message: "Startuur is 09:00." });
    const { dialog } = await openDialog({ deviation: true });
    const field = dialog.getByLabelText("Startuur voor deze dag");
    fireEvent.change(field, { target: { value: "09:00" } });
    // The reset button is no submit button, so Enter in the field saves.
    expect(dialog.getByRole("button", { name: "Terug naar standaard" })).toHaveAttribute(
      "type",
      "button",
    );
    fireEvent.submit(field.closest("form")!);

    expect(await screen.findByRole("status")).toHaveTextContent("Startuur is 09:00.");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(submitted(setDayStartTime)).toMatchObject({
      technicianId: "t1",
      day: "2026-11-23",
      startTime: "09:00",
    });
    expect(clearDayStartTime).not.toHaveBeenCalled();
  });

  it("BT-K07: goes back to the default", async () => {
    clearDayStartTime.mockResolvedValue({ ok: true, message: "Weer 07:30." });
    const { dialog } = await openDialog({ deviation: true, time: "09:00" });
    fireEvent.click(dialog.getByRole("button", { name: "Terug naar standaard" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Weer 07:30.");
    expect(submitted(clearDayStartTime)).toMatchObject({ technicianId: "t1", day: "2026-11-23" });
    expect(setDayStartTime).not.toHaveBeenCalled();
  });

  it("BT-K07: keeps the dialog open with the message under the field", async () => {
    setDayStartTime.mockResolvedValue({ ok: false, fieldError: "Kies een startuur, bv. 07:30." });
    const { dialog } = await openDialog();
    fireEvent.click(dialog.getByRole("button", { name: "Bewaren" }));
    const field = dialog.getByLabelText("Startuur voor deze dag");
    expect(await dialog.findByText("Kies een startuur, bv. 07:30.")).toBeVisible();
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription(/Kies een startuur/);
  });

  it("offers a reload when the technician changed meanwhile", async () => {
    setDayStartTime.mockResolvedValue({ ok: false, formError: "Gewijzigd.", reload: true });
    const { dialog } = await openDialog();
    fireEvent.click(dialog.getByRole("button", { name: "Bewaren" }));
    fireEvent.click(await dialog.findByRole("button", { name: "Pagina herladen" }));
    expect(refresh).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
