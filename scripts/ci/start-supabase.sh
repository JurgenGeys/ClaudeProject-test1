#!/usr/bin/env bash
# Starts the local Supabase for CI. When the start fails (a Docker image pull, a container that
# does not come up, a port that is taken), it cleans up, logs a diagnosis and tries ONCE more.
# Only the start is repeated, never tests.
# The output goes to a file (it prints the local keys); after a second failure the last lines are shown.
#
# Before the first start the Supabase ports (54320-54329, see supabase/config.toml) are reserved
# in the kernel, so the system cannot hand one of them to an outgoing connection as an ephemeral
# port ("address already in use"). Needs sudo without a password (true on GitHub runners);
# otherwise a notice and carry on.
set -uo pipefail

log="${RUNNER_TEMP:-/tmp}/supabase-start.log"
ports="54320-54329"

reserve_ports() {
  local current
  if ! sudo -n true > /dev/null 2>&1; then
    echo "::notice::No passwordless sudo; the Supabase ports are not reserved."
    return 0
  fi
  current="$(sysctl -n net.ipv4.ip_local_reserved_ports 2> /dev/null || true)"
  if [[ -n "$current" ]]; then ports_value="$current,$ports"; else ports_value="$ports"; fi
  if sudo -n sysctl -w "net.ipv4.ip_local_reserved_ports=$ports_value" > /dev/null 2>&1; then
    echo "Reserved ports: $(sysctl -n net.ipv4.ip_local_reserved_ports)"
  else
    echo "::notice::Could not reserve the Supabase ports; carrying on."
  fi
}

diagnose() {
  echo "--- Who holds the Supabase ports? ---"
  sudo -n ss -Htanp '( sport >= :54320 and sport <= :54329 )' 2>&1 || true
  echo "--- Containers ---"
  if command -v docker > /dev/null 2>&1; then
    docker ps -a --format '{{.Names}} {{.Status}} {{.Ports}}' 2>&1 || true
  fi
  echo "--- Ephemeral port range ---"
  sysctl net.ipv4.ip_local_port_range 2>&1 || true
}

# The start output prints the local keys. It is only shown through this filter (no lines with
# key, secret, jwt, password, token, publishable or anon, no key-shaped values, nor connection strings with credentials).
show_log() {
  grep -vEi 'key|secret|jwt|password|token|publishable|anon|sb_[a-z]+_|eyJ|://[^ ]*:[^ ]*@' "$log" | tail -n "$1" || true
}

# One start attempt with a time limit (a hung start counts as a failed attempt).
attempt() {
  local started=$SECONDS status=0
  timeout "${SUPABASE_START_TIMEOUT:-300}" supabase start > "$log" 2>&1 || status=$?
  echo "supabase start attempt $1 took $((SECONDS - started)) s (exit code $status)."
  if [[ "$status" -eq 124 ]]; then echo "::warning::supabase start timed out."; fi
  return "$status"
}

reserve_ports

if attempt 1; then
  show_log 40
  exit 0
fi

echo "::warning::supabase start failed; cleaning up and retrying once."
show_log 40
diagnose

supabase stop --no-backup > /dev/null 2>&1 || true
if command -v docker > /dev/null 2>&1; then
  docker network prune --force > /dev/null 2>&1 || true
fi
sleep "${SUPABASE_RETRY_DELAY:-5}"

if attempt 2; then
  echo "supabase start succeeded on the second attempt."
  show_log 40
  exit 0
fi

echo "::error::supabase start failed twice. Last lines of the log:"
show_log 40
exit 1
