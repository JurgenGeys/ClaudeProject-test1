import { waitFor } from "@testing-library/react";

/**
 * Finds the `FocusAlert` inside a dialog or form. It has no `role="alert"` (the focus makes a
 * screen reader read it), so a test cannot ask for the role; every `Alert` has `data-slot="alert"`.
 */
export function queryProblem(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>('[data-slot="alert"]');
}

export function getProblem(container: HTMLElement): HTMLElement {
  const problem = queryProblem(container);
  if (!problem) {
    throw new Error("The message is not shown.");
  }
  return problem;
}

export function findProblem(container: HTMLElement): Promise<HTMLElement> {
  return waitFor(() => getProblem(container));
}
