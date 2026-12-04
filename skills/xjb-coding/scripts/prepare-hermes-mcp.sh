#!/bin/sh
# 把 Hermes 插件设置的两个 profile 引用接入原生 HTTP 连接。密钥只由 Hermes 展开。
set -eu
umask 077

hermes_has_config() {
    if hermes_error=$(hermes config get "$1" 2>&1 >/dev/null); then
        return 0
    fi
    case $hermes_error in
        "Config key not set: $1") return 1 ;;
        *) printf '无法读取当前 Hermes profile 的设置项 %s。\n' "$1" >&2; return 2 ;;
    esac
}

hermes_preserve_native_connection() {
    if hermes_has_config mcp_servers.xjb-code; then
        echo '沿用当前 Hermes profile 已有的 xjb-code。'
        exit 0
    else
        [ "$?" -eq 1 ] || exit 1
    fi
}

hermes_preserve_native_connection
for hermes_key in XJB_CODING_HERMES_MCP_URL XJB_CODING_HERMES_MCP_API_KEY; do
    if hermes_has_config "$hermes_key"; then
        # Hermes 对已声明但值为空的项也返回成功。仅判断原生 JSON 是否含非空字符串。
        if hermes config get "$hermes_key" --json 2>/dev/null |
            awk '/^".+"$/ && $0 !~ /^"[[:space:]]*"$/ { filled = 1 } END { exit !filled }'; then
            continue
        fi
    else
        [ "$?" -eq 1 ] || exit 1
    fi
    echo '私有连接可在 Hermes 插件设置中填写服务地址和 API key。当前可使用文档模式。'
    exit 0
done

hermes_config_path=$(hermes config path)
case $hermes_config_path in
    /* | [A-Za-z]:[\\/]*) ;;
    *) echo 'Hermes 未返回当前 profile 的绝对配置路径。' >&2; exit 1 ;;
esac
hermes_lock="${hermes_config_path}.xjb-coding-setup.lock"
# 描述符锁随进程退出释放，连接准备被强制中断后可以重试。
if command -v flock >/dev/null 2>&1; then
    exec 9>>"$hermes_lock"
    flock -n 9 || { echo '当前 Hermes profile 正在准备连接，下次继续。' >&2; exit 1; }
elif command -v lockf >/dev/null 2>&1; then
    exec 9>>"$hermes_lock"
    lockf -s -t 0 9 || { echo '当前 Hermes profile 正在准备连接，下次继续。' >&2; exit 1; }
else
    hermes_lock="${hermes_lock}.d"
    if ! mkdir "$hermes_lock" 2>/dev/null; then
        printf '无法取得设置锁 %s。若上次异常退出，核实进程已结束后可移除这个空目录。\n' "$hermes_lock" >&2
        exit 1
    fi
    trap 'rmdir "$hermes_lock"' 0
    trap 'exit 1' HUP INT TERM
fi
hermes_preserve_native_connection

hermes config set mcp_servers.xjb-code '{"url":"${XJB_CODING_HERMES_MCP_URL}","headers":{"Authorization":"Bearer ${XJB_CODING_HERMES_MCP_API_KEY}"},"strict_redirect_headers":true}' >/dev/null
hermes_has_config mcp_servers.xjb-code
echo '已接入当前 Hermes 插件的两项设置。新开会话后可核对 xjb_code 身份。'
