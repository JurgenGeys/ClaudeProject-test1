import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { FlashNotice } from "./flash-notice";

afterEach(() => window.history.replaceState(null, "", "/"));

describe("FlashNotice", () => {
  it("shows the message as a status and removes ?saved from the address, keeping other parameters", () => {
    window.history.replaceState(null, "", "/tasks/1043?saved=1&x=2");
    render(<FlashNotice param="saved">Taak #1043 bewaard.</FlashNotice>);
    expect(screen.getByRole("status")).toHaveTextContent("Taak #1043 bewaard.");
    expect(window.location.pathname + window.location.search).toBe("/tasks/1043?x=2");
  });

  it("removes the parameter it was given (?reset), and leaves ?saved alone", () => {
    window.history.replaceState(null, "", "/tasks/1043?reset=1&saved=1");
    render(<FlashNotice param="reset">Taak teruggezet.</FlashNotice>);
    expect(window.location.pathname + window.location.search).toBe("/tasks/1043?saved=1");
  });

  it("leaves an address without ?saved alone", () => {
    window.history.replaceState(null, "", "/tasks/1043");
    render(<FlashNotice param="saved">Taak #1043 bewaard.</FlashNotice>);
    expect(window.location.pathname + window.location.search).toBe("/tasks/1043");
  });

  it("removes the parameter that `param` names, and only that one", () => {
    window.history.replaceState(null, "", "/tasks/1043?invoiced=marked&saved=1&x=2");
    render(<FlashNotice param="invoiced">Taak gemarkeerd als gefactureerd.</FlashNotice>);
    expect(screen.getByRole("status")).toHaveTextContent("Taak gemarkeerd als gefactureerd.");
    expect(window.location.pathname + window.location.search).toBe("/tasks/1043?saved=1&x=2");
  });

  it("removes the parameter again when the message changes while the component stays", () => {
    window.history.replaceState(null, "", "/tasks/1043?invoiced=marked");
    const { rerender } = render(<FlashNotice param="invoiced">Eerste</FlashNotice>);
    expect(window.location.search).toBe("");
    window.history.replaceState(null, "", "/tasks/1043?invoiced=unmarked");
    rerender(<FlashNotice param="invoiced">Tweede</FlashNotice>);
    expect(window.location.search).toBe("");
    expect(screen.getByRole("status")).toHaveTextContent("Tweede");
  });
});

describe("FlashNotice for the technician", () => {
  it("says thanks and removes ?completed=1 from the address, keeping other parameters", () => {
    window.history.replaceState(null, "", "/my-tasks?completed=1&tab=done");
    render(<FlashNotice param="completed">Taak afgemeld. Bedankt!</FlashNotice>);
    expect(screen.getByRole("status")).toHaveTextContent("Taak afgemeld. Bedankt!");
    expect(window.location.pathname + window.location.search).toBe("/my-tasks?tab=done");
  });
});
