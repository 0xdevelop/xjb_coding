#!/usr/bin/env bash
set -euo pipefail

repo="repos/$GITHUB_REPOSITORY"
run="$repo/actions/runs/$RUN_ID"
jobs=$(gh api --paginate "$run/attempts/$RUN_ATTEMPT/jobs?per_page=100" |
    jq -r '.jobs[] | select(.conclusion != "success" and .conclusion != "skipped") |
        [.conclusion, (.runner_id // 0), .check_run_url] | @tsv')
[[ -n $jobs ]] || exit 0
while read -r result runner url; do
    case "$result" in failure|timed_out|cancelled) ;; *) exit 0 ;; esac
    [[ $runner == 0 && $url =~ /check-runs/([0-9]+)$ ]] || exit 0
    notes=$(gh api --paginate "$repo/check-runs/${BASH_REMATCH[1]}/annotations?per_page=100" | jq -r '.[].message')
    [[ $notes == *"not acquired by Runner"* ]] || exit 0
done <<< "$jobs"

current=$(gh api "$run" | jq -r '[.status, .run_attempt, .conclusion] | @tsv')
read -r status attempt conclusion <<< "$current"
[[ $status == completed && $attempt == "$RUN_ATTEMPT" ]] || exit 0
[[ $conclusion == failure || $conclusion == timed_out ]] || exit 0
gh run rerun "$RUN_ID" --failed
echo "::notice::已请求重排第 $RUN_ATTEMPT 次未分到运行器的失败项"
