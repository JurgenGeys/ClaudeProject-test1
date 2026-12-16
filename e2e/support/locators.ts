import type { Locator } from "@playwright/test";

/**
 * Narrows a locator to what is visible. Next keeps the previous route hidden in the DOM after a
 * client-side navigation, with the same labels and buttons, so a plain lookup can find two.
 */
export const visible = (locator: Locator): Locator => locator.filter({ visible: true });
