// Links the acceptance criteria of the analyses (docs/analysis/*.md) to the test names.
//
// Format of an analysis (the only format this script accepts; anything that looks like a criterion
// but does not match is an error, so criteria can never disappear silently):
//
//   ### US-06 Takenoverzicht en opvolging (Must)          the first word in the brackets is the priority
//   - **US-06 AC-2:** **Gegeven** ...                      an acceptance criterion with its id
//   - **US-06 AC-3 (Vervallen 05/01/2027):** ...           an obsolete criterion (date dd/mm/jjjj)
//   - **US-06 AC-4 (Gepland #231):** ...                   a criterion that is approved but not built yet
//
// A whole story can be marked with a line right under its heading:
//   **Status:** Vervallen sinds 05/01/2027.                the story no longer applies
//   **Status:** Gepland (issue #231).                      the story is approved but not built yet
//
// Numbers are never reused. Everything that is not marked is checked: a Must criterion needs a test
// that names its id in its title, `test("US-06 AC-2: ...")` or in a `describe`. A planned criterion is
// reported, does not fail the check, and must lose its mark in the pull request that builds it:
// a test that names a planned criterion fails the check. Should and Could are only reported.
// Known gaps live in scripts/ci/ac-coverage-baseline.json (one issue per line).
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
  /** Criteria that apply today and are built: these are checked. */
  criteria: Criterion[];
  /** Criteria that are approved but not built yet: reported, not checked. */
  planned: Criterion[];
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
  return `US-${pad(Number(story))} AC-${Number(criterion)}`;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

// ---------------------------------------------------------------------------------------------
// Reading an analysis
// ---------------------------------------------------------------------------------------------

const STORY_HEADING = /^###\s+US-(\d+)\b(.*)$/;
const OTHER_HEADING = /^#{1,3}\s/;
const PRIORITY_IN_HEADING = /\((Must|Should|Could)\b[^)]*\)/;
const STATUS_LINE = /^\*\*Status:\*\*\s*(\p{L}*)(.*)$/u;
// Anything that starts like a criterion; the strict form below must then match.
const LOOSE_CRITERION = /^-\s+[*_`\s]*US-\d+\s*AC-\d+/i;
const CRITERION = /^-\s+\*\*US-(\d+) AC-(\d+)(?: \((Vervallen|Gepland)\b([^)]*)\))?:\*\*/;
const UNNUMBERED_CRITERION = /^-\s+\*\*Gegeven\*\*/;
const DUTCH_DATE = /\b\d{1,2}\/\d{1,2}\/\d{4}\b/;
const ISSUE_REFERENCE = /#(\d+)/;

type StoryStatus = "active" | "obsolete" | "planned";

interface Story {
  number: number;
  label: string;
  priority?: Priority;
  status: StoryStatus;
  criteria: number;
}

interface ParseContext {
  source: string;
  result: ParsedAnalysis;
  seen: Set<string>;
  story?: Story;
}

/** Reads the user stories and acceptance criteria of one analysis. */
export function parseAnalysis(markdown: string, source: string): ParsedAnalysis {
  const context: ParseContext = {
    source,
    result: { criteria: [], planned: [], obsolete: [], problems: [] },
    seen: new Set(),
  };
  for (const line of markdown.split(/\r?\n/)) readLine(context, line);
  closeStory(context);
  return context.result;
}

function problem(context: ParseContext, text: string): void {
  context.result.problems.push(`${context.source}: ${text}`);
}

function readLine(context: ParseContext, line: string): void {
  const heading = STORY_HEADING.exec(line);
  if (heading) return openStory(context, Number(heading[1]), heading[2] ?? "");
  if (OTHER_HEADING.test(line)) return closeStory(context);
  if (!context.story) return;
  if (STATUS_LINE.test(line)) return readStatus(context, context.story, line);
  if (LOOSE_CRITERION.test(line)) return readCriterion(context, context.story, line);
  if (UNNUMBERED_CRITERION.test(line)) {
    problem(
      context,
      `a criterion of ${context.story.label} has no id; start the bullet with **${context.story.label} AC-<n>:**`,
    );
  }
}

function openStory(context: ParseContext, number: number, rest: string): void {
  closeStory(context);
  const priority = PRIORITY_IN_HEADING.exec(rest)?.[1] as Priority | undefined;
  const story: Story = {
    number,
    label: `US-${pad(number)}`,
    priority,
    status: "active",
    criteria: 0,
  };
  context.story = story;
  if (!priority) {
    problem(context, `${story.label} has no priority (Must, Should or Could) in its heading`);
  }
}

function closeStory(context: ParseContext): void {
  const story = context.story;
  if (story && story.status !== "obsolete" && story.criteria === 0) {
    problem(context, `${story.label} has no acceptance criteria`);
  }
  context.story = undefined;
}

function readStatus(context: ParseContext, story: Story, line: string): void {
  const match = STATUS_LINE.exec(line);
  const word = match?.[1] ?? "";
  const rest = match?.[2] ?? "";
  if (story.criteria > 0) {
    problem(
      context,
      `the status line of ${story.label} must stand right under its heading, before the criteria`,
    );
  } else if (word === "Vervallen") {
    story.status = "obsolete";
    if (!DUTCH_DATE.test(rest)) {
      problem(context, `${story.label} is Vervallen without a date (dd/mm/jjjj)`);
    }
  } else if (word === "Gepland") {
    story.status = "planned";
    if (!ISSUE_REFERENCE.test(rest)) {
      problem(context, `${story.label} is Gepland without an issue (#nn)`);
    }
  } else {
    problem(context, `${story.label}: unknown status "${word}" (use Vervallen or Gepland)`);
  }
}

function readCriterion(context: ParseContext, story: Story, line: string): void {
  const match = CRITERION.exec(line);
  if (!match) {
    problem(
      context,
      `"${line.slice(0, 60)}" looks like a criterion of ${story.label} but does not match the format **US-xx AC-n:** (or **US-xx AC-n (Vervallen dd/mm/jjjj):**, **US-xx AC-n (Gepland #nn):**)`,
    );
    return;
  }
  story.criteria += 1;
  const id = canonicalId(match[1] ?? "", match[2] ?? "");
  if (Number(match[1]) !== story.number) {
    problem(context, `${id} stands under ${story.label}`);
  } else if (context.seen.has(id)) {
    problem(context, `${id} is used twice (numbers are never reused)`);
  } else {
    context.seen.add(id);
    classifyCriterion(context, story, id, match[3], match[4] ?? "");
  }
}

function classifyCriterion(
  context: ParseContext,
  story: Story,
  id: string,
  mark: string | undefined,
  markRest: string,
): void {
  if (mark === "Vervallen" && !DUTCH_DATE.test(markRest)) {
    problem(context, `${id} is Vervallen without a date (dd/mm/jjjj)`);
  }
  if (mark === "Gepland" && !ISSUE_REFERENCE.test(markRest)) {
    problem(context, `${id} is Gepland without an issue (write (Gepland #nn))`);
  }
  if (story.status === "obsolete" || mark === "Vervallen") {
    context.result.obsolete.push(id);
    return;
  }
  if (!story.priority) return;
  const criterion: Criterion = {
    id,
    story: story.label,
    priority: story.priority,
    source: context.source,
  };
  const planned = story.status === "planned" || mark === "Gepland";
  (planned ? context.result.planned : context.result.criteria).push(criterion);
}

// ---------------------------------------------------------------------------------------------
// Reading the test names
// ---------------------------------------------------------------------------------------------

// Test functions of Vitest and Playwright. Everything else (`test.step`, `beforeEach`, `configure`, ...)
// is not a test and never covers a criterion.
const TEST_ROOTS = new Set(["it", "test", "describe", "suite"]);
const GROUP_ROOTS = new Set(["describe", "suite"]);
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
// A skipped test (or a test inside a skipped group) runs nowhere, so it covers nothing.
const SKIP_MODIFIERS = new Set(["skip", "fixme", "todo"]);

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

function isFunctionLike(node: ts.Node): node is ts.ArrowFunction | ts.FunctionExpression {
  return ts.isArrowFunction(node) || ts.isFunctionExpression(node);
}

function callbackOf(call: ts.CallExpression): ts.ArrowFunction | ts.FunctionExpression | undefined {
  return [...call.arguments].reverse().find(isFunctionLike);
}

/** `test.skip()` and `test.skip(true, ...)` (also `fixme`) skip the test or group they stand in. */
function isUnconditionalSkip(call: ts.CallExpression): boolean {
  const parts = calleeParts(call.expression);
  if (!parts || (parts.root !== "test" && parts.root !== "it")) return false;
  if (parts.modifiers.length !== 1 || !["skip", "fixme"].includes(parts.modifiers[0] ?? "")) {
    return false;
  }
  const first = call.arguments[0];
  return first === undefined || first.kind === ts.SyntaxKind.TrueKeyword;
}

/** Looks for an unconditional skip; a group only counts its own body, not the tests inside it. */
function containsUnconditionalSkip(body: ts.Node, intoFunctions: boolean): boolean {
  const search = (node: ts.Node): boolean => {
    if (ts.isCallExpression(node) && isUnconditionalSkip(node)) return true;
    if (!intoFunctions && isFunctionLike(node)) return false;
    return ts.forEachChild(node, search) === true;
  };
  return ts.forEachChild(body, search) === true;
}

const ID_IN_TITLE = /US-(\d+)\s+(AC-\d+(?:\s*[,/]\s*AC-\d+)*)/g;

function idsInTitle(title: string): string[] {
  const ids: string[] = [];
  for (const match of title.matchAll(ID_IN_TITLE)) {
    for (const criterion of (match[2] ?? "").matchAll(/AC-(\d+)/g)) {
      ids.push(canonicalId(match[1] ?? "", criterion[1] ?? ""));
    }
  }
  return ids;
}

/** Handles one call; returns whether everything inside it is skipped. */
function readTestCall(call: ts.CallExpression, skipped: boolean, ids: Set<string>): boolean {
  const parts = calleeParts(call.expression);
  if (!parts || !TEST_ROOTS.has(parts.root)) return skipped;
  const known = parts.modifiers.every((m) => COUNTING_MODIFIERS.has(m) || SKIP_MODIFIERS.has(m));
  if (!known) return skipped;

  const isGroup = GROUP_ROOTS.has(parts.root) || parts.modifiers.includes("describe");
  const callback = callbackOf(call);
  const blocked =
    skipped ||
    parts.modifiers.some((m) => SKIP_MODIFIERS.has(m)) ||
    (callback !== undefined && containsUnconditionalSkip(callback, !isGroup));
  const title = call.arguments[0] ? titleText(call.arguments[0]) : undefined;
  if (!blocked && title !== undefined) {
    for (const id of idsInTitle(title)) ids.add(id);
  }
  return blocked;
}

/** The criterion ids that the titles of the tests (and describe blocks) in one file name. */
export function extractTestedIds(fileName: string, source: string): string[] {
  const kind = fileName.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, kind);
  const ids = new Set<string>();
  const visit = (node: ts.Node, skipped: boolean) => {
    const inside = ts.isCallExpression(node) ? readTestCall(node, skipped, ids) : skipped;
    ts.forEachChild(node, (child) => visit(child, inside));
  };
  visit(file, false);
  return [...ids];
}

// ---------------------------------------------------------------------------------------------
// Judging the result
// ---------------------------------------------------------------------------------------------

type Bucket = { total: number; covered: number; uncovered: Criterion[] };

export interface Evaluation {
  failures: string[];
  warnings: string[];
  perPriority: Record<Priority, Bucket>;
  baselined: string[];
  planned: Criterion[];
}

export interface EvaluationInput {
  criteria: Criterion[];
  planned?: Criterion[];
  obsolete: string[];
  problems: string[];
  /** Criterion id to the test files that name it. */
  tested: Map<string, string[]>;
  baseline: BaselineEntry[];
}

export function evaluate(input: EvaluationInput): Evaluation {
  const failures = [...input.problems];
  const warnings: string[] = [];
  const planned = input.planned ?? [];
  const known = new Map(input.criteria.map((c) => [c.id, c]));
  const plannedIds = new Set(planned.map((c) => c.id));
  const baselineIds = checkBaseline(input, known, plannedIds, failures);
  checkNamedIds(input, known, plannedIds, failures, warnings);
  const { perPriority, baselined } = measure(input, baselineIds, failures);
  return { failures, warnings, perPriority, baselined, planned };
}

function baselineProblems(
  entry: BaselineEntry,
  criterion: Criterion | undefined,
  planned: boolean,
  tested: boolean,
): string[] {
  const found: string[] = [];
  if (!Number.isInteger(entry.issue) || entry.issue <= 0) {
    found.push("every line needs the number of an issue");
  }
  if (!entry.reason || entry.reason.trim() === "") found.push("every line needs a reason");
  if (planned) {
    found.push("this criterion is Gepland; a planned criterion needs no baseline line");
  } else if (!criterion) {
    found.push("this criterion does not exist (any more); remove the line");
  } else if (criterion.priority !== "Must") {
    found.push("only Must criteria belong in the baseline");
  } else if (tested) {
    found.push("now has a test; remove the line so the gap cannot come back");
  }
  return found;
}

function checkBaseline(
  input: EvaluationInput,
  known: Map<string, Criterion>,
  plannedIds: Set<string>,
  failures: string[],
): Set<string> {
  const ids = new Set<string>();
  for (const entry of input.baseline) {
    if (ids.has(entry.id)) failures.push(`baseline ${entry.id}: listed twice`);
    ids.add(entry.id);
    const found = baselineProblems(
      entry,
      known.get(entry.id),
      plannedIds.has(entry.id),
      input.tested.has(entry.id),
    );
    for (const text of found) failures.push(`baseline ${entry.id}: ${text}`);
  }
  return ids;
}

function checkNamedIds(
  input: EvaluationInput,
  known: Map<string, Criterion>,
  plannedIds: Set<string>,
  failures: string[],
  warnings: string[],
): void {
  const obsolete = new Set(input.obsolete);
  for (const [id, files] of input.tested) {
    const where = files.join(", ");
    if (known.has(id)) continue;
    if (plannedIds.has(id)) {
      failures.push(
        `${where} names ${id}, which is still marked Gepland: verwijder (Gepland) from the analysis in the pull request that builds it`,
      );
    } else if (obsolete.has(id)) {
      warnings.push(`${id} is Vervallen but ${where} still names it`);
    } else {
      failures.push(`${where} names ${id}, which is not in any analysis (typo?)`);
    }
  }
}

function measure(
  input: EvaluationInput,
  baselineIds: Set<string>,
  failures: string[],
): { perPriority: Evaluation["perPriority"]; baselined: string[] } {
  const bucket = (): Bucket => ({ total: 0, covered: 0, uncovered: [] });
  const perPriority = { Must: bucket(), Should: bucket(), Could: bucket() };
  const baselined: string[] = [];
  for (const criterion of input.criteria) {
    const entry = perPriority[criterion.priority];
    entry.total += 1;
    if (input.tested.has(criterion.id)) {
      entry.covered += 1;
      continue;
    }
    entry.uncovered.push(criterion);
    if (criterion.priority !== "Must") continue;
    if (baselineIds.has(criterion.id)) {
      baselined.push(criterion.id);
    } else {
      failures.push(
        `${criterion.id} (Must, ${criterion.source}) has no test; name it in a test title, for example test("${criterion.id}: ..."), or mark it Gepland (#nn) while it is not built`,
      );
    }
  }
  return { perPriority, baselined };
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

// ---------------------------------------------------------------------------------------------
// Reading the repository
// ---------------------------------------------------------------------------------------------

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

function readAnalyses(root: string, directory: string): ParsedAnalysis {
  const all: ParsedAnalysis = { criteria: [], planned: [], obsolete: [], problems: [] };
  const owner = new Map<string, string>();
  const names = readdirSync(path.join(root, directory))
    .filter((name) => name.endsWith(".md"))
    .sort((a, b) => a.localeCompare(b));
  for (const name of names) {
    const source = path.posix.join(directory, name);
    const parsed = parseAnalysis(readFileSync(path.join(root, source), "utf8"), source);
    const ids = [...parsed.criteria, ...parsed.planned].map((c) => c.id).concat(parsed.obsolete);
    for (const id of ids) {
      const other = owner.get(id);
      if (other && other !== source) {
        all.problems.push(
          `${id} is used in ${other} and in ${source}; ids are unique over all analyses`,
        );
      }
      owner.set(id, source);
    }
    all.criteria.push(...parsed.criteria);
    all.planned.push(...parsed.planned);
    all.obsolete.push(...parsed.obsolete);
    all.problems.push(...parsed.problems);
  }
  return all;
}

function readTestedIds(root: string): Map<string, string[]> {
  const tested = new Map<string, string[]>();
  for (const file of listTestFiles(root)) {
    for (const id of extractTestedIds(file, readFileSync(path.join(root, file), "utf8"))) {
      tested.set(id, [...(tested.get(id) ?? []), file]);
    }
  }
  return tested;
}

/** Reads the analyses, the tests and the baseline below `root`, and evaluates them. */
export function checkRepository(root: string, options: Options = {}): Evaluation {
  const analyses = readAnalyses(root, options.analysisDirectory ?? "docs/analysis");
  const baselineFile = options.baselineFile ?? "scripts/ci/ac-coverage-baseline.json";
  let baseline: BaselineEntry[] = [];
  try {
    baseline = parseBaseline(readFileSync(path.join(root, baselineFile), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      analyses.problems.push(
        `${baselineFile}: ${error instanceof Error ? error.message : "not readable"}`,
      );
    }
  }
  return evaluate({ ...analyses, tested: readTestedIds(root), baseline });
}

function appendList(lines: string[], heading: string, items: string[]): void {
  if (items.length === 0) return;
  lines.push("", heading);
  for (const item of items) lines.push(`  ${item}`);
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
  if (result.planned.length > 0) {
    lines.push("", `Gepland (approved, not built yet; not checked): ${result.planned.length}`);
    for (const criterion of result.planned) lines.push(`  ${criterion.id} (${criterion.priority})`);
  }
  for (const priority of ["Should", "Could"] as const) {
    appendList(
      lines,
      `${priority} without a test (reported only):`,
      result.perPriority[priority].uncovered.map((c) => c.id),
    );
  }
  appendList(lines, "Warnings:", result.warnings);
  if (result.failures.length > 0) {
    appendList(lines, "FAILED:", result.failures);
  } else {
    lines.push("", "OK: every Must criterion has a test or a baseline line.");
  }
  return lines.join("\n");
}
