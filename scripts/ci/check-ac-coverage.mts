// Fails when a Must acceptance criterion of docs/analysis/*.md has no test (and is not in the
// baseline). Usage: node scripts/ci/check-ac-coverage.mts [--root <directory>]
// Rules and formats: scripts/ci/ac-coverage.mts.
import { appendFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { checkRepository, formatReport } from "./ac-coverage.mts";

function rootFromArguments(args: string[]): string {
  const index = args.indexOf("--root");
  if (index === -1) return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const value = args[index + 1];
  if (!value) throw new Error("--root needs a directory");
  return path.resolve(value);
}

try {
  const result = checkRepository(rootFromArguments(process.argv.slice(2)));
  const report = formatReport(result);
  console.log(report);
  // On GitHub Actions the report also goes to the summary of the run.
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, "```\n" + report + "\n```\n");
  }
  process.exitCode = result.failures.length > 0 ? 1 : 0;
} catch (error) {
  console.error(`check-ac-coverage: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
