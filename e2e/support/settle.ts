import type { Page } from "@playwright/test";

/**
 * Waits until nothing is moving any more (dialogs zoom in and out), so positions and colours are
 * measured at rest. Looping animations are ignored; one that never ends fails the test with a
 * message instead of hanging until the timeout.
 */
export async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const finished = Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => undefined)),
    );
    const giveUp = new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error("settle: the animations did not finish within 10 s")),
        10_000,
      ),
    );
    await Promise.race([finished, giveUp]);
  });
}
