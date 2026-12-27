import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * Reads the structure of the application from the file tree, so the authorization matrix can
 * prove that it lists everything: a new page, route handler or Server Action that nobody put
 * in the matrix makes a test fail. Pure file system code (no Playwright, no Next.js), so the
 * Vitest tests in `src/` and the end-to-end tests use the same derivation.
 */

export type FoundRoute = {
  /** The URL pattern, as a visitor sees it: `/tasks/[number]` (route groups left out). */
  pattern: string;
  kind: "page" | "handler";
  /** The role-bound route group the file is in, or `null` for the public part of the app. */
  group: "backoffice" | "technician" | null;
  /** Path of the file relative to `src/app`. */
  file: string;
};

export type FoundAction = {
  /** `app/(backoffice)/tasks/actions.ts#createTask`: file relative to `src`, and the export. */
  key: string;
  file: string;
  name: string;
};

function filesIn(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? filesIn(path) : [path];
  });
}

const GROUPS = {
  "(backoffice)": "backoffice",
  // The invoicing is for the back office too; it refuses differently (see the matrix).
  "(invoicing)": "backoffice",
  "(technician)": "technician",
} as const;

/** Every `page.tsx` and `route.ts` under `appDir` (`src/app`). */
export function deriveRoutes(appDir: string): FoundRoute[] {
  const routes: FoundRoute[] = [];
  for (const path of filesIn(appDir)) {
    const match = /(^|[\\/])(page|route)\.(tsx?|jsx?)$/.exec(path);
    if (!match) {
      continue;
    }
    const file = relative(appDir, path).replaceAll("\\", "/");
    const segments = file.split("/").slice(0, -1);
    const group =
      segments.map((segment) => GROUPS[segment as keyof typeof GROUPS]).find(Boolean) ?? null;
    const visible = segments.filter((segment) => !/^\(.*\)$/.test(segment));
    routes.push({
      pattern: `/${visible.join("/")}`,
      kind: match[2] === "page" ? "page" : "handler",
      group,
      file,
    });
  }
  return routes.sort((a, b) => a.pattern.localeCompare(b.pattern));
}

/** A file is a Server Action file when the `"use server"` directive comes before any import. */
function isServerActionFile(source: string): boolean {
  const directive = /^["']use server["'];?\s*$/m.exec(source);
  if (!directive) {
    return false;
  }
  const firstImport = source.search(/^import\s/m);
  return firstImport === -1 || directive.index < firstImport;
}

/**
 * Every exported function of every `"use server"` file under `srcDir`, wherever it is (not only
 * files called `actions.ts`: `cancel-actions.ts` and `invoice-actions.ts` are public endpoints
 * as well). Test files are skipped. Anything that is exported but is not an `async function` is
 * reported as `<name> (not an async function)`, which no registry lists, so it fails the test.
 */
export function deriveServerActions(srcDir: string): FoundAction[] {
  const found: FoundAction[] = [];
  for (const path of filesIn(srcDir)) {
    if (!/\.(ts|tsx)$/.test(path) || /\.test\.(ts|tsx)$/.test(path)) {
      continue;
    }
    const source = readFileSync(path, "utf8");
    if (!isServerActionFile(source)) {
      continue;
    }
    const file = relative(srcDir, path).replaceAll("\\", "/");
    for (const match of source.matchAll(/^export\s+(async\s+function\s+(\w+)|[^\n]*)/gm)) {
      const name = match[2];
      const text = match[1].replace(/\s+/g, " ").trim();
      // `export type …` is erased at build time and is no endpoint.
      if (!name && /^(type|interface)\s/.test(text)) {
        continue;
      }
      const label = name ?? `${text.slice(0, 40)} (not an async function)`;
      found.push({ key: `${file}#${label}`, file, name: label });
    }
  }
  return found.sort((a, b) => a.key.localeCompare(b.key));
}

/**
 * The files (outside the test files) with a `"use server"` that is indented: a Server Action
 * written inside a component or another function. `deriveServerActions` only recognises a
 * directive at the start of a file, so such an action would be a public endpoint that the
 * matrix does not list; the unit test fails on any file in this list.
 */
export function findInlineServerActions(srcDir: string): string[] {
  const files: string[] = [];
  for (const path of filesIn(srcDir)) {
    if (!/\.(ts|tsx|js|jsx)$/.test(path) || /\.test\.(ts|tsx)$/.test(path)) {
      continue;
    }
    if (/^[ \t]+["']use server["']/m.test(readFileSync(path, "utf8"))) {
      files.push(relative(srcDir, path).replaceAll("\\", "/"));
    }
  }
  return files.sort((a, b) => a.localeCompare(b, "en"));
}
