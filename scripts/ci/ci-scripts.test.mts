// @vitest-environment node
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const scriptsDir = path.dirname(new URL(import.meta.url).pathname);
let dir: string;

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "ci-scripts-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function run(script: string, args: string[], env: Record<string, string>, cwd = dir) {
  return spawnSync("bash", [path.join(scriptsDir, script), ...args], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, GITHUB_OUTPUT: "", ...env },
  });
}

describe("start-supabase.sh", () => {
  // A fake `supabase` that succeeds from start attempt number OK_FROM on.
  function fakeSupabase() {
    const bin = path.join(dir, "bin");
    mkdirSync(bin);
    const fake = path.join(bin, "supabase");
    writeFileSync(
      fake,
      `#!/usr/bin/env bash
n=$(cat "$DIR/count" 2>/dev/null || echo 0)
case "$1" in
  start) n=$((n+1)); echo $n > "$DIR/count"; echo "start attempt $n"; [ "$n" -ge "$OK_FROM" ] ;;
  stop) echo "$*" >> "$DIR/stops" ;;
esac
`,
    );
    chmodSync(fake, 0o755);
    return bin;
  }
  const attempts = () => Number(readFileSync(path.join(dir, "count"), "utf8"));
  const exec = (okFrom: number) =>
    run("start-supabase.sh", [], {
      PATH: `${fakeSupabase()}:${process.env.PATH}`,
      DIR: dir,
      OK_FROM: String(okFrom),
      RUNNER_TEMP: dir,
    });

  it("starts once when the first start works", () => {
    const result = exec(1);
    expect(result.status).toBe(0);
    expect(attempts()).toBe(1);
  });

  it("cleans up and retries exactly once after a failed start", () => {
    const result = exec(2);
    expect(result.status).toBe(0);
    expect(attempts()).toBe(2);
    expect(readFileSync(path.join(dir, "stops"), "utf8")).toContain("--no-backup");
  });

  it("fails with the log after a second failure and does not retry again", () => {
    const result = exec(99);
    expect(result.status).toBe(1);
    expect(attempts()).toBe(2);
    expect(result.stdout).toContain("start attempt 2");
  });
});

describe("dast-relevant.sh", () => {
  const git = (...args: string[]) =>
    spawnSync("git", args, { cwd: dir, encoding: "utf8", env: { ...process.env } });

  function commit(files: Record<string, string>) {
    for (const [file, content] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      writeFileSync(path.join(dir, file), content);
    }
    git("add", "-A");
    git("-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-q", "-m", "c");
    return git("rev-parse", "HEAD").stdout.trim();
  }
  function setup() {
    git("init", "-q");
    return commit({ "README.md": "a" });
  }
  const decide = (event: string, base: string) => run("dast-relevant.sh", [event, base], {}).stdout;

  it("scans when application code changes", () => {
    const base = setup();
    commit({ "src/app/page.tsx": "x" });
    expect(decide("pull_request", base)).toContain("scan=true");
  });

  it.each([
    "supabase/config.toml",
    "drizzle/0001.sql",
    "zap/browse.spec.ts",
    ".zap/rules.tsv",
    "e2e/support/auth.ts",
    "e2e/global-setup.ts",
    "package.json",
    "pnpm-lock.yaml",
    "next.config.ts",
    ".github/workflows/dast.yml",
    "scripts/ci/start-supabase.sh",
  ])("scans when %s changes (push)", (file) => {
    const base = setup();
    commit({ [file]: "x" });
    expect(decide("push", base)).toContain("scan=true");
  });

  it("skips with a clear message when nothing relevant changed", () => {
    const base = setup();
    commit({ "docs/notes.md": "x", "README.md": "b", ".github/workflows/ci.yml": "x" });
    const out = decide("pull_request", base);
    expect(out).toContain("geen relevante wijzigingen, scan overgeslagen");
    expect(out).toContain("scan=false");
  });

  it("always scans on schedule and manual runs", () => {
    setup();
    expect(decide("schedule", "")).toContain("scan=true");
    expect(decide("workflow_dispatch", "")).toContain("scan=true");
  });

  it("scans when the base commit is unknown (new branch or forced push)", () => {
    setup();
    expect(decide("push", "0000000000000000000000000000000000000000")).toContain("scan=true");
  });
});
