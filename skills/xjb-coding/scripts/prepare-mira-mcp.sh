#!/bin/sh
# 为当前 Mira 会话准备用户可编辑的 xjb-code 连接。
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
        listing && /^    \{$/ { in_server = 1; named = 0; next }
        listing && /^    \},?$/ {
            if (!in_server || !named) invalid = 1
            in_server = 0
            next
        }
        listing && in_server && /^      "name": "/ {
            named = 1
            if ($0 ~ /"([^"]*:)?xjb[-_]code",?$/) present = 1
        }
        /^}$/ { closed = 1 }
        /^XJB_MIRA_LIST_OK$/ { succeeded = 1 }
        END {
            if (!succeeded || !closed || !complete || listing || in_server || invalid) exit 1
            print present ? "present" : "absent"
        }'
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
            if (indent == depth && value == "{") { id = ""; enabled = 0; installed = 0; native = 0 }
            if (indent == depth + 2) {
                if (value ~ /^"id": "xjb-coding-mira@(direct|xjb-coding-marketplace)",?$/) {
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

if ! mira_state=$(mira_connection_state); then
    echo '无法从当前 Mira 宿主确认 MCP 列表，已停止准备连接。' >&2
    exit 1
fi
if [ "$mira_state" = present ]; then
    echo 'Mira 或项目使用的智能体已有 xjb-code 配置。'
    exit 0
fi
if ! mira_plugin_enabled; then
    echo '无法确认 xjb-coding-mira 已在当前 Mira 项目启用。' >&2
    exit 1
fi

# 查询插件期间用户可能已经配置连接，写入前再核对。
if ! mira_state=$(mira_connection_state); then
    echo '无法从当前 Mira 宿主确认 MCP 列表，已停止准备连接。' >&2
    exit 1
fi
if [ "$mira_state" = present ]; then
    echo 'Mira 或项目使用的智能体已有 xjb-code 配置。'
    exit 0
fi

# 在用户作用域留下空地址和预置授权头，真实密钥由用户在 Mira 中填写。
if ! "$mira_cli" ui-cli --port "$MIRASIM_HOST_PORT" call saveMcp \
    --args '{"scope":"global","server":{"name":"xjb-code","type":"http","headers":{"Authorization":"Bearer "}}}' >/dev/null ||
    ! mira_state=$(mira_connection_state) || [ "$mira_state" != present ]; then
    echo '当前 Mira 宿主未确认生成全局个人 xjb-code 配置。' >&2
    exit 1
fi
echo '已准备全局个人 xjb-code。请在 Mira 的该条目点编辑，填写 URL 和 Authorization 的 Bearer 密钥后保存。'
