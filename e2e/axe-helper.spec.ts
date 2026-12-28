import { expectNoViolations, scanAtRest } from "./support/axe";
import { expect, test } from "./support/test";

/** The shared axe scan itself (#357): it judges the final colour, and still judges it strictly. */

const documentWith = (body: string) =>
  `<!doctype html><html lang="nl"><head><title>Scan</title><style>
    body { background: #fff; color: #000; }
    button { background: #000; color: #fff; border: 0; font-size: 14px; }
    @keyframes appear { from { opacity: 0.5 } to { opacity: 1 } }
  </style></head><body><main><h1>Scan</h1>${body}</main></body></html>`;

test("a button that is still fading in is judged by its final colour", async ({ page }) => {
  await page.setContent(
    documentWith(`<button style="opacity: 0.5; transition: opacity 60s">Bewaren</button>`),
  );
  const button = page.getByRole("button", { name: "Bewaren" });
  await button.evaluate((element) => {
    getComputedStyle(element).getPropertyValue("opacity");
    element.style.opacity = "1";
  });

  await expectNoViolations(page);
  await expect(button).toHaveCSS("opacity", "1");
});

test("an element that is still animating in is judged by its final colour", async ({ page }) => {
  await page.setContent(documentWith(`<button style="animation: appear 60s">Bewaren</button>`));

  await expectNoViolations(page);
  // Nothing of the scan stays behind.
  await expect(page.locator("style")).toHaveCount(1);
});

test("a colour that stays too faint is still reported", async ({ page }) => {
  await page.setContent(documentWith(`<button style="opacity: 0.5">Bewaren</button>`));

  const { violations } = await scanAtRest(page);
  expect(violations.map(({ id }) => id)).toEqual(["color-contrast"]);
});
