import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { signOutFromPhone, signOut } = vi.hoisted(() => ({
  signOutFromPhone: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("@/lib/offline/sign-out/sign-out", () => ({ signOutFromPhone }));
vi.mock("@/app/auth/actions", () => ({ signOut }));

import { PhoneSignOutButton } from "./phone-sign-out-button";

describe("BT-O06: Uitloggen for a technician", () => {
  it("signs out from the phone, not with the Server Action alone", () => {
    render(<PhoneSignOutButton />);
    fireEvent.click(screen.getByRole("button", { name: "Uitloggen" }));
    expect(signOutFromPhone).toHaveBeenCalledOnce();
    expect(signOut).not.toHaveBeenCalled();
  });
});
