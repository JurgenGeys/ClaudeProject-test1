import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Disable ESLint rules that conflict with Prettier formatting.
  prettier,
  // Zod is only imported through src/lib/zod.ts, which switches off its JIT compiler (a `new Function`
  // probe would violate the CSP). Type-only imports are fine. This replaces a regex test: the rule
  // also sees re-exports and dynamic imports.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/zod.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "zod",
              allowTypeImports: true,
              message:
                'Import { z } from "@/lib/zod" (it switches off the JIT compiler, see src/lib/zod.ts).',
            },
          ],
          patterns: [
            {
              group: ["zod/*"],
              allowTypeImports: true,
              message:
                'Import { z } from "@/lib/zod" (it switches off the JIT compiler, see src/lib/zod.ts).',
            },
          ],
        },
      ],
    },
  },
  {
    // `no-restricted-imports` does not see a dynamic `import("zod")` or `require("zod")`.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/zod.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "ImportExpression[source.value=/^zod(\\/|$)/], CallExpression[callee.name='require'][arguments.0.value=/^zod(\\/|$)/]",
          message:
            'Import { z } from "@/lib/zod" (it switches off the JIT compiler, see src/lib/zod.ts).',
        },
      ],
    },
  },
  // End-to-end specs must use the `test` of e2e/support/test.ts: it guards every page against
  // Content-Security-Policy violations (issue #109, #130). A second device is a `newContext`
  // fixture of that test, never `browser.newContext()` / `browser.newPage()`, which are not watched.
  {
    files: ["e2e/**/*.ts"],
    // `test.ts` defines the guarded fixture. `global-setup.ts` and `support/warm-up.ts` run outside
    // any test (before the suite starts, no fixtures available): they have to call
    // `browser.newContext()` themselves, and they only warm the server up, no test depends on them.
    ignores: ["e2e/support/test.ts", "e2e/global-setup.ts", "e2e/support/warm-up.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@playwright/test",
              importNames: ["test"],
              message: 'Import { test } from "./support/test" (it guards against CSP violations).',
            },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.object.name='browser'][callee.property.name=/^(newContext|newPage)$/]",
          message:
            "Use the `newContext` fixture of ./support/test: a context from `browser` is not watched for CSP violations.",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    "coverage/**",
  ]),
]);

export default eslintConfig;
