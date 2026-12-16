import { readFile } from "node:fs/promises";

import { expect, type Locator, type Page } from "@playwright/test";

/** Clicks `trigger` and waits for the file that the page then downloads. */
export async function downloadFrom(
  page: Page,
  trigger: Locator,
): Promise<{ filename: string; buffer: Buffer }> {
  const [download] = await Promise.all([page.waitForEvent("download"), trigger.click()]);
  return {
    filename: download.suggestedFilename(),
    buffer: await readFile((await download.path())!),
  };
}

/** The lines of a CSV export: it must start with a UTF-8 byte order mark, which is dropped. */
export function csvLines(buffer: Buffer): string[] {
  expect([...buffer.subarray(0, 3)], "the file starts with a UTF-8 byte order mark").toEqual([
    0xef, 0xbb, 0xbf,
  ]);
  return buffer.toString("utf8").slice(1).split("\r\n");
}
