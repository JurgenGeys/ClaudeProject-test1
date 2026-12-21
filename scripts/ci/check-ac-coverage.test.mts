// @vitest-environment node
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  checkRepository,
  evaluate,
  extractTestedIds,
  formatReport,
  parseAnalysis,
  parseBaseline,
  type Criterion,
} from "./ac-coverage.mts";

const script = path.join(path.dirname(new URL(import.meta.url).pathname), "check-ac-coverage.mts");

const analysis = `# Analysis

## 7. User stories

### US-01 Create (Must)

- **US-01 AC-1:** **Gegeven** a
  **Wanneer** b
  **Dan** c
- **US-01 AC-2:** **Gegeven** a
  **Wanneer** b
  **Dan** c

### US-02 Report (Should) _nieuw_

- **US-02 AC-1:** **Gegeven** a

### US-03 Old (Could)

**Status:** Vervallen sinds 05/01/2027.

- **US-03 AC-1:** **Gegeven** a

### US-04 Partly old (Must)

- **US-04 AC-1 (Vervallen 05/01/2027):** **Gegeven** a
- **US-04 AC-2:** **Gegeven** a

## 8. Data

- **Gegeven** text outside a story is not a criterion
`;

describe("parseAnalysis", () => {
  it("reads the criteria with their story and priority", () => {
    const parsed = parseAnalysis(analysis, "docs/analysis/x.md");
    expect(parsed.problems).toEqual([]);
    expect(parsed.criteria.map((c) => [c.id, c.priority])).toEqual([
      ["US-01 AC-1", "Must"],
      ["US-01 AC-2", "Must"],
      ["US-02 AC-1", "Should"],
      ["US-04 AC-2", "Must"],
    ]);
  });

  it("keeps obsolete stories and criteria apart, so they never count as a gap", () => {
    expect(parseAnalysis(analysis, "x.md").obsolete).toEqual(["US-03 AC-1", "US-04 AC-1"]);
  });

  it("reports a criterion without an id", () => {
    const parsed = parseAnalysis("### US-01 A (Must)\n\n- **Gegeven** a\n", "x.md");
    expect(parsed.problems.join("\n")).toContain("has no id");
  });

  it("reports a story without a priority, and a story without criteria", () => {
    const parsed = parseAnalysis("### US-01 A\n\ntext\n", "x.md");
    expect(parsed.problems).toEqual([
      "x.md: US-01 has no priority (Must, Should or Could) in its heading",
      "x.md: US-01 has no acceptance criteria",
    ]);
  });

  it("reports a reused number and an id under the wrong story", () => {
    const parsed = parseAnalysis(
      "### US-01 A (Must)\n\n- **US-01 AC-1:** **Gegeven** a\n- **US-01 AC-1:** **Gegeven** b\n- **US-02 AC-1:** **Gegeven** c\n",
      "x.md",
    );
    expect(parsed.problems.join("\n")).toContain("US-01 AC-1 is used twice");
    expect(parsed.problems.join("\n")).toContain("US-02 AC-1 stands under US-01");
  });

  it("reads the priority as the first word between the brackets", () => {
    const parsed = parseAnalysis(
      "### US-01 A (Should, enkel als V41 = ja)\n\n- **US-01 AC-1:** **Gegeven** a\n\n### US-02 B (Must, optie A)\n\n- **US-02 AC-1:** **Gegeven** a\n",
      "x.md",
    );
    expect(parsed.problems).toEqual([]);
    expect(parsed.criteria.map((c) => c.priority)).toEqual(["Should", "Must"]);
  });

  it.each([
    ["a colon outside the stars", "- **US-01 AC-2**: **Gegeven** a"],
    ["no colon", "- **US-01 AC-2** **Gegeven** a"],
    ["a lowercase mark", "- **US-01 AC-2 (vervallen 05/01/2027):** **Gegeven** a"],
    ["no bold", "- US-01 AC-2: **Gegeven** a"],
    ["a space missing", "- **US-01 AC-2(Vervallen 05/01/2027):** **Gegeven** a"],
  ])("reports a bullet that looks like a criterion but is malformed: %s", (_name, bullet) => {
    const parsed = parseAnalysis(
      `### US-01 A (Must)\n\n- **US-01 AC-1:** **Gegeven** a\n${bullet}\n`,
      "x.md",
    );
    expect(parsed.problems).toHaveLength(1);
    expect(parsed.problems[0]).toContain("does not match the format");
    expect(parsed.criteria.map((c) => c.id)).toEqual(["US-01 AC-1"]);
  });

  it("reports a status line that stands after the criteria, instead of ignoring it", () => {
    const parsed = parseAnalysis(
      "### US-01 A (Must)\n\n- **US-01 AC-1:** **Gegeven** a\n\n**Status:** Vervallen sinds 05/01/2027.\n",
      "x.md",
    );
    expect(parsed.problems.join("\n")).toContain("must stand right under its heading");
    expect(parsed.obsolete).toEqual([]);
    expect(parsed.criteria.map((c) => c.id)).toEqual(["US-01 AC-1"]);
  });

  it("reports an unknown status", () => {
    const parsed = parseAnalysis(
      "### US-01 A (Must)\n\n**Status:** Klaar.\n\n- **US-01 AC-1:** a\n",
      "x.md",
    );
    expect(parsed.problems.join("\n")).toContain('unknown status "Klaar"');
  });

  it("puts the criteria of a Gepland story in the planned list, not in the checked list", () => {
    const parsed = parseAnalysis(
      "### US-05 New (Must)\n\n**Status:** Gepland (issue #231).\n\n- **US-05 AC-1:** **Gegeven** a\n",
      "x.md",
    );
    expect(parsed.problems).toEqual([]);
    expect(parsed.criteria).toEqual([]);
    expect(parsed.planned.map((c) => c.id)).toEqual(["US-05 AC-1"]);
  });

  it("puts a single Gepland criterion in the planned list and keeps the others checked", () => {
    const parsed = parseAnalysis(
      "### US-01 A (Must)\n\n- **US-01 AC-1:** **Gegeven** a\n- **US-01 AC-2 (Gepland #231):** **Gegeven** b\n",
      "x.md",
    );
    expect(parsed.problems).toEqual([]);
    expect(parsed.criteria.map((c) => c.id)).toEqual(["US-01 AC-1"]);
    expect(parsed.planned.map((c) => c.id)).toEqual(["US-01 AC-2"]);
  });

  it("wants an issue with Gepland, on a story and on a criterion", () => {
    const story = parseAnalysis(
      "### US-01 A (Must)\n\n**Status:** Gepland.\n\n- **US-01 AC-1:** a\n",
      "x.md",
    );
    expect(story.problems.join("\n")).toContain("Gepland without an issue");
    const criterion = parseAnalysis(
      "### US-01 A (Must)\n\n- **US-01 AC-1 (Gepland):** a\n",
      "x.md",
    );
    expect(criterion.problems.join("\n")).toContain("Gepland without an issue");
  });

  it("wants a date with Vervallen", () => {
    const story = parseAnalysis("### US-01 A (Must)\n\n**Status:** Vervallen.\n", "x.md");
    expect(story.problems.join("\n")).toContain("Vervallen without a date");
    const criterion = parseAnalysis(
      "### US-01 A (Must)\n\n- **US-01 AC-1 (Vervallen):** **Gegeven** a\n",
      "x.md",
    );
    expect(criterion.problems.join("\n")).toContain("Vervallen without a date");
  });
});

describe("extractTestedIds", () => {
  it("finds ids in the title of test, it and describe, also in Playwright's test.describe", () => {
    const source = `
      describe("US-01 AC-1: a", () => { it("x", () => {}); });
      test.describe("group", () => { test("US-02 AC-3: b", async () => {}); });
      it.each([[1]])("US-04 AC-2 case %s", () => {});
      test(\`US-05 AC-1 with \${name}\`, () => {});
    `;
    expect(extractTestedIds("a.test.ts", source).sort()).toEqual([
      "US-01 AC-1",
      "US-02 AC-3",
      "US-04 AC-2",
      "US-05 AC-1",
    ]);
  });

  it("reads several criteria and several stories in one title, in any digit style", () => {
    const ids = extractTestedIds("a.test.ts", `it("US-1 AC-1, AC-2: x, US-07 AC-3", () => {});`);
    expect(ids.sort()).toEqual(["US-01 AC-1", "US-01 AC-2", "US-07 AC-3"]);
  });

  it("does not count skipped, todo or fixme tests, nor steps", () => {
    const source = `
      it.skip("US-01 AC-1", () => {});
      it.todo("US-01 AC-2");
      test.fixme("US-01 AC-3", () => {});
      test.skip(true, "US-01 AC-4");
      test("outer", async () => { await test.step("US-01 AC-5", async () => {}); });
    `;
    expect(extractTestedIds("a.spec.ts", source)).toEqual([]);
  });

  it("does not count tests inside a skipped group", () => {
    const source = `
      describe.skip("group one", () => { it("US-01 AC-1", () => {}); });
      test.describe.skip("group two", () => { test("US-01 AC-2", async () => {}); });
      test.describe.fixme("group three", () => { test("US-01 AC-3", async () => {}); });
      describe.skip("US-01 AC-4", () => {});
      describe("group four", () => { describe.skip("inner", () => { it("US-01 AC-5", () => {}); }); });
      describe("live group", () => { it("US-01 AC-6", () => {}); });
    `;
    expect(extractTestedIds("a.test.ts", source)).toEqual(["US-01 AC-6"]);
  });

  it("does not count a test that skips itself in its body", () => {
    const source = `
      test("US-01 AC-1", async () => { test.skip(); });
      test("US-01 AC-2", async () => { test.skip(true, "later"); });
      test("US-01 AC-3", async () => { await test.step("s", async () => { test.fixme(); }); });
      test.describe("group", () => { test.skip(); test("US-01 AC-4", async () => {}); });
    `;
    expect(extractTestedIds("a.spec.ts", source)).toEqual([]);
  });

  it("counts a test that only skips on a condition, as the specs do on the desktop project", () => {
    const source = `
      test.beforeEach(({ isMobile }) => { test.skip(!isMobile, "phone only"); });
      test("US-01 AC-1", async ({ isMobile }) => { test.skip(isMobile, "desktop only"); });
      test.describe("group", () => { test("US-01 AC-2", async () => { test.skip(false, "never"); }); });
    `;
    expect(extractTestedIds("a.spec.ts", source).sort()).toEqual(["US-01 AC-1", "US-01 AC-2"]);
  });

  it("does not let a skipping test hide the next test in the same group", () => {
    const source = `
      describe("group", () => {
        test("US-01 AC-1", async () => { test.skip(); });
        test("US-01 AC-2", async () => {});
      });
    `;
    expect(extractTestedIds("a.spec.ts", source)).toEqual(["US-01 AC-2"]);
  });

  it("counts a conditionally skipped test, which runs where its condition allows", () => {
    expect(extractTestedIds("a.test.ts", `it.skipIf(false)("US-01 AC-1", () => {});`)).toEqual([
      "US-01 AC-1",
    ]);
  });

  it("does not count comments, other strings or other functions", () => {
    const source = `
      // test("US-01 AC-1", () => {});
      const name = "US-01 AC-2";
      expect("US-01 AC-3").toBe("US-01 AC-3");
      render("US-01 AC-4");
    `;
    expect(extractTestedIds("a.test.ts", source)).toEqual([]);
  });

  it("reads tsx files", () => {
    expect(
      extractTestedIds("a.test.tsx", `it("US-01 AC-1", () => { render(<p>x</p>); });`),
    ).toEqual(["US-01 AC-1"]);
  });
});

const criterion = (id: string, priority: Criterion["priority"]): Criterion => ({
  id,
  story: id.split(" ")[0] ?? "",
  priority,
  source: "docs/analysis/x.md",
});

const input = (overrides: Partial<Parameters<typeof evaluate>[0]> = {}) => ({
  criteria: [criterion("US-01 AC-1", "Must"), criterion("US-02 AC-1", "Should")],
  obsolete: [],
  problems: [],
  tested: new Map<string, string[]>(),
  baseline: [],
  ...overrides,
});

describe("evaluate", () => {
  it("fails for a Must criterion without a test", () => {
    const result = evaluate(input());
    expect(result.failures).toHaveLength(1);
    expect(result.failures[0]).toContain("US-01 AC-1 (Must");
  });

  it("only reports a Should or Could criterion without a test", () => {
    const result = evaluate(input({ tested: new Map([["US-01 AC-1", ["a.test.ts"]]]) }));
    expect(result.failures).toEqual([]);
    expect(result.perPriority.Should.uncovered.map((c) => c.id)).toEqual(["US-02 AC-1"]);
    expect(result.perPriority.Must).toMatchObject({ total: 1, covered: 1 });
  });

  it("accepts a known gap that is in the baseline with an issue", () => {
    const result = evaluate(
      input({ baseline: [{ id: "US-01 AC-1", issue: 12, reason: "no test yet" }] }),
    );
    expect(result.failures).toEqual([]);
    expect(result.baselined).toEqual(["US-01 AC-1"]);
  });

  it("fails when a baseline line has a test now, so the baseline can only shrink", () => {
    const result = evaluate(
      input({
        tested: new Map([["US-01 AC-1", ["a.test.ts"]]]),
        baseline: [{ id: "US-01 AC-1", issue: 12, reason: "r" }],
      }),
    );
    expect(result.failures.join("\n")).toContain("remove the line");
  });

  it("fails for a baseline line without an issue or a reason", () => {
    const result = evaluate(
      input({ baseline: [{ id: "US-01 AC-1", issue: Number.NaN, reason: " " }] }),
    );
    expect(result.failures.join("\n")).toContain("number of an issue");
    expect(result.failures.join("\n")).toContain("needs a reason");
  });

  it("fails for a baseline line of an unknown or a non-Must criterion", () => {
    const result = evaluate(
      input({
        tested: new Map([["US-01 AC-1", ["a.test.ts"]]]),
        baseline: [
          { id: "US-09 AC-9", issue: 1, reason: "r" },
          { id: "US-02 AC-1", issue: 1, reason: "r" },
        ],
      }),
    );
    expect(result.failures.join("\n")).toContain("does not exist");
    expect(result.failures.join("\n")).toContain("only Must criteria");
  });

  it("fails for a test that names a criterion that does not exist", () => {
    const result = evaluate(
      input({
        tested: new Map([
          ["US-01 AC-1", ["a.test.ts"]],
          ["US-01 AC-7", ["b.test.ts"]],
        ]),
      }),
    );
    expect(result.failures).toEqual([
      "b.test.ts names US-01 AC-7, which is not in any analysis (typo?)",
    ]);
  });

  it("only warns for a test that names an obsolete criterion", () => {
    const result = evaluate(
      input({
        obsolete: ["US-05 AC-1"],
        tested: new Map([
          ["US-01 AC-1", ["a.test.ts"]],
          ["US-05 AC-1", ["b.test.ts"]],
        ]),
      }),
    );
    expect(result.failures).toEqual([]);
    expect(result.warnings).toHaveLength(1);
  });

  it("reports a planned criterion but does not fail for it", () => {
    const result = evaluate(
      input({
        tested: new Map([["US-01 AC-1", ["a.test.ts"]]]),
        planned: [criterion("US-05 AC-1", "Must")],
      }),
    );
    expect(result.failures).toEqual([]);
    expect(result.planned.map((c) => c.id)).toEqual(["US-05 AC-1"]);
    expect(formatReport(result)).toContain("Gepland (approved, not built yet; not checked): 1");
  });

  it("fails for a test that names a planned criterion and says to remove Gepland", () => {
    const result = evaluate(
      input({
        tested: new Map([
          ["US-01 AC-1", ["a.test.ts"]],
          ["US-05 AC-1", ["b.test.ts"]],
        ]),
        planned: [criterion("US-05 AC-1", "Must")],
      }),
    );
    expect(result.failures).toHaveLength(1);
    expect(result.failures[0]).toContain("verwijder (Gepland)");
    expect(result.failures[0]).toContain("b.test.ts");
  });

  it("does not accept a baseline line for a planned criterion", () => {
    const result = evaluate(
      input({
        tested: new Map([["US-01 AC-1", ["a.test.ts"]]]),
        planned: [criterion("US-05 AC-1", "Must")],
        baseline: [{ id: "US-05 AC-1", issue: 3, reason: "r" }],
      }),
    );
    expect(result.failures.join("\n")).toContain("is Gepland");
  });

  it("checks what is not marked: an unmarked Must criterion of a new analysis still fails", () => {
    const result = evaluate(
      input({
        criteria: [criterion("US-01 AC-1", "Must")],
        planned: [criterion("US-05 AC-1", "Must")],
      }),
    );
    expect(result.failures).toHaveLength(1);
    expect(result.failures[0]).toContain("US-01 AC-1");
  });

  it("passes on the problems of the analysis", () => {
    const result = evaluate(
      input({ tested: new Map([["US-01 AC-1", ["a.test.ts"]]]), problems: ["x.md: broken"] }),
    );
    expect(result.failures).toEqual(["x.md: broken"]);
  });
});

describe("parseBaseline", () => {
  it("reads the entries and normalises the id", () => {
    const entries = parseBaseline(
      JSON.stringify({ entries: [{ id: "US-3 AC-4", issue: 230, reason: "r" }] }),
    );
    expect(entries).toEqual([{ id: "US-03 AC-4", issue: 230, reason: "r" }]);
  });

  it("refuses a file without entries", () => {
    expect(() => parseBaseline("{}")).toThrow("entries");
  });
});

describe("formatReport", () => {
  it("shows the numbers per priority and the verdict", () => {
    const text = formatReport(evaluate(input()));
    expect(text).toContain("Must: 0 of 1 have a test");
    expect(text).toContain("FAILED:");
    expect(text).toContain("US-02 AC-1");
  });
});

describe("the command on a repository", () => {
  let root: string;
  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "ac-coverage-"));
    mkdirSync(path.join(root, "docs/analysis"), { recursive: true });
    mkdirSync(path.join(root, "src"), { recursive: true });
    writeFileSync(path.join(root, "docs/analysis/x.md"), analysis);
  });
  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  const run = () => spawnSync("node", [script, "--root", root], { encoding: "utf8" });

  it("fails with exit code 1 when a Must criterion has no test", () => {
    const result = run();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("US-01 AC-1 (Must");
  });

  it("passes when every Must criterion is named in a test", () => {
    writeFileSync(
      path.join(root, "src/a.test.ts"),
      `it("US-01 AC-1, AC-2", () => {}); it("US-04 AC-2", () => {});`,
    );
    const result = run();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("OK:");
    expect(result.stdout).toContain("Should without a test");
  });

  it("passes for a Gepland story without tests, and fails when a test names it", () => {
    writeFileSync(
      path.join(root, "docs/analysis/y.md"),
      "### US-09 Later (Must)\n\n**Status:** Gepland (issue #231).\n\n- **US-09 AC-1:** **Gegeven** a\n",
    );
    writeFileSync(
      path.join(root, "src/a.test.ts"),
      `it("US-01 AC-1, AC-2", () => {}); it("US-04 AC-2", () => {});`,
    );
    const planned = run();
    expect(planned.status).toBe(0);
    expect(planned.stdout).toContain("US-09 AC-1 (Must)");
    writeFileSync(path.join(root, "src/b.test.ts"), `it("US-09 AC-1: built", () => {});`);
    const built = run();
    expect(built.status).toBe(1);
    expect(built.stdout).toContain("verwijder (Gepland)");
  });

  it("fails for a malformed criterion in an analysis", () => {
    writeFileSync(
      path.join(root, "src/a.test.ts"),
      `it("US-01 AC-1, AC-2", () => {}); it("US-04 AC-2", () => {});`,
    );
    writeFileSync(
      path.join(root, "docs/analysis/y.md"),
      "### US-09 Later (Must)\n\n- **US-09 AC-1**: **Gegeven** a\n",
    );
    const result = run();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("does not match the format");
  });

  it("finds tests in the e2e directory as well", () => {
    mkdirSync(path.join(root, "e2e"));
    writeFileSync(
      path.join(root, "e2e/a.spec.ts"),
      `test("US-01 AC-1, AC-2", async () => {}); test("US-04 AC-2", async () => {});`,
    );
    expect(checkRepository(root).failures).toEqual([]);
  });

  it("fails when the baseline is not valid JSON", () => {
    writeFileSync(path.join(root, "src/a.test.ts"), `it("US-01 AC-1, AC-2", () => {});`);
    mkdirSync(path.join(root, "scripts/ci"), { recursive: true });
    writeFileSync(path.join(root, "scripts/ci/ac-coverage-baseline.json"), "{ nope");
    expect(run().status).toBe(1);
  });
});

describe("the real repository", () => {
  it("has a test or a baseline line for every Must criterion", () => {
    const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
    expect(checkRepository(root).failures).toEqual([]);
  });
});
