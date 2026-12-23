/**
 * The offline store in a browser page of a test. The app gives no access to it, so the test
 * transpiles the source files and serves them on the origin of the app; the production build has
 * no test hook. The page must block service workers (they would answer before the route below).
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import type { Page } from "@playwright/test";
import ts from "typescript";

import type { OfflineStore } from "../../src/lib/offline/store/offline-store";

const SOURCES = "/__e2e__/src/";
const ZOD = "/__e2e__/zod/";
const MODULES = `${SOURCES}lib/offline/store/`;

/** The TypeScript of this repository as a browser module. */
async function sourceModule(name: string): Promise<string> {
  const source = await readFile(path.join(__dirname, "../../src", `${name}.ts`), "utf8");
  return ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
}

export type StoreWindow = Window & { store: OfflineStore };

/** Opens `/offline` (no sign-in, no updates there) with the store as `window.store`. */
export async function openStore(page: Page): Promise<void> {
  await page.route("**/__e2e__/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    const body = pathname.startsWith(ZOD)
      ? await readFile(
          path.join(path.dirname(require.resolve("zod/package.json")), pathname.slice(ZOD.length)),
          "utf8",
        )
      : await sourceModule(pathname.slice(SOURCES.length));
    await route.fulfill({ contentType: "text/javascript", body });
  });
  await page.goto("/offline");
  // The store checks what it reads with the Zod schema, so the browser must find those imports.
  await page.addScriptTag({
    type: "importmap",
    content: JSON.stringify({ imports: { "@/": SOURCES, zod: `${ZOD}index.js` } }),
  });
  await page.addScriptTag({
    type: "module",
    content: `
      import { createIndexedDbDatabase } from "${MODULES}indexed-db";
      import { createOfflineStore } from "${MODULES}offline-store";
      window.store = createOfflineStore(createIndexedDbDatabase());
    `,
  });
  await page.waitForFunction(() => "store" in window);
}
