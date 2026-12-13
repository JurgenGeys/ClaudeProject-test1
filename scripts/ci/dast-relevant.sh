#!/usr/bin/env bash
# Decides whether the DAST scan must run. Usage: dast-relevant.sh <event> <base-sha> [head-ref]
#   pull_request: <base-sha> is the base of the PR; changes are base...head.
#   push:         <base-sha> is the previous commit of the branch; changes are base..head.
#   anything else (schedule, workflow_dispatch): always scan.
# Writes scan=true|false to $GITHUB_OUTPUT (or stdout when that is not set).
# When the changed files cannot be determined, it scans (the safe choice).
set -uo pipefail

event="${1:-}"
base="${2:-}"
head="${3:-HEAD}"

# Same paths as the former path filter of the workflow, plus the CI scripts this workflow uses.
relevant='^(src/|next\.config\.ts$|package\.json$|pnpm-lock\.yaml$|\.zap/|zap/|playwright\.zap\.config\.ts$|e2e/support/|e2e/global-setup\.ts$|supabase/|drizzle/|scripts/ci/|\.github/workflows/dast\.yml$)'

emit() {
  if [ -n "${GITHUB_OUTPUT:-}" ]; then echo "scan=$1" >> "$GITHUB_OUTPUT"; else echo "scan=$1"; fi
}

case "$event" in
  pull_request) range="$base...$head" ;;
  push) range="$base..$head" ;;
  *)
    echo "Event '$event' always scans."
    emit true
    exit 0
    ;;
esac

if ! changed="$(git diff --name-only "$range" 2>/dev/null)"; then
  echo "Could not determine the changed files for $range; scanning to be safe."
  emit true
  exit 0
fi

hits="$(printf '%s\n' "$changed" | grep -E "$relevant" || true)"
if [ -n "$hits" ]; then
  echo "Relevant changes, the scan runs:"
  printf '%s\n' "$hits"
  emit true
else
  echo "geen relevante wijzigingen, scan overgeslagen"
  emit false
fi
