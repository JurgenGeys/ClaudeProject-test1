// @vitest-environment node
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const script = path.join(repoRoot, ".zap/check-findings.sh");
const site = "http://localhost:3000";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "check-findings-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

const rules =
  ["10049\tIGNORE\t-\tNon-storable content", "10038\tFAIL\t-\tNo CSP"].join("\n") + "\n";

function run(alerts: unknown) {
  const alertsFile = path.join(dir, "alerts.json");
  const rulesFile = path.join(dir, "rules.tsv");
  writeFileSync(alertsFile, JSON.stringify(alerts));
  writeFileSync(rulesFile, rules);
  return spawnSync("bash", [script, alertsFile, rulesFile, site], { encoding: "utf8" });
}

const alert = (pluginId: string, url = `${site}/login`) => ({
  pluginId,
  alertRef: pluginId,
  risk: "Informational",
  name: `Rule ${pluginId}`,
  param: "",
  url,
});

describe("check-findings.sh", () => {
  it("fails when ZAP reports no alerts at all (an empty scan is not a clean scan)", () => {
    const result = run({ alerts: [] });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("no alerts at all");
    expect(result.stdout).not.toContain("No findings");
  });

  it("fails when all alerts belong to another site", () => {
    const result = run({ alerts: [alert("10049", "http://other.example/login")] });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("no alerts at all");
  });

  it("passes when only accepted alerts are present", () => {
    const result = run({ alerts: [alert("10049")] });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("IGNORE");
  });

  it("fails on an alert that is not accepted", () => {
    const result = run({ alerts: [alert("10049"), alert("10038")] });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("not accepted");
  });
});
