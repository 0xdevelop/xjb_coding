#!/bin/sh
# 默认只读检查 Mira。用户选择全局共享后才用 --create 准备空条目。
set -eu
umask 077

case ${MIRASIM_HOST_PORT:-} in
    ''|*[!0-9]*)
        echo '请在 Mira 项目会话中运行，当前缺少宿主端口。' >&2
        exit 1
        ;;
esac
mira_profile=${MIRASIM_HOME:-"${HOME:-}/.mirasim"}
mira_cli=${mira_profile}/bin/mirasim
if [ ! -x "$mira_cli" ] && ! mira_cli=$(command -v mirasim); then
    echo '找不到当前 Mira 安装提供的 mirasim 命令。' >&2
    exit 1
fi
# Git Bash 的 pwd -W 给原生 Windows 宿主返回盘符路径。
mira_workdir=$(pwd -W 2>/dev/null) || mira_workdir=$PWD

# 官方 mcp list 的 servers 列表含凭证，只向调用方输出匹配状态。
mira_connection_state() {
    { "$mira_cli" ui-cli --port "$MIRASIM_HOST_PORT" mcp list --cwd "$mira_workdir" &&
      printf '\nXJB_MIRA_LIST_OK\n'; } |
        awk '
        /^  "servers": \[\],?$/ { complete = 1; next }
        /^  "servers": \[$/ { listing = 1; next }
        listing && /^  \],?$/ { listing = 0; complete = 1; next }
        listing && /^    \{$/ {
            in_server = 1; name = origin = scope = ownership = ""
            enabled = known = target = limited = incomplete = plugin = unresolved = 0; next
        }
        listing && /^    \},?$/ {
            if (!in_server || !name) invalid = 1
            if (plugin && enabled && unresolved && ownership == "managed") template = 1
            if (name ~ /(^|:)xjb[-_]code$/) {
                if (!known || !origin || !ownership || (scope != "workspace" && scope != "global")) invalid = 1
                if ((origin == "mirasim") != (ownership == "managed")) invalid = 1
                if (ownership == "managed" && (scope == "workspace" || !(name in managed))) {
                    managed[name] = !enabled ? "disabled" : limited ? "limited" : (target && !incomplete && !unresolved) ? "present" : "pending"
                }
            }
            in_server = 0
            next
        }
        listing && in_server {
            if (/^      "name": "/) { split($0, field, "\""); name = field[4] }
            if (/^      "plugin": "xjb-coding@/) plugin = 1
            if (/^      "origin": "/) { split($0, field, "\""); origin = field[4] }
            if (/^      "scope": "/) { split($0, field, "\""); scope = field[4] }
            if (/^      "enabled": (true|false),?$/) { known = 1; enabled = /true/ }
            if (/^      "managed": (true|false),?$/) ownership = /true/ ? "managed" : "native"
            if (/^      "(url|command)": "/ && !/": "[[:space:]]*",?$/) target = 1
            if (tolower($0) ~ /^ +"(url|command|authorization)": "/ && /\$\{/) unresolved = 1
            if (tolower($0) ~ /^ +"authorization": "[[:space:]]*(bearer[[:space:]]*)?",?$/) incomplete = 1
            if (/^      "agents": \[/) limited = 1
        }
        /^}$/ { closed = 1 }
        /^XJB_MIRA_LIST_OK$/ { succeeded = 1 }
        END {
            if (!succeeded || !closed || !complete || listing || in_server || invalid) exit 1
            if (template) printf "template:"
            for (name in managed) states[managed[name]] = 1
            if (states["present"]) print "present"
            else if (states["pending"]) print "pending"
            else if (states["disabled"]) print "disabled"
            else if (states["limited"]) print "limited"
            else print "absent"
        }'
}

mira_check_connection() {
    if ! mira_state=$(mira_connection_state); then
        echo '无法从当前 Mira 宿主确认 MCP 列表，已停止准备连接。' >&2
        exit 1
    fi
    case $mira_state in
        template:*)
            echo 'Mira 的 xjb-coding 插件连接含未展开的变量，跳过该连接。保留已认证的原生连接。'
            mira_state=${mira_state#template:} ;;
    esac
    case $mira_state in
        present) echo 'Mira 已有 xjb-code 配置。请在目标会话用 auth.jwt_token.check 验证身份。'; exit 0 ;;
        pending) echo 'Mira 个人 xjb-code 待补全。需要共享时只在原条目填写 URL 和 Authorization 的 Bearer 密钥。'; exit 0 ;;
        disabled) echo "当前项目生效的 xjb-code 已停用，请在 Mira 查看该条目的开关。" >&2; exit 1 ;;
        limited) echo 'Mira 已有设置了适用范围的 xjb-code，可在该条目查看现有配置。'; exit 0 ;;
    esac
}

# 项目固定项、全局项的项目开关及插件本身的启用状态分别由这两个官方查询返回。
mira_plugin_enabled() {
    mira_args=$(XJB_MIRA_WORKDIR="$mira_workdir" awk 'BEGIN {
        for (i = 1; i < 32; i++) escapes[sprintf("%c", i)] = sprintf("\\u%04x", i)
        escapes["\\"] = "\\\\"; escapes["\""] = "\\\""
        dir = ENVIRON["XJB_MIRA_WORKDIR"]; printf "{\"workdir\":\""
        for (i = 1; i <= length(dir); i++) {
            c = substr(dir, i, 1); printf "%s", (c in escapes ? escapes[c] : c)
        }
        print "\"}"
    }')
    {
        "$mira_cli" ui-cli --port "$MIRASIM_HOST_PORT" call listProjectPlugins --args "$mira_args" &&
            printf '\nXJB_MIRA_PROJECT_OK\n'
        "$mira_cli" ui-cli --port "$MIRASIM_HOST_PORT" call listPlugins &&
            printf '\nXJB_MIRA_PLUGINS_OK\n'
    } | awk '
        /^XJB_MIRA_PROJECT_OK$/ { project_ok = 1; next }
        /^XJB_MIRA_PLUGINS_OK$/ { plugins_ok = 1; next }
        /^        "(pinned|overrides)": \[$/ { group = "project"; depth = 10; next }
        /^      "plugins": \[$/ { group = "installed"; depth = 8; next }
        group {
            match($0, /^ */); indent = RLENGTH; value = substr($0, indent + 1)
            if (indent == depth - 2 && value ~ /^\],?$/) group = ""
            if (indent == depth && value == "{") { id = ""; enabled = installed = native = 0 }
            if (indent == depth + 2) {
                if (value ~ /^"id": "xjb-coding@(direct|xjb-coding-marketplace)",?$/) {
                    split(value, parts, "\""); id = parts[4]
                }
                if (value ~ /^"enabled": true,?$/) enabled = 1
                if (value ~ /^"installed": true,?$/) installed = 1
                if (value ~ /^"origin": "mirasim",?$/) native = 1
            }
            if (indent == depth && value ~ /^\},?$/ && id && enabled) {
                if (group == "project") active[id] = 1
                else if (installed && native) loaded[id] = 1
            }
        }
        END {
            if (project_ok && plugins_ok) for (id in active) if (loaded[id]) exit 0
            exit 1
        }'
}

case "$#:${1:-}" in
    0:) mira_check_connection
        echo '未找到 Mira 个人 xjb-code，未修改配置。已有原生连接可独立使用。'
        exit 0 ;;
    1:--create) ;;
    *) echo '用法：prepare-mira-mcp.sh [--create]' >&2; exit 2 ;;
esac

# saveMcp 会替换同名条目。每个 profile 的首次检查和准备由一个会话完成。
mira_run="$mira_profile/run"
if [ ! -d "$mira_run" ]; then
    echo '无法定位当前 Mira profile 的运行目录。' >&2
    exit 1
fi
if command -v flock >/dev/null 2>&1; then
    exec 9<"$mira_run"
    flock -w 10 9 || exit 1
elif command -v lockf >/dev/null 2>&1; then
    exec 9<"$mira_run"
    lockf -t 10 9 || exit 1
else
    mira_lock="$mira_run/xjb-coding-mcp-setup.lock"
    mira_wait=0
    until mkdir "$mira_lock" 2>/dev/null; do
        if [ "$mira_wait" -ge 10 ]; then
            echo '当前 Mira profile 的连接准备正在运行或被中断，请检查后重试。' >&2
            exit 1
        fi
        mira_wait=$((mira_wait + 1))
        sleep 1
    done
    trap 'rmdir "$mira_lock"' 0
    trap 'exit 1' HUP INT TERM
fi

mira_check_connection
if ! mira_plugin_enabled; then
    echo '无法确认 xjb-coding 已在当前 Mira 项目启用。' >&2
    exit 1
fi

# 查询插件期间用户可能已经配置连接，写入前再核对。
mira_check_connection

# Mira 按默认范围向各引擎投放同一条连接。
if ! "$mira_cli" ui-cli --port "$MIRASIM_HOST_PORT" call saveMcp \
    --args '{"scope":"global","server":{"name":"xjb-code","type":"http","headers":{"Authorization":"Bearer "}}}' >/dev/null ||
    ! mira_state=$(mira_connection_state) || [ "${mira_state#template:}" != pending ]; then
    echo '当前 Mira 宿主未确认生成全局共享的 xjb-code 配置。' >&2
    exit 1
fi
echo '已准备 Mira 全局共享的 xjb-code。请在该条目填写 URL 和 Authorization 的 Bearer 密钥后保存。'
