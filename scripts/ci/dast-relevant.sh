#!/usr/bin/env bash
# Decides whether the DAST scan must run. Usage: dast-relevant.sh <event> [base-sha] [head-ref]
#   pull_request: scans unless EVERY changed file (base...head) is on the short list of paths that
#                 certainly cannot influence the scan. Any other file means: scan.
#   anything else (push to main, schedule, workflow_dispatch): always scan.
# Fails safe: when the changed files cannot be determined (empty or unknown base), it scans.
# Writes scan=true|false to $GITHUB_OUTPUT (or stdout when that is not set) and, when it skips,
# a summary to $GITHUB_STEP_SUMMARY. File names are printed with printf %q and a prefix, so a
# strange name cannot inject a workflow command into the log.
set -uo pipefail

event="${1:-}"
base="${2:-}"
head="${3:-HEAD}"

emit() {
  if [[ -n "${GITHUB_OUTPUT:-}" ]]; then echo "scan=$1" >> "$GITHUB_OUTPUT"; else echo "scan=$1"; fi
}

# True when the path certainly has no influence on the scan. Everything else is relevant, so a
# new kind of file (tsconfig.json, public/, .npmrc, drizzle.config.ts, ...) scans by default.
is_irrelevant() {
  case "$1" in
    public/*) return 1 ;; # served as is: always relevant, also public/notes.md
    src/* | e2e/*) return 1 ;; # also for *.md in these folders: could be imported as text
    docs/* | .claude/* | .github/ISSUE_TEMPLATE/*) return 0 ;;
    LICENSE | AGENTS.md | CLAUDE.md) return 0 ;;
    *.md) return 0 ;;
    # Workflows that neither run nor build the scanned application.
    .github/workflows/dast.yml | .github/workflows/ci.yml) return 1 ;;
    .github/workflows/*) return 0 ;;
    *) return 1 ;;
  esac
}

if [[ "$event" != "pull_request" ]]; then
  echo "Event '$event' always scans."
  emit true
  exit 0
fi

if [[ -z "$base" ]] || ! git rev-parse -q --verify "$base^{commit}" > /dev/null 2>&1; then
  echo "Base commit unknown or empty; scanning to be safe."
  emit true
  exit 0
fi

list="$(mktemp)"
trap 'rm -f "$list"' EXIT
# NUL-separated, no rename detection (so a moved file counts as deleted + added: both paths are
# seen), no quoting of non-ASCII names.
if ! git -c core.quotePath=false diff --no-renames --name-only -z "$base...$head" > "$list" 2> /dev/null; then
  echo "Could not determine the changed files; scanning to be safe."
  emit true
  exit 0
fi

relevant=()
skipped=()
while IFS= read -r -d '' file; do
  if is_irrelevant "$file"; then skipped+=("$file"); else relevant+=("$file"); fi
done < "$list"

if [[ "${#relevant[@]}" -gt 0 ]]; then
  echo "Relevant changes, the scan runs. Relevant files:"
  for file in "${relevant[@]}"; do printf -- '- %q\n' "$file"; done
  emit true
  exit 0
fi

summary() {
  echo "scan overgeslagen: geen relevante wijzigingen"
  for file in "${skipped[@]}"; do printf -- '- %q\n' "$file"; done
}
echo "scan overgeslagen: geen relevante wijzigingen"
echo "Changed files, none of them relevant:"
for file in "${skipped[@]}"; do printf -- '- %q\n' "$file"; done
if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then summary >> "$GITHUB_STEP_SUMMARY"; fi
emit false
