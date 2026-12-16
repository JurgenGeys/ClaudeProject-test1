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
  dir = mkdtempSync(path.join(tmpdir(), "check-findings-rules-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function run(ruleLine: string) {
  const alertsFile = path.join(dir, "alerts.json");
  const rulesFile = path.join(dir, "rules.tsv");
  writeFileSync(
    alertsFile,
    JSON.stringify({
      alerts: [
        {
          pluginId: "10055",
          alertRef: "10055-4",
          risk: "Medium",
          name: "CSP: script-src unsafe-inline",
          param: "content-security-policy",
          url: `${site}/login`,
        },
      ],
    }),
  );
  writeFileSync(rulesFile, `${ruleLine}\n`);
  return spawnSync("bash", [script, alertsFile, rulesFile, site], { encoding: "utf8" });
}

describe("check-findings.sh: anchored selectors", () => {
  it.each([["name=^CSP: script-src unsafe-inline$"], ["alertRef=^10055-4$"]])(
    "accepts an anchored selector (%s)",
    (selector) => {
      const result = run(`10055\tINFO\t${selector}\tmotivation`);
      expect(result.status).toBe(0);
    },
  );

  it.each([
    ["name=CSP: script-src unsafe-inline"],
    ["name=^CSP: script-src unsafe-inline"],
    ["name=CSP: script-src unsafe-inline$"],
    ["alertRef=10055-4"],
    ["alertRef=^10055-4\\$"],
  ])("rejects an unanchored selector (%s)", (selector) => {
    const result = run(`10055\tINFO\t${selector}\tmotivation`);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("must be anchored");
  });

  it("keeps the looser format of the param or address selector", () => {
    const result = run("10055\tINFO\tcontent-security-policy\tmotivation");
    expect(result.status).toBe(0);
  });
});
