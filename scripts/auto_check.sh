#!/usr/bin/env bash
# 在有推送权限的机器上巡检上游快照，预演通过后用同一组提交触发 git_tag.sh。
set -euo pipefail
umask 022
export LC_ALL=C
export LANG=C
export LANGUAGE=C

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd -- "${ROOT}"

die() {
  printf 'auto_check.sh: %s\n' "$*" >&2
  exit 1
}

usage() {
  cat >&2 <<'EOF'
用法:
  scripts/auto_check.sh [--dry-run] [--skip-fetch] [--ref SOURCE REF]...
无更新时打印状态并 exit 0。--dry-run 仍拉取并预演，但不调用 git_tag.sh、不提交、不推送。
--ref 把一个上游固定到已验收提交，并原样传给 git_tag.sh。
EOF
  exit 2
}

dry_run=0
skip_fetch=0
refs=()

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) dry_run=1; shift ;;
    --skip-fetch) skip_fetch=1; shift ;;
    --ref)
      [[ $# -ge 3 ]] || usage
      refs+=("$1" "$2" "$3")
      shift 3
      ;;
    -h|--help) usage ;;
    *) die "未知参数: $1" ;;
  esac
done

require_cmd() {
  local c
  for c in "$@"; do
    command -v -- "${c}" >/dev/null 2>&1 || die "缺少命令: ${c}"
  done
}

assert_clean_worktree() {
  [[ -z "$(git status --porcelain)" ]] || die "工作区不干净，拒绝继续"
}

sync_remotes() {
  local head remote
  git fetch origin refs/heads/main:refs/remotes/origin/main \
    || die "同步 origin/main 失败"
  head=$(git rev-parse HEAD)
  remote=$(git rev-parse origin/main)
  if [[ "${head}" == "${remote}" ]]; then
    return 0
  fi
  if git merge-base --is-ancestor "${head}" "${remote}"; then
    git merge --ff-only origin/main || die "快进 origin/main 失败"
    assert_clean_worktree
    [[ "$(git rev-parse HEAD)" == "$(git rev-parse origin/main)" ]] \
      || die "快进后本地 main 仍与 origin/main 不一致"
    return 0
  fi
  die "本地 main 与 origin/main 不一致，拒绝自动同步"
}

require_cmd bash git awk
[[ -x scripts/update_upstreams.sh && -x git_tag.sh ]] || die "缺少上游更新器或 git_tag.sh"
assert_clean_worktree
if [[ "${skip_fetch}" -eq 0 ]]; then
  sync_remotes
fi
assert_clean_worktree

mkdir -p -- "${ROOT}/tmp/upstreams"
lock="${ROOT}/tmp/upstreams/auto-check.lock.d"
if ! mkdir -- "${lock}" 2>/dev/null; then
  die "已有巡检在运行: ${lock}"
fi
cleanup() {
  rmdir -- "${lock}" 2>/dev/null || true
}
trap cleanup EXIT

mkdir -p -- "${ROOT}/tmp/upstreams"
preview="$(mktemp -d "${ROOT}/tmp/upstreams/auto-check.XXXXXX")"
printf 'auto_check.sh: 预演上游更新\n'
set +e
if [[ ${#refs[@]} -eq 0 ]]; then
  bash scripts/update_upstreams.sh --dry-run >"${preview}/report.tsv" 2>"${preview}/stderr"
else
  bash scripts/update_upstreams.sh --dry-run "${refs[@]}" >"${preview}/report.tsv" 2>"${preview}/stderr"
fi
status=$?
set -e
if [[ "${status}" -ne 0 ]]; then
  cat "${preview}/stderr" >&2
  die "上游预演失败，未调用 git_tag.sh。证据: ${preview}"
fi

changes="$(awk -F '\t' '$1=="source" && $2!="" && $3!=$4 {print}' "${preview}/report.tsv")"
if [[ -z "${changes}" ]]; then
  printf 'auto_check.sh: 无更新\n'
  exit 0
fi

printf 'auto_check.sh: 发现更新\n'
printf '%s\n' "${changes}"
release_refs=()
while IFS=$'\t' read -r _ source _ commit; do
  [[ -n "${source}" && "${commit}" =~ ^[0-9a-f]{40}$ ]] || die "预演报告含非法提交: ${source}"
  release_refs+=(--ref "${source}" "${commit}")
done <<<"${changes}"

if [[ "${dry_run}" -eq 1 ]]; then
  printf 'auto_check.sh: --dry-run，跳过 git_tag.sh\n'
  printf 'git_tag.sh auto'
  printf ' %q' "${release_refs[@]}"
  printf '\n'
  exit 0
fi

bash git_tag.sh auto "${release_refs[@]}"
printf 'auto_check.sh: 已用同一组提交触发 git_tag.sh\n'
