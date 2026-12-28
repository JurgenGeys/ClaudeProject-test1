import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

import { settle } from "./settle";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/**
 * Every transition and animation is over at once. The duration is set to zero instead of removing
 * the animation: `animation: none` would replay the zoom of an open dialog when the style goes.
 */
const AT_REST = `*, *::before, *::after {
  transition: none !important;
  animation-duration: 0s !important;
  animation-delay: 0s !important;
  animation-iteration-count: 1 !important;
}`;

/**
 * The axe scan (WCAG 2.1 AA) of the page at rest, so final colours are judged. A submit button
 * fades in when React takes its form over, which can happen at any moment (#317, #357): waiting
 * for the running animations is not enough. The page moves again after the scan.
 */
export async function scanAtRest(page: Page) {
  const atRest = await page.addStyleTag({ content: AT_REST });
  try {
    await settle(page);
    return await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  } finally {
    await atRest.evaluate((style) => (style as Element).remove());
  }
}

/** Fails on any violation and names the elements, so it can be traced from the log. */
export async function expectNoViolations(page: Page, where?: string): Promise<void> {
  const { violations } = await scanAtRest(page);
  expect(
    violations.map(
      ({ id, help, nodes }) => `${id}: ${help} (${nodes.map((node) => node.target).join(", ")})`,
    ),
    where,
  ).toEqual([]);
}
