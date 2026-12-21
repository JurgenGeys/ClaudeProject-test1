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

[[ "$#" -eq 3 ]] || fail "usage: check-findings.sh <alerts.json> <rules.tsv> <site>"
alerts_file="$1"
rules="$2"
site="$3"

# --- Rules file, validated while reading ---------------------------------------------------------
# A rule id may be listed more than once, each time with its own selector (third column). Per
# finding instance the first line of its rule id whose selector matches decides; when none
# matches, the instance is a WARN and fails the job.
rule_ids=() rule_acts=() rule_kinds=() rule_regexes=()
line_no=0
while IFS= read -r line || [[ -n "$line" ]]; do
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
  [[ -n "$rx" ]] || fail "$where: the third column is a regex, or - for none"
  [[ -n "$desc" ]] || fail "$where: the fourth column is the description (four tab separated columns)"
  # The selector: "-" (any instance), "<regex>" (matches the param or the address, the original
  # format), "name=<regex>" (matches the alert name) or "alertRef=<regex>" (matches the alert
  # reference, for example 10055-4).
  kind="url"
  case "$rx" in
    name=*) kind="name" rx="${rx#name=}" ;;
    alertRef=*) kind="alertRef" rx="${rx#alertRef=}" ;;
  esac
  [[ -n "$rx" ]] || fail "$where: the regex after name= or alertRef= is empty"
  # name= and alertRef= must match the whole value: an unanchored regex would also accept every
  # other variant whose name merely contains it. (The original selector, on param or address, is
  # a looser format and stays as it was.)
  if [[ "$kind" != "url" ]] && [[ "$rx" != "-" ]]; then
    [[ "$rx" == ^* && "$rx" == *'$' && "$rx" != *'\$' ]] \
      || fail "$where: the regex after $kind= must be anchored, written as ^...\$ (it is '$rx')"
  fi
  if [[ "$rx" != "-" ]]; then
    status=0
    [[ "" =~ $rx ]] || status=$?
    [[ "$status" -ne 2 ]] || fail "$where: '$rx' is not a valid regular expression"
  elif [[ "$kind" != "url" ]]; then
    fail "$where: name= and alertRef= need a regex, not -"
  fi
  for i in "${!rule_ids[@]}"; do
    if [[ "${rule_ids[$i]}" = "$id" ]] && [[ "${rule_kinds[$i]}" = "$kind" ]] && [[ "${rule_regexes[$i]}" = "$rx" ]]; then
      fail "$where: rule $id is listed twice with the same selector"
    fi
  done
  rule_ids+=("$id")
  rule_acts+=("$act")
  rule_kinds+=("$kind")
  rule_regexes+=("$rx")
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
  | [.pluginId, (.alertRef | clean), (.risk | clean), (.name | clean), (.param | clean), (.url | clean)] | @tsv
' "$alerts_file" > "$instances"

# A scan of this application is never empty: even a clean run reports informational alerts (rules
# such as 10049 or 10111, see the rules file). Zero alerts means that ZAP did not inspect anything,
# for instance because its scan rules failed to load after the automatic add-on update, and that
# must not look like "No findings".
[[ -s "$instances" ]] \
  || fail "ZAP reported no alerts at all for $site: the scan rules probably did not run (an empty list is not a clean scan)"

# --- Per instance: the action of the first rule line whose selector matches ----------------------
# Group key: rule id, alert reference (a rule such as 10055 has variants) and the resulting action.
declare -A count names risks params uris seen key_id key_act
keys=()
failures=0
while IFS=$'\t' read -r id ref risk name param uri; do
  act="WARN" # no line matches: not accepted
  value="$param"
  [[ "$value" != "-" ]] || value=""
  for i in "${!rule_ids[@]}"; do
    [[ "${rule_ids[$i]}" = "$id" ]] || continue
    rx="${rule_regexes[$i]}"
    matched=0
    case "${rule_kinds[$i]}" in
      url)
        if [[ "$rx" = "-" ]] || [[ "$value" =~ $rx ]] || [[ "$uri" =~ $rx ]]; then matched=1; fi
        ;;
      name) if [[ "$name" =~ $rx ]]; then matched=1; fi ;;
      alertRef) if [[ "$ref" =~ $rx ]]; then matched=1; fi ;;
    esac
    if [[ "$matched" -eq 1 ]]; then
      act="${rule_acts[$i]}"
      break
    fi
  done
  key="$id $ref $act"
  if [[ -z "${count[$key]+set}" ]]; then
    count[$key]=0
    keys+=("$key")
    key_id[$key]="$id"
    key_act[$key]="$act"
    names[$key]="$name"
    risks[$key]="$risk"
    params[$key]=""
    uris[$key]=""
  fi
  count[$key]=$((count[$key] + 1))
  if [[ -z "${seen[$key|p|$param]+set}" ]]; then
    seen[$key|p|$param]=1
    params[$key]+="${params[$key]:+, }$param"
  fi
  if [[ -z "${seen[$key|u|$uri]+set}" ]]; then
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
  id="${key_id[$key]}"
  act="${key_act[$key]}"
  note=""
  if [[ "$act" = "WARN" ]]; then
    for i in "${!rule_ids[@]}"; do
      if [[ "${rule_ids[$i]}" = "$id" ]] && [[ "${rule_acts[$i]}" != "WARN" ]] && [[ "${rule_acts[$i]}" != "FAIL" ]]; then
        note=" (outside the accepted cases of rule $id)"
      fi
    done
  fi
  ref="${key#* }"
  ref="${ref% *}"
  [[ "$ref" = "-" ]] || id="$id/$ref"
  echo "| ${risks[$key]} | ${names[$key]} ($id) | ${count[$key]} | $act$note | ${params[$key]} | ${uris[$key]} |" >> "$summary"
  echo "$act$note: ${names[$key]} [$id] x ${count[$key]}; param: ${params[$key]}; addresses: ${uris[$key]}"
done

if [[ "$failures" -ne 0 ]]; then
  fail "$failures finding instance(s) are not accepted in $rules"
fi
