#!/usr/bin/env bash
# 把 templates/systemd 下的巡检单元安装为用户级或系统级定时器，也可卸载或只打印渲染结果。
set -euo pipefail
umask 022
export LC_ALL=C
export LANG=C
export LANGUAGE=C

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd -- "${ROOT}"

MIN_SYSTEMD=240
SERVICE_NAME='xjb-coding-auto-check.service'
TIMER_NAME='xjb-coding-auto-check.timer'
SYSTEM_UNIT_DIR='/etc/systemd/system'
TEMPLATE_DIR="${ROOT}/templates/systemd"

die() {
  printf 'install_auto_check.sh: %s\n' "$*" >&2
  exit 1
}

usage() {
  cat >&2 <<'EOF'
用法:
  scripts/install_auto_check.sh [--system] [--uninstall] [--dry-run|--print]
默认安装用户级定时器（systemd --user）。--system 安装系统级单元。
--uninstall 可与 --system 组合，卸载对应单元，不关闭 linger。
--dry-run / --print 只打印渲染后的单元和目标路径，不写入、不 enable。
仓库路径取本脚本所在仓库根目录；维护用户默认为当前用户，经 sudo 调用时取 SUDO_USER。
EOF
  exit 2
}

want_system=0
want_uninstall=0
want_print=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --system) want_system=1; shift ;;
    --uninstall) want_uninstall=1; shift ;;
    --dry-run|--print) want_print=1; shift ;;
    -h|--help) usage ;;
    *) die "未知参数: $1" ;;
  esac
done

run_sudo() {
  if [[ "$(id -u)" -eq 0 ]]; then
    "$@"
  else
    command -v sudo >/dev/null 2>&1 || die "系统级操作需要 sudo"
    sudo "$@"
  fi
}

# 解析维护账户：sudo 时用 SUDO_USER，拒绝把 root 当作维护用户。
maintainer_user() {
  local user=""
  if [[ -n "${SUDO_USER:-}" && "${SUDO_USER}" != "root" ]]; then
    user="${SUDO_USER}"
  else
    user="$(id -un)"
  fi
  if [[ -z "${user}" || "${user}" == "root" ]]; then
    die "拒绝直接以 root 作为维护用户"
  fi
  printf '%s\n' "${user}"
}

# 当前用户尊重 HOME / XDG_CONFIG_HOME，便于隔离验证；其他用户取其家目录。
user_unit_dir() {
  local user="$1"
  if [[ "${user}" == "$(id -un)" ]]; then
    printf '%s/systemd/user\n' "${XDG_CONFIG_HOME:-${HOME}/.config}"
    return
  fi
  local home=""
  home="$(getent passwd -- "${user}" | cut -d: -f6 || true)"
  [[ -n "${home}" ]] || die "找不到用户 ${user} 的家目录"
  printf '%s/.config/systemd/user\n' "${home}"
}

# 用 bash 替换占位符，避免仓库路径里的分隔符干扰 sed。
render_template() {
  local src="$1" user="$2"
  local content=""
  [[ -f "${src}" ]] || die "缺少模板: ${src}"
  content="$(cat -- "${src}")"
  content="${content//@REPO@/${ROOT}}"
  content="${content//@USER@/${user}}"
  printf '%s\n' "${content}"
}

systemd_major() {
  local line ver
  line="$(systemctl --version 2>/dev/null | head -n 1 || true)"
  [[ -n "${line}" ]] || die "找不到 systemctl，或无法读取 systemd 版本"
  ver="${line#systemd }"
  ver="${ver%% *}"
  ver="${ver%%-*}"
  ver="${ver%%.*}"
  [[ "${ver}" =~ ^[0-9]+$ ]] || die "无法解析 systemd 版本: ${line}"
  printf '%s\n' "${ver}"
}

require_systemd() {
  local ver
  command -v systemctl >/dev/null 2>&1 || die "缺少命令: systemctl（需要 systemd ${MIN_SYSTEMD} 及以上）"
  ver="$(systemd_major)"
  if [[ "${ver}" -lt "${MIN_SYSTEMD}" ]]; then
    die "systemd 版本过低: ${ver}（需要 ${MIN_SYSTEMD} 及以上）"
  fi
}

require_git_identity() {
  local name email
  name="$(git -C "${ROOT}" config --get user.name || true)"
  email="$(git -C "${ROOT}" config --get user.email || true)"
  if [[ -z "${name}" || -z "${email}" ]]; then
    die "未配置 git user.name / user.email，无法作为巡检发版身份"
  fi
}

# 只确认 origin 远程存在且 URL 可解析，不发起推送。
require_origin() {
  local url=""
  git -C "${ROOT}" remote get-url origin >/dev/null 2>&1 \
    || die "仓库没有可解析的 origin 远程，无法确认推送目标"
  url="$(git -C "${ROOT}" remote get-url origin)"
  [[ -n "${url}" ]] || die "origin 远程 URL 为空"
}

systemctl_user() {
  local user="$1"
  shift
  if [[ "${user}" == "$(id -un)" ]]; then
    systemctl --user "$@"
    return
  fi
  local uid=""
  uid="$(id -u -- "${user}")"
  run_sudo -u "${user}" env "XDG_RUNTIME_DIR=/run/user/${uid}" systemctl --user "$@"
}

try_enable_linger() {
  local user="$1"
  if command -v loginctl >/dev/null 2>&1 && loginctl enable-linger "${user}"; then
    return 0
  fi
  if command -v loginctl >/dev/null 2>&1 && run_sudo loginctl enable-linger "${user}"; then
    return 0
  fi
  printf 'install_auto_check.sh: 未能开启 linger（用户注销后定时器可能停止）；可稍后执行: loginctl enable-linger %s\n' "${user}" >&2
  return 0
}

print_units() {
  local user="$1" service_src="$2" dest_dir="$3"
  printf 'mode=%s user=%s repo=%s dest=%s\n' \
    "$([[ "${want_system}" -eq 1 ]] && printf 'system' || printf 'user')" \
    "${user}" "${ROOT}" "${dest_dir}"
  printf '\n# --- %s ---\n' "${SERVICE_NAME}"
  render_template "${service_src}" "${user}"
  printf '\n# --- %s ---\n' "${TIMER_NAME}"
  render_template "${TEMPLATE_DIR}/${TIMER_NAME}" "${user}"
}

install_units() {
  local user="$1" service_src="$2" dest_dir="$3" write_prefix=()
  mkdir -p -- "${dest_dir}" || {
    if [[ "${want_system}" -eq 1 ]]; then
      run_sudo mkdir -p -- "${dest_dir}"
    else
      die "无法创建单元目录: ${dest_dir}"
    fi
  }
  if [[ "${want_system}" -eq 1 ]]; then
    write_prefix=(run_sudo)
  fi
  render_template "${service_src}" "${user}" | "${write_prefix[@]}" tee "${dest_dir}/${SERVICE_NAME}" >/dev/null
  render_template "${TEMPLATE_DIR}/${TIMER_NAME}" "${user}" | "${write_prefix[@]}" tee "${dest_dir}/${TIMER_NAME}" >/dev/null

  if [[ "${want_system}" -eq 1 ]]; then
    run_sudo systemctl daemon-reload
    run_sudo systemctl enable --now "${TIMER_NAME}"
    run_sudo systemctl list-timers "${TIMER_NAME}" --all --no-pager || true
  else
    systemctl_user "${user}" daemon-reload
    systemctl_user "${user}" enable --now "${TIMER_NAME}"
    try_enable_linger "${user}"
    systemctl_user "${user}" list-timers "${TIMER_NAME}" --all --no-pager || true
  fi
  printf 'install_auto_check.sh: 已安装 %s（%s），仓库 %s\n' \
    "${TIMER_NAME}" \
    "$([[ "${want_system}" -eq 1 ]] && printf '系统级' || printf '用户级')" \
    "${ROOT}"
}

# 卸载已安装的单元；文件或单元不存在时仍视为成功。不关闭 linger。
uninstall_units() {
  local user="$1" dest_dir="$2"
  if [[ "${want_system}" -eq 1 ]]; then
    run_sudo systemctl disable --now "${TIMER_NAME}" >/dev/null 2>&1 || true
    run_sudo systemctl disable --now "${SERVICE_NAME}" >/dev/null 2>&1 || true
    run_sudo rm -f -- "${dest_dir}/${SERVICE_NAME}" "${dest_dir}/${TIMER_NAME}"
    run_sudo systemctl daemon-reload
  else
    systemctl_user "${user}" disable --now "${TIMER_NAME}" >/dev/null 2>&1 || true
    systemctl_user "${user}" disable --now "${SERVICE_NAME}" >/dev/null 2>&1 || true
    rm -f -- "${dest_dir}/${SERVICE_NAME}" "${dest_dir}/${TIMER_NAME}"
    systemctl_user "${user}" daemon-reload
  fi
  printf 'install_auto_check.sh: 已卸载 %s（%s）\n' \
    "${TIMER_NAME}" \
    "$([[ "${want_system}" -eq 1 ]] && printf '系统级' || printf '用户级')"
}

require_systemd
user="$(maintainer_user)"

if [[ "${want_system}" -eq 1 ]]; then
  dest_dir="${SYSTEM_UNIT_DIR}"
  service_src="${TEMPLATE_DIR}/${SERVICE_NAME}"
else
  dest_dir="$(user_unit_dir "${user}")"
  service_src="${TEMPLATE_DIR}/xjb-coding-auto-check.user.service"
fi

if [[ "${want_uninstall}" -eq 1 ]]; then
  if [[ "${want_print}" -eq 1 ]]; then
    printf 'uninstall dest=%s user=%s\n' "${dest_dir}" "${user}"
    printf '%s\n' "${dest_dir}/${SERVICE_NAME}"
    printf '%s\n' "${dest_dir}/${TIMER_NAME}"
    exit 0
  fi
  uninstall_units "${user}" "${dest_dir}"
  exit 0
fi

require_git_identity
require_origin

if [[ "${want_print}" -eq 1 ]]; then
  print_units "${user}" "${service_src}" "${dest_dir}"
  exit 0
fi

install_units "${user}" "${service_src}" "${dest_dir}"
