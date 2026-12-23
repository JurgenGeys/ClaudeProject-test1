import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { getAuthState, pathForSignedOutVisitor } = vi.hoisted(() => ({
  getAuthState: vi.fn(),
  pathForSignedOutVisitor: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({ getAuthState }));
vi.mock("@/lib/auth/login-redirect", () => ({ pathForSignedOutVisitor }));
vi.mock("./actions", () => ({ login: vi.fn() }));
// The clean-up of the phone has its own tests (`local-data-guard.test.tsx`); here only what the
// page tells it matters.
const { guard } = vi.hoisted(() => ({ guard: vi.fn() }));
vi.mock("@/components/offline/local-data-guard", () => ({
  LocalDataGuard: ({ children, ...props }: { children: React.ReactNode }) => {
    guard(props);
    return children;
  },
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
}));

import { LoginContent } from "./login-content";
import LoginPage from "./page";

// The decisions live in the async `LoginContent` (behind <Suspense> in the page); call it directly.
const renderContent = async (searchParams: Record<string, string> = {}) =>
  LoginContent({ searchParams: Promise.resolve(searchParams) });

beforeEach(() => {
  vi.resetAllMocks();
  pathForSignedOutVisitor.mockResolvedValue("/login");
});

// Only `searchParams` is used; typegen also requires `params`.
const pageProps = { params: Promise.resolve({}), searchParams: Promise.resolve({}) };

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("LoginPage", () => {
  it("shows the company name above the title when it is set", () => {
    vi.stubEnv("NEXT_PUBLIC_COMPANY_NAME", "FrisAir Koeltechniek");
    render(<LoginPage {...pageProps} />);
    expect(screen.getByText("FrisAir Koeltechniek")).toBeInTheDocument();
  });

  it("shows no name, and no error, when the company name is empty", () => {
    vi.stubEnv("NEXT_PUBLIC_COMPANY_NAME", "");
    const { container } = render(<LoginPage {...pageProps} />);
    expect(screen.getByRole("heading", { name: "Aanmelden bij de planning" })).toBeInTheDocument();
    expect(container.querySelector("p")).toBeNull();
  });

  it("shows no fillable form while it checks the session", () => {
    render(<LoginPage {...pageProps} />);
    expect(screen.getByRole("heading", { name: "Aanmelden bij de planning" })).toBeInTheDocument();
    expect(screen.queryByLabelText("E-mailadres")).not.toBeInTheDocument();
  });

  it("shows the form to a visitor without a session", async () => {
    getAuthState.mockResolvedValue({ status: "unauthenticated" });
    render(await renderContent());
    expect(screen.getByLabelText("E-mailadres")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it.each([
    ["technician", "/my-tasks"],
    ["backoffice", "/tasks"],
  ] as const)("sends a signed-in %s to %s", async (role, path) => {
    getAuthState.mockResolvedValue({
      status: "authenticated",
      user: { id: "u1", email: "x@y.be", fullName: "X", role },
    });
    await expect(renderContent()).rejects.toThrow(`NEXT_REDIRECT:${path}`);
  });

  it("sends an invited user without a password to the set password page", async () => {
    getAuthState.mockResolvedValue({
      status: "password-pending",
      user: { id: "u1", email: "x@y.be", fullName: "X" },
    });
    await expect(renderContent()).rejects.toThrow("NEXT_REDIRECT:/set-password?mode=invite");
  });

  it("sends an expired temporary invitation session to the route that ends it", async () => {
    getAuthState.mockResolvedValue({ status: "invite-expired" });
    await expect(renderContent()).rejects.toThrow("NEXT_REDIRECT:/auth/invite-expired");
  });

  it("sends a recovery session to the set password page in mode reset, so there is no loop", async () => {
    getAuthState.mockResolvedValue({
      status: "reset-pending",
      user: { id: "u1", email: "x@y.be", fullName: "X", role: "technician" },
    });
    await expect(renderContent()).rejects.toThrow("NEXT_REDIRECT:/set-password?mode=reset");
  });

  it("sends an expired recovery session to the route that ends it", async () => {
    getAuthState.mockResolvedValue({ status: "reset-expired" });
    await expect(renderContent()).rejects.toThrow("NEXT_REDIRECT:/auth/reset-expired");
  });

  it("sends a session older than 7 days to the route that ends it", async () => {
    getAuthState.mockResolvedValue({ status: "session-expired" });
    await expect(renderContent()).rejects.toThrow("NEXT_REDIRECT:/auth/session-expired");
  });

  it("does not go back to the route that ends the session right after it (no loop when a cookie survives)", async () => {
    getAuthState.mockResolvedValue({ status: "session-expired" });
    render(await renderContent({ reason: "expired" }));
    expect(screen.getByLabelText("E-mailadres")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Je sessie is verlopen.");
  });

  it("shows the neutral message after a session of more than 7 days was ended", async () => {
    getAuthState.mockResolvedValue({ status: "unauthenticated" });
    render(await renderContent({ reason: "expired" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Je sessie is verlopen. Meld je opnieuw aan.",
    );
  });

  it("signs a deactivated user out", async () => {
    getAuthState.mockResolvedValue({ status: "inactive" });
    await expect(renderContent()).rejects.toThrow("NEXT_REDIRECT:/auth/inactive");
  });

  it("clears leftover cookies of a session that no longer exists", async () => {
    getAuthState.mockResolvedValue({ status: "unauthenticated" });
    pathForSignedOutVisitor.mockResolvedValue("/auth/clear-session");
    await expect(renderContent()).rejects.toThrow("NEXT_REDIRECT:/auth/clear-session");
  });

  it("does not go back to the clearing route right after it, even when a cookie survived (issue #39)", async () => {
    getAuthState.mockResolvedValue({ status: "unauthenticated" });
    pathForSignedOutVisitor.mockResolvedValue("/auth/clear-session");
    render(await renderContent({ cleared: "1" }));
    expect(screen.getByLabelText("E-mailadres")).toBeInTheDocument();
    expect(pathForSignedOutVisitor).not.toHaveBeenCalled();
  });

  it.each(["0", "true", "11", ""])(
    "only the exact marker value 1 skips the clearing, not %j (issue #172)",
    async (value) => {
      getAuthState.mockResolvedValue({ status: "unauthenticated" });
      pathForSignedOutVisitor.mockResolvedValue("/auth/clear-session");
      await expect(renderContent({ cleared: value })).rejects.toThrow(
        "NEXT_REDIRECT:/auth/clear-session",
      );
    },
  );

  it("shows the form with a technical message, and no redirect, when Auth is unreachable", async () => {
    getAuthState.mockResolvedValue({ status: "unavailable" });
    render(await renderContent());
    expect(screen.getByRole("status")).toHaveTextContent("Dat is niet gelukt.");
    expect(screen.getByLabelText("E-mailadres")).toBeInTheDocument();
  });

  it("shows the disabled message after a deactivated user was signed out", async () => {
    getAuthState.mockResolvedValue({ status: "unauthenticated" });
    render(await renderContent({ reason: "disabled" }));
    expect(screen.getByRole("status")).toHaveTextContent("Je account is uitgeschakeld.");
  });

  it.each([
    [{}, "unauthenticated", { isAfterSignOut: false, hasNoSession: true }],
    [{ reason: "signed-out" }, "unauthenticated", { isAfterSignOut: true, hasNoSession: true }],
    [{}, "unavailable", { isAfterSignOut: false, hasNoSession: false }],
  ])(
    "BT-O06: tells the clean-up of the phone what it may do (%j, %s)",
    async (query, status, told) => {
      vi.stubEnv("COMPANY_PHONE", "014 00 00 00");
      getAuthState.mockResolvedValue({ status });
      render(await renderContent(query));
      expect(guard).toHaveBeenLastCalledWith({ ...told, companyPhone: "014 00 00 00" });
    },
  );
});
