#!/usr/bin/env bash
# Starts the local Supabase for CI. When the start fails (a Docker image pull or a container that
# does not come up), it cleans up and tries ONCE more. Only the start is repeated, never tests.
# The output goes to a file (it prints the local keys); after a second failure the last lines are shown.
set -uo pipefail

log="${RUNNER_TEMP:-/tmp}/supabase-start.log"

if supabase start > "$log" 2>&1; then
  exit 0
fi

echo "::warning::supabase start failed; cleaning up and retrying once."
tail -n 40 "$log"

supabase stop --no-backup > /dev/null 2>&1 || true
if command -v docker > /dev/null 2>&1; then
  docker network prune --force > /dev/null 2>&1 || true
fi

if supabase start > "$log" 2>&1; then
  echo "supabase start succeeded on the second attempt."
  exit 0
fi

echo "::error::supabase start failed twice. Last lines of the log:"
tail -n 40 "$log"
exit 1
