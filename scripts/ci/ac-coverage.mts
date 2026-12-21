// Links the acceptance criteria of the analyses (docs/analysis/*.md) to the test names.
//
// The analysis gives every acceptance criterion an id: a bullet that starts with `**US-06 AC-2:**`
// (an obsolete criterion: `**US-06 AC-2 (Vervallen 05/01/2027):**`) under a story heading such as
// `### US-06 Takenoverzicht en opvolging (Must)`. A story that no longer applies keeps its heading
// and gets the line `**Status:** Vervallen sinds 05/01/2027.` right below it. Numbers are never reused.
// A test that covers a criterion names it in its title: `test("US-06 AC-2: ...")` or in a `describe`.
//
// Rules (see `evaluate`): a Must criterion without a test fails, unless it is in the baseline
// (scripts/ci/ac-coverage-baseline.json, one issue per line). Should and Could are only reported.
// This file holds the logic; check-ac-coverage.mts is the command line.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

export type Priority = "Must" | "Should" | "Could";
const PRIORITIES: readonly Priority[] = ["Must", "Should", "Could"];

export interface Criterion {
  /** Canonical id, for example `US-06 AC-2`. */
  id: string;
  story: string;
  priority: Priority;
  /** Path of the analysis, relative to the root. */
  source: string;
}

export interface ParsedAnalysis {
  /** Criteria that apply today. */
  criteria: Criterion[];
  /** Ids of obsolete criteria (kept in the analysis, never reused). */
  obsolete: string[];
  problems: string[];
}

export interface BaselineEntry {
  id: string;
  issue: number;
  reason: string;
}

export function canonicalId(story: number | string, criterion: number | string): string {
  return `US-${String(Number(story)).padStart(2, "0")} AC-${Number(criterion)}`;
}

const STORY_HEADING = /^###\s+US-(\d+)\b(.*)$/;
const OTHER_HEADING = /^#{1,3}\s/;
const PRIORITY_IN_HEADING = /\((Must|Should|Could)\)/;
const STORY_STATUS = /^\*\*Status:\*\*\s*Vervallen\b(.*)$/;
const CRITERION = /^-\s+\*\*US-(\d+) AC-(\d+)(\s+\(Vervallen\b([^)]*)\))?:\*\*/;
const UNNUMBERED_CRITERION = /^-\s+\*\*Gegeven\*\*/;
const DUTCH_DATE = /\b\d{1,2}\/\d{1,2}\/\d{4}\b/;

/** Reads the user stories and acceptance criteria of one analysis. */
export function parseAnalysis(markdown: string, source: string): ParsedAnalysis {
  const result: ParsedAnalysis = { criteria: [], obsolete: [], problems: [] };
  const seen = new Set<string>();
  let story: { number: number; label: string; priority?: Priority; obsolete: boolean } | undefined;
  let criteriaInStory = 0;

  const closeStory = () => {
    if (story && !story.obsolete && criteriaInStory === 0) {
      result.problems.push(`${source}: US-${pad(story.number)} has no acceptance criteria`);
    }
    story = undefined;
  };

  for (const line of markdown.split(/\r?\n/)) {
    const heading = STORY_HEADING.exec(line);
    if (heading) {
      closeStory();
      const number = Number(heading[1]);
      const priority = PRIORITY_IN_HEADING.exec(heading[2] ?? "")?.[1] as Priority | undefined;
      story = { number, label: `US-${pad(number)}`, priority, obsolete: false };
      criteriaInStory = 0;
      if (!priority) {
        result.problems.push(
          `${source}: ${story.label} has no priority (Must, Should or Could) in its heading`,
        );
      }
      continue;
    }
    if (OTHER_HEADING.test(line)) {
      closeStory();
      continue;
    }
    if (!story) continue;

    const status = STORY_STATUS.exec(line);
    if (status) {
      story.obsolete = true;
      if (!DUTCH_DATE.test(status[1] ?? "")) {
        result.problems.push(`${source}: ${story.label} is Vervallen without a date (dd/mm/jjjj)`);
      }
      continue;
    }

    const criterion = CRITERION.exec(line);
    if (!criterion) {
      if (UNNUMBERED_CRITERION.test(line)) {
        result.problems.push(
          `${source}: a criterion of ${story.label} has no id; start the bullet with **${story.label} AC-<n>:**`,
        );
      }
      continue;
    }
    criteriaInStory += 1;
    const id = canonicalId(criterion[1] ?? "", criterion[2] ?? "");
    if (Number(criterion[1]) !== story.number) {
      result.problems.push(`${source}: ${id} stands under ${story.label}`);
      continue;
    }
    if (seen.has(id)) {
      result.problems.push(`${source}: ${id} is used twice (numbers are never reused)`);
      continue;
    }
    seen.add(id);
    const obsoleteCriterion = criterion[3] !== undefined;
    if (obsoleteCriterion && !DUTCH_DATE.test(criterion[4] ?? "")) {
      result.problems.push(`${source}: ${id} is Vervallen without a date (dd/mm/jjjj)`);
    }
    if (story.obsolete || obsoleteCriterion) {
      result.obsolete.push(id);
    } else if (story.priority) {
      result.criteria.push({ id, story: story.label, priority: story.priority, source });
    }
  }
  closeStory();
  return result;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

// Test functions of Vitest and Playwright. Everything else (`test.step`, `test.skip`, `test.fixme`,
// `it.todo`, `beforeEach`, ...) never counts as a test that covers a criterion.
const TEST_ROOTS = new Set(["it", "test", "describe", "suite"]);
const COUNTING_MODIFIERS = new Set([
  "each",
  "for",
  "describe",
  "only",
  "skipIf",
  "runIf",
  "concurrent",
  "sequential",
  "serial",
  "parallel",
]);

function calleeParts(node: ts.Expression): { root: string; modifiers: string[] } | undefined {
  const modifiers: string[] = [];
  let current: ts.Expression = node;
  for (;;) {
    if (ts.isCallExpression(current)) {
      current = current.expression; // it.each(table)(...) and it.skipIf(cond)(...)
    } else if (ts.isPropertyAccessExpression(current)) {
      modifiers.unshift(current.name.text);
      current = current.expression;
    } else if (ts.isIdentifier(current)) {
      return { root: current.text, modifiers };
    } else {
      return undefined;
    }
  }
}

function titleText(node: ts.Expression): string | undefined {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isTemplateExpression(node)) {
    return node.head.text + node.templateSpans.map((span) => span.literal.text).join("");
  }
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const left = titleText(node.left);
    const right = titleText(node.right);
    return left !== undefined && right !== undefined ? left + right : undefined;
  }
  return undefined;
}

const ID_IN_TITLE = /US-(\d+)\s+(AC-\d+(?:\s*[,/]\s*AC-\d+)*)/g;

/** The criterion ids that the titles of the tests (and describe blocks) in one file name. */
export function extractTestedIds(fileName: string, source: string): string[] {
  const kind = fileName.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, kind);
  const ids = new Set<string>();

  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && node.arguments.length > 0) {
      const parts = calleeParts(node.expression);
      const title = node.arguments[0] ? titleText(node.arguments[0]) : undefined;
      if (
        parts &&
        title !== undefined &&
        TEST_ROOTS.has(parts.root) &&
        parts.modifiers.every((m) => COUNTING_MODIFIERS.has(m))
      ) {
        for (const match of title.matchAll(ID_IN_TITLE)) {
          for (const criterion of (match[2] ?? "").matchAll(/AC-(\d+)/g)) {
            ids.add(canonicalId(match[1] ?? "", criterion[1] ?? ""));
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return [...ids];
}

export interface Evaluation {
  failures: string[];
  warnings: string[];
  perPriority: Record<Priority, { total: number; covered: number; uncovered: Criterion[] }>;
  baselined: string[];
}

export interface EvaluationInput {
  criteria: Criterion[];
  obsolete: string[];
  problems: string[];
  /** Criterion id to the test files that name it. */
  tested: Map<string, string[]>;
  baseline: BaselineEntry[];
}

export function evaluate(input: EvaluationInput): Evaluation {
  const failures = [...input.problems];
  const warnings: string[] = [];
  const known = new Map(input.criteria.map((c) => [c.id, c]));
  const obsolete = new Set(input.obsolete);
  const baselineById = new Map<string, BaselineEntry>();

  for (const entry of input.baseline) {
    const where = `baseline ${entry.id}`;
    if (!Number.isInteger(entry.issue) || entry.issue <= 0) {
      failures.push(`${where}: every line needs the number of an issue`);
    }
    if (!entry.reason || entry.reason.trim() === "") {
      failures.push(`${where}: every line needs a reason`);
    }
    if (baselineById.has(entry.id)) failures.push(`${where}: listed twice`);
    baselineById.set(entry.id, entry);
    const criterion = known.get(entry.id);
    if (!criterion) {
      failures.push(`${where}: this criterion does not exist (any more); remove the line`);
    } else if (criterion.priority !== "Must") {
      failures.push(`${where}: only Must criteria belong in the baseline`);
    } else if (input.tested.has(entry.id)) {
      failures.push(`${where}: now has a test; remove the line so the gap cannot come back`);
    }
  }

  for (const [id, files] of input.tested) {
    if (known.has(id)) continue;
    if (obsolete.has(id)) {
      warnings.push(`${id} is Vervallen but ${files.join(", ")} still names it`);
    } else {
      failures.push(`${files.join(", ")} names ${id}, which is not in any analysis (typo?)`);
    }
  }

  const emptyBucket = (): Evaluation["perPriority"][Priority] => ({
    total: 0,
    covered: 0,
    uncovered: [],
  });
  const perPriority: Evaluation["perPriority"] = {
    Must: emptyBucket(),
    Should: emptyBucket(),
    Could: emptyBucket(),
  };
  const baselined: string[] = [];

  for (const criterion of input.criteria) {
    const bucket = perPriority[criterion.priority];
    bucket.total += 1;
    if (input.tested.has(criterion.id)) {
      bucket.covered += 1;
      continue;
    }
    bucket.uncovered.push(criterion);
    if (criterion.priority !== "Must") continue;
    if (baselineById.has(criterion.id)) {
      baselined.push(criterion.id);
    } else {
      failures.push(
        `${criterion.id} (Must, ${criterion.source}) has no test; name it in a test title, for example test("${criterion.id}: ...")`,
      );
    }
  }
  return { failures, warnings, perPriority, baselined };
}

export function parseBaseline(json: string): BaselineEntry[] {
  const data: unknown = JSON.parse(json);
  const entries = (data as { entries?: unknown } | null)?.entries;
  if (!Array.isArray(entries)) throw new Error('the baseline needs an "entries" array');
  return entries.map((raw: unknown) => {
    const entry = (raw ?? {}) as Record<string, unknown>;
    const match = /^US-(\d+) AC-(\d+)$/.exec(String(entry.id ?? ""));
    return {
      id: match ? canonicalId(match[1] ?? "", match[2] ?? "") : String(entry.id ?? ""),
      issue: Number(entry.issue),
      reason: String(entry.reason ?? ""),
    };
  });
}

const SKIPPED_DIRECTORIES = new Set(["node_modules", ".next", "coverage", ".git"]);
const TEST_FILE = /\.(test|spec)\.(ts|tsx|mts)$/;

function listTestFiles(root: string): string[] {
  const found: string[] = [];
  const walk = (directory: string) => {
    for (const entry of readdirSync(path.join(root, directory), { withFileTypes: true })) {
      const relative = path.posix.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (!SKIPPED_DIRECTORIES.has(entry.name)) walk(relative);
      } else if (TEST_FILE.test(entry.name)) {
        found.push(relative);
      }
    }
  };
  for (const directory of ["src", "scripts", "e2e"]) {
    try {
      walk(directory);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return found.sort((a, b) => a.localeCompare(b));
}

export interface Options {
  analysisDirectory?: string;
  baselineFile?: string;
}

/** Reads the analyses, the tests and the baseline below `root`, and evaluates them. */
export function checkRepository(root: string, options: Options = {}): Evaluation {
  const analysisDirectory = options.analysisDirectory ?? "docs/analysis";
  const baselineFile = options.baselineFile ?? "scripts/ci/ac-coverage-baseline.json";

  const criteria: Criterion[] = [];
  const obsolete: string[] = [];
  const problems: string[] = [];
  const owner = new Map<string, string>();
  const analyses = readdirSync(path.join(root, analysisDirectory))
    .filter((name) => name.endsWith(".md"))
    .sort((a, b) => a.localeCompare(b));
  for (const name of analyses) {
    const source = path.posix.join(analysisDirectory, name);
    const parsed = parseAnalysis(readFileSync(path.join(root, source), "utf8"), source);
    problems.push(...parsed.problems);
    for (const id of [...parsed.criteria.map((c) => c.id), ...parsed.obsolete]) {
      const other = owner.get(id);
      if (other && other !== source) {
        problems.push(
          `${id} is used in ${other} and in ${source}; ids are unique over all analyses`,
        );
      }
      owner.set(id, source);
    }
    criteria.push(...parsed.criteria);
    obsolete.push(...parsed.obsolete);
  }

  const tested = new Map<string, string[]>();
  for (const file of listTestFiles(root)) {
    for (const id of extractTestedIds(file, readFileSync(path.join(root, file), "utf8"))) {
      tested.set(id, [...(tested.get(id) ?? []), file]);
    }
  }

  let baseline: BaselineEntry[] = [];
  try {
    baseline = parseBaseline(readFileSync(path.join(root, baselineFile), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      problems.push(`${baselineFile}: ${error instanceof Error ? error.message : "not readable"}`);
    }
  }
  return evaluate({ criteria, obsolete, problems, tested, baseline });
}

/** The text that the command prints. */
export function formatReport(result: Evaluation): string {
  const lines = ["Acceptance criteria and tests", ""];
  for (const priority of PRIORITIES) {
    const { total, covered, uncovered } = result.perPriority[priority];
    lines.push(`${priority}: ${covered} of ${total} have a test, ${uncovered.length} do not`);
  }
  if (result.baselined.length > 0) {
    lines.push(
      "",
      `In the baseline (known gaps, each with an issue): ${result.baselined.join(", ")}`,
    );
  }
  for (const priority of ["Should", "Could"] as const) {
    const { uncovered } = result.perPriority[priority];
    if (uncovered.length > 0) {
      lines.push("", `${priority} without a test (reported only):`);
      for (const criterion of uncovered) lines.push(`  ${criterion.id}`);
    }
  }
  if (result.warnings.length > 0) {
    lines.push("", "Warnings:");
    for (const warning of result.warnings) lines.push(`  ${warning}`);
  }
  if (result.failures.length > 0) {
    lines.push("", "FAILED:");
    for (const failure of result.failures) lines.push(`  ${failure}`);
  } else {
    lines.push("", "OK: every Must criterion has a test or a baseline line.");
  }
  return lines.join("\n");
}
