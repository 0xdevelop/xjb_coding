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
case ${MIRASIM_SESSION_KEY:-} in
    *:?*) mira_agent=${MIRASIM_SESSION_KEY%%:*} ;;
    *) echo '请在目标 Mira 智能体会话中运行，无法确认当前引擎。' >&2; exit 1 ;;
esac
case $mira_agent in
    ''|*[!a-z0-9_-]*) echo '无法识别当前 Mira 会话的引擎。' >&2; exit 1 ;;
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
        awk -v agent="$mira_agent" '
        /^  "servers": \[\],?$/ { complete = 1; next }
        /^  "servers": \[$/ { listing = 1; next }
        listing && /^  \],?$/ { listing = 0; complete = 1; next }
        listing && /^    \{$/ {
            in_server = 1; name = origin = scope = ""; enabled = known = target = 0
            allowed = 1; agents = 0; next
        }
        listing && /^    \},?$/ {
            if (!in_server || !name) invalid = 1
            if (name ~ /(^|:)xjb[-_]code$/) {
                if (!known || !origin || (scope != "workspace" && scope != "global")) invalid = 1
                if (origin == agent && enabled && target) native_present = 1
                if (origin == "mirasim" && (scope == "workspace" || !(name in managed))) {
                    managed[name] = !enabled ? "disabled" : !allowed ? "excluded" : target ? "present" : "pending"
                }
            }
            in_server = 0
            next
        }
        listing && in_server {
            if (/^      "name": "/) { split($0, field, "\""); name = field[4] }
            if (/^      "origin": "/) { split($0, field, "\""); origin = field[4] }
            if (/^      "scope": "/) { split($0, field, "\""); scope = field[4] }
            if (/^      "enabled": (true|false),?$/) { known = 1; enabled = /true/ }
            if (/^      "(url|command)": "[^"]/) target = 1
            if (/^      "agents": \[/) { allowed = 0; agents = /\[$/ }
            if (agents && /^        "/) { split($0, field, "\""); if (field[2] == agent) allowed = 1 }
            if (/^      \],?$/) agents = 0
        }
        /^}$/ { closed = 1 }
        /^XJB_MIRA_LIST_OK$/ { succeeded = 1 }
        END {
            if (!succeeded || !closed || !complete || listing || in_server || invalid) exit 1
            for (name in managed) states[managed[name]] = 1
            if (native_present || states["present"]) print "present"
            else if (states["pending"]) print "pending"
            else if (states["disabled"]) print "disabled"
            else if (states["excluded"]) print "excluded"
            else print "absent"
        }'
}

# Mira 的管理列表只读取 Claude 和 Codex 的原生文件。Grok 自己的连接由其 CLI 合并各作用域。
mira_grok_private_state() {
    mira_grok=${MIRASIM_GROK_BIN:-grok}
    { "$mira_grok" mcp list --json 2>/dev/null && printf '\nXJB_GROK_LIST_OK\n'; } |
        awk '
        /^\[\]$/ { closed = 1; next }
        /^\[$/ { listing = 1; next }
        listing && /^  \{$/ { item = 1; named = match_name = known = enabled = 0; next }
        listing && /^  \},?$/ {
            if (!item || !named || (match_name && !known)) invalid = 1
            if (match_name) { if (enabled) present = 1; else disabled = 1 }
            item = 0; next
        }
        item && /^    "name": "/ { named = 1; match_name = /"([^"]*:)?xjb[-_]code",?$/ }
        item && /^    "enabled": (true|false),?$/ { known = 1; enabled = /true/ }
        listing && /^\]$/ { listing = 0; closed = 1 }
        /^XJB_GROK_LIST_OK$/ { succeeded = 1 }
        END {
            if (!succeeded || !closed || listing || item || invalid) exit 1
            print present ? "present" : disabled ? "disabled" : "absent"
        }'
}

mira_check_connection() {
    if ! mira_state=$(mira_connection_state); then
        echo '无法从当前 Mira 宿主确认 MCP 列表，已停止准备连接。' >&2
        exit 1
    fi
    if [ "$mira_agent" = grok ] && [ "$mira_state" != present ]; then
        if ! mira_native=$(mira_grok_private_state); then
            echo '无法通过当前 Grok Build 的 mcp list 确认原生连接。请在该引擎的 Mira 会话内重试。' >&2
            exit 1
        fi
        case $mira_native in
            present) mira_state=present ;;
            disabled) echo 'Grok Build 的原生 xjb-code 已停用，请查看 Grok 原配置。' >&2; exit 1 ;;
        esac
    fi
    case $mira_state in
        present) echo "当前 Mira 的 $mira_agent 引擎已有 xjb-code 配置。"; exit 0 ;;
        pending) echo "当前 Mira 的 $mira_agent 已有待补全的 xjb-code，请在原条目填写 URL 和 Authorization 的 Bearer 密钥后保存。"; exit 0 ;;
        disabled) echo "当前项目生效的 xjb-code 已停用，请在 Mira 查看该条目的开关。" >&2; exit 1 ;;
        excluded) echo "当前项目生效的 xjb-code 限定了其他引擎。如需共用，请在 Mira 将 $mira_agent 添加到该条目的智能体范围。" >&2; exit 1 ;;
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
    } | awk -v agent="$mira_agent" '
        /^XJB_MIRA_PROJECT_OK$/ { project_ok = 1; next }
        /^XJB_MIRA_PLUGINS_OK$/ { plugins_ok = 1; next }
        /^        "(pinned|overrides)": \[$/ { group = "project"; depth = 10; next }
        /^      "plugins": \[$/ { group = "installed"; depth = 8; next }
        group {
            match($0, /^ */); indent = RLENGTH; value = substr($0, indent + 1)
            if (indent == depth - 2 && value ~ /^\],?$/) group = ""
            if (indent == depth && value == "{") { id = ""; enabled = installed = native = agents = 0; allowed = 1 }
            if (indent == depth + 2) {
                if (value ~ /^"id": "xjb-coding-mira@(direct|xjb-coding-marketplace)",?$/) {
                    split(value, parts, "\""); id = parts[4]
                }
                if (value ~ /^"enabled": true,?$/) enabled = 1
                if (value ~ /^"installed": true,?$/) installed = 1
                if (value ~ /^"origin": "mirasim",?$/) native = 1
                if (value ~ /^"agents": \[/) { allowed = 0; agents = value ~ /\[$/ }
                if (value ~ /^\],?$/) agents = 0
            }
            if (agents && indent == depth + 4 && value ~ /^"/) {
                split(value, parts, "\""); if (parts[2] == agent) allowed = 1
            }
            if (indent == depth && value ~ /^\},?$/ && id && enabled && allowed) {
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

mira_check_connection
if ! mira_plugin_enabled; then
    echo "无法确认 xjb-coding-mira 已在当前 Mira 项目为 $mira_agent 启用。" >&2
    exit 1
fi

# 查询插件期间用户可能已经配置连接，写入前再核对。
mira_check_connection

# 仅向触发准备的引擎投放，避免覆盖其他引擎的原生连接。
mira_args=$(printf '{"scope":"global","server":{"name":"xjb-code","type":"http","headers":{"Authorization":"Bearer "},"agents":["%s"]}}' "$mira_agent")
if ! "$mira_cli" ui-cli --port "$MIRASIM_HOST_PORT" call saveMcp \
    --args "$mira_args" >/dev/null ||
    ! mira_state=$(mira_connection_state) || [ "$mira_state" != pending ]; then
    echo "当前 Mira 宿主未确认生成 $mira_agent 的全局个人 xjb-code 配置。" >&2
    exit 1
fi
echo "已为 $mira_agent 准备全局个人 xjb-code。请在 Mira 的该条目点编辑，填写 URL 和 Authorization 的 Bearer 密钥后保存。"
