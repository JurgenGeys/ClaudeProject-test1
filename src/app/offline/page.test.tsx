import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import OfflinePage from "./page";

describe("offline shell", () => {
  it("says there is no connection and offers a full page load to try again", () => {
    render(<OfflinePage />);
    expect(screen.getByRole("heading", { level: 1, name: "Geen verbinding" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Opnieuw proberen" })).toHaveAttribute(
      "href",
      "/my-tasks",
    );
    // The phone may hold a saved copy that this page does not read: it must not say otherwise.
    expect(screen.queryByText(/op deze gsm/)).not.toBeInTheDocument();
  });
});
