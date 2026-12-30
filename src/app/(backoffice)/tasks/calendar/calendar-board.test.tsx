import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const moveTask = vi.fn();
vi.mock("./actions", () => ({ moveTask: (...args: unknown[]) => moveTask(...args) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

import { PIXELS_PER_MINUTE, TOP_PADDING } from "@/lib/planning/drag";

import { CalendarBoard } from "./calendar-board";
import { DraggableTask } from "./draggable-task";
import { DropColumn } from "./drop-column";

const HOUR = 60 * PIXELS_PER_MINUTE;
/** Where the block of 10:00 is in a grid that starts at 07:00. */
const BLOCK_TOP = TOP_PADDING + 3 * HOUR;

/**
 * jsdom has no layout: the column is the whole grid, everything else sits where the block is. The
 * dragged block also moves with the transform of its wrapper, as in a browser.
 */
function layout(this: Element): DOMRect {
  if (this.hasAttribute("data-column") || this.querySelector("[data-column]")) {
    return new DOMRect(0, 0, 200, 1200);
  }
  const wrapper = this.closest<HTMLElement>('[style*="translate3d"]');
  return new DOMRect(0, BLOCK_TOP + translateY(wrapper), 200, HOUR);
}

const translateY = (element: HTMLElement | null) =>
  Number(/translate3d\([^,]+, (-?[\d.]+)px/.exec(element?.style.transform ?? "")?.[1] ?? 0);

/** jsdom keeps `translate3d(...)`; a browser computes a matrix, which is what dnd-kit reads. */
const computedStyle = window.getComputedStyle.bind(window);
function computed(element: Element): CSSStyleDeclaration {
  const style = computedStyle(element);
  const y = translateY(element as HTMLElement);
  return new Proxy(style, {
    get: (target, name) => {
      if (name === "transform" && y !== 0) {
        return `matrix(1, 0, 0, 1, 0, ${y})`;
      }
      const value = Reflect.get(target, name) as unknown;
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

/** Lets React do what it planned, as the browser does between two events that are apart. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

function renderBoard() {
  render(
    <CalendarBoard>
      <DropColumn
        target={{
          day: "2031-06-02",
          technicianId: "6f1f4d0e-8a57-4b1d-9d0a-3f5f5a7b2c11",
          technicianName: "Dries Vermeulen",
          label: "Dries Vermeulen",
          rangeStart: 7 * 60,
          rangeEnd: 19 * 60,
        }}
        style={{}}
      >
        <span data-column />
      </DropColumn>
      <DraggableTask
        task={{
          number: 12,
          version: "2031-06-01T08:00:00.000Z",
          status: "assigned",
          customerName: "Bakkerij Peeters",
          start: 10 * 60,
          duration: 60,
          from: {
            day: "2031-06-02",
            technicianId: "6f1f4d0e-8a57-4b1d-9d0a-3f5f5a7b2c11",
            technicianName: "Dries Vermeulen",
          },
        }}
        href="/tasks/12"
        className=""
      >
        Taak 12
      </DraggableTask>
    </CalendarBoard>,
  );
  return screen.getByRole("link", { name: "Taak 12" });
}

// Not fireEvent of Testing Library: that wraps every event in act(), which renders in between.
const mouse = (target: EventTarget, type: string, y: number) =>
  target.dispatchEvent(
    new MouseEvent(type, { bubbles: true, cancelable: true, clientX: 30, clientY: y }),
  );
const key = (target: EventTarget, code: string) =>
  target.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, code }));

const movedTo = () => (moveTask.mock.calls[0]![1] as FormData).get("startTime");

beforeEach(() => {
  vi.resetAllMocks();
  moveTask.mockResolvedValue({ ok: true, message: "Verplaatst", undo: null });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(layout);
  vi.spyOn(window, "getComputedStyle").mockImplementation(computed);
  // Without act(), so React plans its renders as in a browser.
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", false);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Slepen: neerzetten waar de muis of de toets losgelaten wordt (#391)", () => {
  it("US-19 AC-2: the mouse button goes up right after the last move", async () => {
    const task = renderBoard();
    await settle();
    const grabbed = BLOCK_TOP + 8;

    mouse(task, "mousedown", grabbed);
    mouse(document, "mousemove", grabbed + 10);
    await settle();
    mouse(document, "mousemove", grabbed + HOUR);
    await settle();
    // Nothing runs between the last move and the release.
    mouse(document, "mousemove", grabbed + 2 * HOUR);
    mouse(document, "mouseup", grabbed + 2 * HOUR);

    await vi.waitFor(() => expect(moveTask).toHaveBeenCalled());
    expect(movedTo()).toBe("12:00");
  });

  it("US-19 AC-2: the mouse moves on before the dragged block is on the screen", async () => {
    const task = renderBoard();
    await settle();
    const grabbed = BLOCK_TOP + 8;

    // Picked up and moved half an hour before React drew the dragged block.
    mouse(task, "mousedown", grabbed);
    mouse(document, "mousemove", grabbed + 10);
    mouse(document, "mousemove", grabbed + HOUR / 2);
    await settle();
    mouse(document, "mousemove", grabbed + 2 * HOUR);
    await settle();
    mouse(document, "mouseup", grabbed + 2 * HOUR);

    await vi.waitFor(() => expect(moveTask).toHaveBeenCalled());
    expect(movedTo()).toBe("12:00");
  });

  it("US-19 AC-2: Space right after the arrow keys", async () => {
    const task = renderBoard();
    await settle();

    key(task, "Space");
    await settle();
    key(document, "ArrowDown");
    key(document, "ArrowDown");
    key(document, "Space");

    await vi.waitFor(() => expect(moveTask).toHaveBeenCalled());
    expect(movedTo()).toBe("10:30");
  });
});
