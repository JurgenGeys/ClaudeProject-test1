#!/usr/bin/env bash
# Checks the alerts of OWASP ZAP against the accepted ones in .zap/rules.tsv. Used by
# .github/workflows/dast.yml; the format of the rules file is explained at its top.
#
#   check-findings.sh <alerts.json> <rules.tsv> <site, e.g. http://localhost:3000>
#
# <alerts.json> is the answer of the ZAP API `alert/view/alerts` for the site: one alert per
# address. (The generated ZAP reports are not used: they hold at most a few instances per rule, so
# a check on them would miss the rest.)
#
# Fails (exit 1) when the rules file is invalid, when the input is not a list of alerts (a broken
# answer would otherwise look like "no findings"), or when a finding is not accepted. Prints and (when GITHUB_STEP_SUMMARY is set) summarises per finding the rule action,
# the unique `param` values and the addresses. Never prints `evidence`: it can hold a token.
set -euo pipefail

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

[ "$#" -eq 3 ] || fail "usage: check-findings.sh <alerts.json> <rules.tsv> <site>"
alerts_file="$1"
rules="$2"
site="$3"

# --- Rules file, validated while reading ---------------------------------------------------------
declare -A action regex
line_no=0
while IFS= read -r line || [ -n "$line" ]; do
  line_no=$((line_no + 1))
  case "$line" in '' | '#'*) continue ;; esac
  id="" act="" rx="" desc=""
  IFS=$'\t' read -r id act rx desc <<< "$line"
  where="$rules:$line_no"
  [[ "$id" =~ ^[0-9]+$ ]] || fail "$where: the first column must be a rule id (a number)"
  case "$act" in
    IGNORE | INFO | WARN | FAIL) ;;
    *) fail "$where: action '$act' is not exactly IGNORE, INFO, WARN or FAIL" ;;
  esac
  [ -n "$rx" ] || fail "$where: the third column is a regex, or - for none"
  [ -n "$desc" ] || fail "$where: the fourth column is the description (four tab separated columns)"
  [ -z "${action[$id]+set}" ] || fail "$where: rule $id is listed twice"
  if [ "$rx" != "-" ]; then
    status=0
    [[ "" =~ $rx ]] || status=$?
    [ "$status" -ne 2 ] || fail "$where: '$rx' is not a valid regular expression"
  fi
  action[$id]="$act"
  regex[$id]="$rx"
done < "$rules"

# --- Alerts: the answer must be a list of alerts, and jq must succeed -----------------------------
jq -e '.alerts | type == "array" and all(.[]; has("pluginId"))' "$alerts_file" > /dev/null \
  || fail "$alerts_file is not a ZAP list of alerts (no \"alerts\" array with a pluginId per alert)"

instances="$(mktemp)"
trap 'rm -f "$instances"' EXIT
# One line per alert (ZAP raises one alert per address). Empty or missing values become "-": `read`
# would merge empty fields, and an alert without param or address must still be checked.
jq -r --arg site "$site" '
  def clean: if . == null or . == "" then "-" else (tostring | gsub("[\t\n\r|]"; " ")) end;
  .alerts[] | select(.url == null or .url == "" or (.url | startswith($site)))
  | [.pluginId, (.risk | clean), (.name | clean), (.param | clean), (.url | clean)] | @tsv
' "$alerts_file" > "$instances"

# --- Per instance: the action of the rule, but only when the instance matches its regex -----------
declare -A count names risks params uris seen
keys=()
failures=0
while IFS=$'\t' read -r id risk name param uri; do
  act="${action[$id]:-WARN}"
  if [ "$act" = "IGNORE" ] || [ "$act" = "INFO" ]; then
    rx="${regex[$id]}"
    if [ "$rx" != "-" ]; then
      value="$param"
      [ "$value" != "-" ] || value=""
      if ! [[ "$value" =~ $rx ]] && ! [[ "$uri" =~ $rx ]]; then
        act="WARN" # accepted only for the cases that the regex describes
      fi
    fi
  fi
  key="$id $act"
  if [ -z "${count[$key]+set}" ]; then
    count[$key]=0
    keys+=("$key")
    names[$key]="$name"
    risks[$key]="$risk"
    params[$key]=""
    uris[$key]=""
  fi
  count[$key]=$((count[$key] + 1))
  if [ -z "${seen[$key|p|$param]+set}" ]; then
    seen[$key|p|$param]=1
    params[$key]+="${params[$key]:+, }$param"
  fi
  if [ -z "${seen[$key|u|$uri]+set}" ]; then
    seen[$key|u|$uri]=1
    uris[$key]+="${uris[$key]:+, }$uri"
  fi
  case "$act" in WARN | FAIL) failures=$((failures + 1)) ;; esac
done < "$instances"

# --- Output ----------------------------------------------------------------------------------------
summary="${GITHUB_STEP_SUMMARY:-/dev/null}"
{
  echo "## ZAP passive scan"
  echo
  echo "| Risk | Alert | Instances | Rule action | Parameter or cookie | Addresses |"
  echo "| --- | --- | --- | --- | --- | --- |"
} >> "$summary"
for key in "${keys[@]}"; do
  id="${key%% *}"
  act="${key#* }"
  note=""
  if [ "$act" = "WARN" ] && [ "${action[$id]:-WARN}" != "WARN" ]; then
    note=" (outside the accepted cases of rule $id)"
  fi
  echo "| ${risks[$key]} | ${names[$key]} ($id) | ${count[$key]} | $act$note | ${params[$key]} | ${uris[$key]} |" >> "$summary"
  echo "$act$note: ${names[$key]} [$id] x ${count[$key]}; param: ${params[$key]}; addresses: ${uris[$key]}"
done
[ "${#keys[@]}" -ne 0 ] || echo "No findings."

if [ "$failures" -ne 0 ]; then
  fail "$failures finding instance(s) are not accepted in $rules"
fi
