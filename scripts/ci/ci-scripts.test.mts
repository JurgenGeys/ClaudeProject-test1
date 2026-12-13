// @vitest-environment node
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const scriptsDir = path.dirname(new URL(import.meta.url).pathname);
const which = (name: string) =>
  execFileSync("bash", ["-c", `command -v ${name}`], { encoding: "utf8" }).trim();
const bashPath = which("bash");

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "ci-scripts-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

// Environment without the git variables that a surrounding git command (hook, worktree) may set.
function cleanEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, ...extra };
  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) delete env[key];
  return env;
}

describe("start-supabase.sh", () => {
  // PATH holds only fake commands and the few real tools the script needs, so the real docker,
  // sudo and sysctl can never be reached.
  function setup(opts: { okFrom: number; sudo: boolean; hangFirst?: boolean }) {
    const bin = path.join(dir, "bin");
    mkdirSync(bin);
    const fake = (name: string, body: string) => {
      writeFileSync(path.join(bin, name), `#!${bashPath}\n${body}\n`);
      chmodSync(path.join(bin, name), 0o755);
    };
    for (const tool of ["tail", "sleep", "cat", "timeout", "grep"])
      symlinkSync(which(tool), path.join(bin, tool));
    fake(
      "supabase",
      `n=$(cat "$DIR/count" 2>/dev/null || echo 0)
case "$1" in
  start) n=$((n+1)); echo $n > "$DIR/count"; echo "start attempt $n"
    echo "Publishable key: sb_publishable_SECRETVALUE"; echo "| Publishable | sb_publishable_ROWVALUE |"; echo "| Legacy | eyJROWJWT |"; echo "DB URL: postgresql://postgres:postgres@127.0.0.1:54322/postgres"
    [ -n "$HANG_FIRST" ] && [ "$n" -eq 1 ] && exec sleep 30
    [ "$n" -ge "$OK_FROM" ] ;;
  stop) echo "supabase $*" >> "$DIR/calls" ;;
esac`,
    );
    fake("true", "exit 0");
    fake("docker", `echo "docker $*" >> "$DIR/calls"; echo "fake-container Up"`);
    fake("sudo", opts.sudo ? `[ "$1" = "-n" ] && shift; exec "$@"` : "exit 1");
    fake(
      "sysctl",
      `if [ "$1" = "-n" ]; then cat "$DIR/reserved" 2>/dev/null; exit 0; fi
if [ "$1" = "-w" ]; then echo "\${2#*=}" > "$DIR/reserved"; fi
echo "sysctl $*" >> "$DIR/calls"; echo "net.ipv4.ip_local_port_range = 1 2"`,
    );
    fake("ss", `echo "ss $*" >> "$DIR/calls"; echo "LISTEN fake-socket"`);
    return spawnSync(bashPath, [path.join(scriptsDir, "start-supabase.sh")], {
      encoding: "utf8",
      env: {
        NODE_ENV: "test",
        PATH: bin,
        DIR: dir,
        OK_FROM: String(opts.okFrom),
        RUNNER_TEMP: dir,
        SUPABASE_RETRY_DELAY: "0",
        SUPABASE_START_TIMEOUT: opts.hangFirst ? "1" : "20",
        HANG_FIRST: opts.hangFirst ? "1" : "",
      },
    });
  }
  const attempts = () => Number(readFileSync(path.join(dir, "count"), "utf8"));
  const calls = () =>
    existsSync(path.join(dir, "calls")) ? readFileSync(path.join(dir, "calls"), "utf8") : "";

  it("starts once and reserves the ports when the first start works", () => {
    const result = setup({ okFrom: 1, sudo: true });
    expect(result.status).toBe(0);
    expect(attempts()).toBe(1);
    expect(calls()).toContain("ip_local_reserved_ports=54320-54329");
    expect(calls()).not.toContain("network prune");
    expect(result.stdout).toContain("Reserved ports: 54320-54329");
    expect(result.stdout).toMatch(/attempt 1 took \d+ s/);
  });

  it("never prints keys or credentials from the start output", () => {
    for (const okFrom of [1, 2, 99]) {
      const result = setup({ okFrom, sudo: true });
      expect(result.stdout + result.stderr).not.toMatch(
        /SECRETVALUE|ROWVALUE|ROWJWT|postgres:postgres/,
      );
      expect(result.stdout).toContain("start attempt");
      rmSync(dir, { recursive: true, force: true });
      dir = mkdtempSync(path.join(tmpdir(), "ci-scripts-"));
    }
  });

  it("treats a hanging start as a failed attempt and retries", () => {
    const result = setup({ okFrom: 2, sudo: true, hangFirst: true });
    expect(result.status).toBe(0);
    expect(attempts()).toBe(2);
    expect(result.stdout).toContain("timed out");
    expect(result.stdout).toContain("exit code 124");
    expect(calls()).toContain("network prune");
  });

  it("cleans up, logs a diagnosis and retries exactly once", () => {
    const result = setup({ okFrom: 2, sudo: true });
    expect(result.status).toBe(0);
    expect(attempts()).toBe(2);
    const log = calls();
    expect(log).toContain("supabase stop --no-backup");
    expect(log).toContain("docker network prune");
    expect(log).toContain("ss -Htanp");
    expect(log).toContain("docker ps -a");
    expect(result.stdout).toContain("fake-socket");
    expect(result.stdout).toContain("fake-container");
    expect(result.stdout).toContain("ip_local_port_range");
  });

  it("fails with the log after a second failure and does not retry again", () => {
    const result = setup({ okFrom: 99, sudo: true });
    expect(result.status).toBe(1);
    expect(attempts()).toBe(2);
    expect(result.stdout).toContain("start attempt 2");
    expect(result.stdout).toContain("failed twice");
  });

  it("carries on with a notice when there is no passwordless sudo", () => {
    const result = setup({ okFrom: 1, sudo: false });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("No passwordless sudo");
    expect(calls()).not.toContain("ip_local_reserved_ports");
  });
});

describe("dast-relevant.sh", () => {
  const git = (...args: string[]) => {
    const result = spawnSync("git", args, { cwd: dir, encoding: "utf8", env: cleanEnv() });
    expect(result.status, `git ${args.join(" ")}: ${result.stderr}`).toBe(0);
    return result.stdout.trim();
  };
  function commit(files: Record<string, string>) {
    for (const [file, content] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      writeFileSync(path.join(dir, file), content);
    }
    git("add", "-A");
    git("-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-q", "-m", "c");
    return git("rev-parse", "HEAD");
  }
  function setup() {
    git("init", "-q", "-b", "main");
    return commit({
      "README.md": "a",
      "src/app/page.tsx": "page",
      "docs/page.md": "x",
    });
  }
  function decide(event: string, base: string, extra: Record<string, string> = {}) {
    const result = spawnSync(bashPath, [path.join(scriptsDir, "dast-relevant.sh"), event, base], {
      cwd: dir,
      encoding: "utf8",
      env: cleanEnv({ GITHUB_OUTPUT: "", GITHUB_STEP_SUMMARY: "", ...extra }),
    });
    expect(result.status).toBe(0);
    return result.stdout;
  }

  it.each([
    "src/app/page.tsx",
    "src/notes.md",
    "e2e/readme.md",
    "supabase/config.toml",
    "drizzle/0001.sql",
    "zap/browse.spec.ts",
    ".zap/rules.tsv",
    "e2e/support/auth.ts",
    "package.json",
    "pnpm-lock.yaml",
    "next.config.ts",
    "tsconfig.json",
    "pnpm-workspace.yaml",
    "public/x",
    "public/notes.md",
    ".npmrc",
    "drizzle.config.ts",
    ".github/workflows/dast.yml",
    ".github/workflows/ci.yml",
    "scripts/ci/start-supabase.sh",
  ])("scans a pull request that changes %s", (file) => {
    const base = setup();
    commit({ [file]: "changed" });
    const out = decide("pull_request", base);
    expect(out).toContain("scan=true");
    expect(out).toContain(path.basename(file));
  });

  it("skips when only docs and markdown changed, and says so with the file names", () => {
    const base = setup();
    commit({ "docs/x.md": "x", "README.md": "b", ".github/workflows/semgrep.yml": "x" });
    const out = decide("pull_request", base);
    expect(out).toContain("scan overgeslagen: geen relevante wijzigingen");
    expect(out).toContain("docs/x.md");
    expect(out).toContain("README.md");
    expect(out).toContain("scan=false");
  });

  it("skips for the other certainly irrelevant paths", () => {
    const base = setup();
    commit({
      ".claude/agents/a.md": "x",
      "AGENTS.md": "x",
      "CLAUDE.md": "x",
      LICENSE: "x",
      ".github/ISSUE_TEMPLATE/bug.yml": "x",
    });
    expect(decide("pull_request", base)).toContain("scan=false");
  });

  it("scans as soon as one relevant file is among irrelevant ones", () => {
    const base = setup();
    commit({ "docs/x.md": "x", "tsconfig.json": "{}" });
    expect(decide("pull_request", base)).toContain("scan=true");
  });

  it("scans when a file moves out of src (rename)", () => {
    const base = setup();
    mkdirSync(path.join(dir, "docs"), { recursive: true });
    git("mv", "src/app/page.tsx", "docs/page.tsx");
    git("-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-q", "-m", "mv");
    const out = decide("pull_request", base);
    expect(out).toContain("scan=true");
    expect(out).toContain("src/app/page.tsx");
  });

  it("scans for a non-ASCII path", () => {
    const base = setup();
    commit({ "src/app/café/page.tsx": "x" });
    const out = decide("pull_request", base);
    expect(out).toContain("scan=true");
    expect(out).toContain("caf");
  });

  it("prints hostile file names safely and writes the summary", () => {
    const base = setup();
    commit({ "docs/::error::boom.md": "x" });
    const summary = path.join(dir, "summary.md");
    const out = decide("pull_request", base, { GITHUB_STEP_SUMMARY: summary });
    expect(out).not.toMatch(/^::/m);
    expect(out).toContain("scan=false");
    expect(readFileSync(summary, "utf8")).toContain(
      "scan overgeslagen: geen relevante wijzigingen",
    );
  });

  it("scans when the base is empty or unknown", () => {
    setup();
    expect(decide("pull_request", "")).toContain("scan=true");
    expect(decide("pull_request", "0000000000000000000000000000000000000000")).toContain(
      "scan=true",
    );
    expect(decide("pull_request", "not-a-commit")).toContain("scan=true");
  });

  it("only looks at the changes of the pull request when the base moved on (three dots)", () => {
    const fork = setup();
    git("checkout", "-q", "-b", "feature");
    commit({ "docs/feature.md": "x" });
    git("checkout", "-q", "main");
    const movedBase = commit({ "src/app/other.tsx": "main moved on" });
    git("checkout", "-q", "feature");
    expect(fork).not.toBe(movedBase);
    expect(decide("pull_request", movedBase)).toContain("scan=false");
  });

  it.each(["push", "schedule", "workflow_dispatch"])("always scans on %s", (event) => {
    const base = setup();
    commit({ "docs/only.md": "x" });
    expect(decide(event, base)).toContain("scan=true");
  });
});
