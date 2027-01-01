#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)"
cd -- "${ROOT}"
mkdir -p tmp
WORK="$(mktemp -d "${ROOT}/tmp/auto-check-test.XXXXXX")"
trap 'rm -rf -- "${WORK}"' EXIT

cat >"${WORK}/update" <<'EOF'
#!/bin/sh
printf '%s\n' "$*" >"${AUTO_CHECK_ARGS}"
if [ "${AUTO_CHECK_FAIL}" = 1 ]; then
  echo failed >&2
  exit 7
fi
if [ "${AUTO_CHECK_CHANGED}" = 1 ]; then
  cat <<'REPORT'
status	prepared
source	archify	aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa	bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
source	drawio	cccccccccccccccccccccccccccccccccccccccc	cccccccccccccccccccccccccccccccccccccccc
REPORT
else
  cat <<'REPORT'
status	prepared
source	archify	aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa	aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
REPORT
fi
EOF
cat >"${WORK}/tag" <<'EOF'
#!/bin/sh
printf '%s\n' "$*" >"${AUTO_CHECK_TAG_ARGS}"
EOF
chmod a+x "${WORK}/update" "${WORK}/tag"
# 只用来通过命令检查
mkdir -p "${WORK}/bin"
printf '#!/bin/sh\n' >"${WORK}/bin/gh"
chmod a+x "${WORK}/bin/gh"
export PATH="${WORK}/bin:${PATH}"

run_case() {
  local name="$1" home="$2"
  mkdir -p "${home}/scripts" "${home}/tmp/upstreams"
  cp scripts/auto_check.sh "${home}/scripts/auto_check.sh"
  cp "${WORK}/update" "${home}/scripts/update_upstreams.sh"
  cp "${WORK}/tag" "${home}/release.sh"
  git -C "${home}" init -q -b main
  git -C "${home}" config user.name Test
  git -C "${home}" config user.email test@example.invalid
  printf 'base\n' >"${home}/README"
  git -C "${home}" add README scripts release.sh
  git -C "${home}" commit -q -m base
  git -C "${home}" update-ref refs/remotes/origin/main HEAD
  printf '%s\n' "${name}"
}

home="${WORK}/unchanged"
AUTO_CHECK_FAIL=0 AUTO_CHECK_ARGS="${WORK}/unchanged.args" AUTO_CHECK_REPORT="${WORK}/unchanged.report" AUTO_CHECK_TAG_ARGS="${WORK}/unchanged.tag" run_case unchanged "${home}"
output="$(AUTO_CHECK_CHANGED=0 AUTO_CHECK_FAIL=0 AUTO_CHECK_ARGS="${WORK}/unchanged.args" AUTO_CHECK_TAG_ARGS="${WORK}/unchanged.tag" bash "${home}/scripts/auto_check.sh" --skip-fetch)"
printf '%s\n' "${output}" | grep -q '无更新'
test ! -e "${WORK}/unchanged.tag"

home="${WORK}/changed"
run_case changed "${home}"
output="$(AUTO_CHECK_CHANGED=1 AUTO_CHECK_FAIL=0 AUTO_CHECK_ARGS="${WORK}/changed.args" AUTO_CHECK_TAG_ARGS="${WORK}/changed.tag" bash "${home}/scripts/auto_check.sh" --dry-run --skip-fetch)"
printf '%s\n' "${output}" | grep -q '发现更新'
test ! -s "${WORK}/changed.tag"
printf '%s\n' "${output}" | grep -q 'archify.*bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'
test ! -e "${WORK}/changed.tag"

home="${WORK}/release"
run_case release "${home}"
AUTO_CHECK_CHANGED=1 AUTO_CHECK_FAIL=0 AUTO_CHECK_ARGS="${WORK}/release.args" AUTO_CHECK_TAG_ARGS="${WORK}/release.tag" bash "${home}/scripts/auto_check.sh" --skip-fetch >/dev/null
test -e "${WORK}/release.tag"

home="${WORK}/failed"
run_case failed "${home}"
if AUTO_CHECK_FAIL=1 AUTO_CHECK_ARGS="${WORK}/failed.args" AUTO_CHECK_REPORT="${WORK}/failed.report" AUTO_CHECK_TAG_ARGS="${WORK}/failed.tag" bash "${home}/scripts/auto_check.sh" --skip-fetch >"${WORK}/failed.out" 2>"${WORK}/failed.err"; then
  exit 1
fi
grep -q '没有触发发版' "${WORK}/failed.err"
test ! -e "${WORK}/failed.tag"

# 安装预演只使用测试仓的提交身份、远端和临时配置目录。
home="${WORK}/installer"
run_case installer "${home}"
git -C "${home}" remote add origin "${WORK}/unchanged"
mkdir -p "${WORK}/bin" "${home}/templates"
cp scripts/install_auto_check.sh "${home}/scripts/"
cp -R templates/systemd "${home}/templates/"
printf '#!/bin/sh\nprintf "systemd 255\\n"\n' >"${WORK}/bin/systemctl"
chmod a+x "${WORK}/bin/systemctl"
print_output="$(XDG_CONFIG_HOME="${WORK}/config" PATH="${WORK}/bin:${PATH}" bash "${home}/scripts/install_auto_check.sh" --dry-run)"
printf '%s\n' "${print_output}" | grep -q 'xjb-coding-auto-check.service'
printf '%s\n' "${print_output}" | grep -Fq "${home}"
test ! -e "${WORK}/config/systemd/user/xjb-coding-auto-check.service"

home="${WORK}/first-run"
run_case first-run "${home}"
rm -rf -- "${home}/tmp"
output="$(AUTO_CHECK_CHANGED=0 AUTO_CHECK_FAIL=0 AUTO_CHECK_ARGS="${WORK}/first.args" AUTO_CHECK_TAG_ARGS="${WORK}/first.tag" bash "${home}/scripts/auto_check.sh" --dry-run --skip-fetch)"
printf '%s\n' "${output}" | grep -q '无更新'
test ! -d "${home}/tmp/upstreams/auto-check.lock.d"

printf 'auto_check tests passed\n'
