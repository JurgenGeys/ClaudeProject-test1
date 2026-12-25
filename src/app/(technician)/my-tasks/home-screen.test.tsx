import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ isHidden: vi.fn(), hide: vi.fn() }));
vi.mock("@/lib/offline/home-screen-tip", () => ({
  isHomeScreenTipHidden: h.isHidden,
  hideHomeScreenTip: h.hide,
}));

import { HomeScreenInstructions } from "./beginscherm/home-screen-instructions";
import { HomeScreenHint } from "./home-screen-hint";

const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 7)";

function device(navigator: { standalone?: boolean; userAgent?: string }) {
  vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0", ...navigator });
  vi.stubGlobal("matchMedia", () => ({ matches: navigator.standalone === true }));
}

const renderHint = () => act(async () => void render(<HomeScreenHint />));

beforeEach(() => {
  vi.resetAllMocks();
  h.isHidden.mockResolvedValue(false);
  h.hide.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the hint on T1", () => {
  it("US-48 AC-3: Safari on an iPhone gets a banner that leads to the explanation", async () => {
    device({ standalone: false });
    await renderHint();
    expect(screen.getByRole("link", { name: /Werk je soms zonder bereik\?/ })).toHaveAttribute(
      "href",
      "/my-tasks/beginscherm",
    );
    // Required on an iPhone, so it cannot be put away, and nothing is read from storage.
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(h.isHidden).not.toHaveBeenCalled();
  });

  it.each([
    ["the app on the home screen of an iPhone", { standalone: true }],
    ["a laptop", {}],
  ])("shows nothing in %s", async (_name, given) => {
    device(given);
    await renderHint();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("gives Android a tip that 'Niet nu' puts away", async () => {
    device({ userAgent: ANDROID });
    await renderHint();
    expect(screen.getByRole("link", { name: "Hoe?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Niet nu" }));
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(h.hide).toHaveBeenCalledOnce();
  });

  it("keeps a dismissed tip away", async () => {
    device({ userAgent: ANDROID });
    h.isHidden.mockResolvedValue(true);
    await renderHint();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("shows the tip when the storage cannot be used", async () => {
    device({ userAgent: ANDROID });
    h.isHidden.mockRejectedValue(new Error("no storage"));
    await renderHint();
    expect(screen.getByRole("button", { name: "Niet nu" })).toBeInTheDocument();
  });
});

describe("the explanation on T6", () => {
  it("US-48 AC-3: on an iPhone says how, and to sign in again in the app", () => {
    device({ standalone: false });
    render(<HomeScreenInstructions />);
    expect(screen.getByText("Zet op beginscherm")).toBeInTheDocument();
    expect(screen.getByText("meld je daar opnieuw aan")).toBeInTheDocument();
    expect(screen.queryByText("App installeren")).not.toBeInTheDocument();
  });

  it("US-48 AC-4: on an iPhone promises no offline use in Safari", () => {
    device({ standalone: false });
    render(<HomeScreenInstructions />);
    expect(
      screen.getByText("In Safari werkt de planning gewoon met verbinding, maar niet zonder."),
    ).toBeInTheDocument();
  });

  it("gives the Android steps on Android", () => {
    device({ userAgent: ANDROID });
    render(<HomeScreenInstructions />);
    expect(screen.getByText("App installeren")).toBeInTheDocument();
    expect(screen.queryByText("Zet op beginscherm")).not.toBeInTheDocument();
  });

  it("gives both on another device", () => {
    device({});
    render(<HomeScreenInstructions />);
    expect(screen.getByRole("heading", { name: "iPhone" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Android" })).toBeInTheDocument();
  });
});
