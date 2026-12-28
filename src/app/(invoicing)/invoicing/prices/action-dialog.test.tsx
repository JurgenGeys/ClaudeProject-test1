import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Component, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { Dialog, DialogContent } from "@/components/ui/dialog";

vi.mock("server-only", () => ({}));
vi.mock("./actions", () => ({}));

import { ActionForm } from "./action-dialog";

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p>mislukt</p> : this.props.children;
  }
}

describe("ActionForm", () => {
  it("releases the lock of the dialog when the action throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const pendingRef = { current: false };
    render(
      <Boundary>
        <Dialog open>
          <DialogContent>
            <ActionForm
              title="Titel"
              description="Uitleg"
              submitLabel="Bewaren"
              action={async () => {
                throw new Error("network");
              }}
              onDone={vi.fn()}
              close={vi.fn()}
              pendingRef={pendingRef}
            />
          </DialogContent>
        </Dialog>
      </Boundary>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Bewaren" }));
    expect(pendingRef.current).toBe(true);
    expect(await screen.findByText("mislukt")).toBeInTheDocument();
    await waitFor(() => expect(pendingRef.current).toBe(false));
  });
});
