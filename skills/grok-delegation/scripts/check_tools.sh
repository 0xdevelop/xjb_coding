#!/usr/bin/env bash
# Check delegation prerequisites without installing tools or creating sessions.
set -eu
missing=0
grok_auth_deferred=0

if ! command -v node >/dev/null 2>&1; then
    printf 'Grok Build 委派先决：不满足，缺少 Node.js ≥ 22.13。本次不派发；主 agent 继续当前实现，不等待用户回复。安装：https://nodejs.org/en/download\n'
    exit 2
fi
if ! node -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit(major > 22 || major === 22 && minor >= 13 ? 0 : 1)' 2>/dev/null; then
    printf 'Grok Build 委派先决：不满足，Node.js 需 ≥ 22.13。本次不派发；主 agent 继续当前实现，不等待用户回复。更新：https://nodejs.org/en/download\n'
    exit 2
fi
printf 'Node.js：%s\n' "$(node --version)"

# Arguments are fixed version/help/whoami tokens; never pass task text here.
grok_check_command() {
    node -e '
const { spawnSync } = require("node:child_process");
const [command, ...args] = process.argv.slice(1);
const windows = process.platform === "win32";
const result = spawnSync(windows ? "cmd.exe" : command,
    windows ? ["/d", "/s", "/c", [command, ...args].join(" ")] : args,
    { encoding: "utf8", timeout: 8000, maxBuffer: 262144, windowsHide: true });
if (result.error || result.status !== 0) process.exit(1);
process.stdout.write(result.stdout);
' "$@" 2>/dev/null
}

if ! command -v acpx >/dev/null 2>&1; then
    printf 'acpx：未找到。建议按既有包管理方式安装；官方命令：npm install --global acpx@latest && acpx --version\n'
    missing=1
elif acpx_version=$(grok_check_command acpx --version) && [[ $acpx_version =~ ^v?[0-9]+\.[0-9]+\.[0-9]+([._+-][[:alnum:]._-]+)?$ ]]; then
    printf 'acpx：%s\n' "$acpx_version"
    if acpx_help=$(grok_check_command acpx grok-build --help) && [[ $acpx_help == *'Usage: acpx grok-build '* ]]; then
        printf 'acpx Grok Build 子命令：已识别\n'
    else
        printf 'acpx Grok Build 子命令：未核实，检查本机版本与官方文档：https://github.com/openclaw/acpx\n'
        missing=1
    fi
else
    printf 'acpx：版本命令失败、超时或格式无法识别；保留已有安装并检查。\n'
    missing=1
fi

if ! command -v grok >/dev/null 2>&1; then
    printf 'Grok Build CLI：未找到 grok。安装指引：https://docs.grok.com/build/overview\n'
    missing=1
else
    if grok_version=$(grok_check_command grok --version) && [[ $grok_version =~ ^grok[[:space:]]+([0-9]+\.[0-9]+\.[0-9]+)([[:space:]]|$) ]]; then
        printf 'Grok Build CLI：%s\n' "${BASH_REMATCH[1]}"
    else
        printf 'Grok Build CLI：版本命令失败、超时或格式无法识别。\n'
        missing=1
    fi
    if grok_acp=$(grok_check_command grok agent stdio --help) && [[ $grok_acp == *'Usage: grok agent stdio '* ]]; then
        printf 'Grok Build ACP 入口：已识别，尚未握手\n'
    else
        printf 'Grok Build ACP 入口：未核实，检查 CLI 版本：https://docs.grok.com/build/cli/headless-scripting\n'
        missing=1
    fi
    # 部分版本把未知的子命令当成提示词，按当前 CLI 的命令表选择只读检查。
    grok_whoami_pattern=$'\n''[[:blank:]]+([[:alnum:]_-]+\|)*whoami([|[:space:]]|$)'
    if ! grok_help=$(grok_check_command grok --help) || [[ $grok_help != *'Usage: grok '* || $grok_help != *'Commands:'* ]]; then
        printf 'Grok Build 命令表未核实，认证未核实。\n'
        missing=1
    elif [[ ! $grok_help =~ $grok_whoami_pattern ]]; then
        printf '当前 Grok CLI 未列出 whoami，未检查登录。获准独立委派时由原 ACP 连接核验认证，失败即停止。\n'
        grok_auth_deferred=1
    elif grok_auth=$(grok_check_command grok whoami --format json); then
        if grok_auth_state=$(printf '%s' "$grok_auth" | node -e '
let text = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", chunk => text += chunk);
process.stdin.on("end", () => {
    try {
        const status = JSON.parse(text);
        if (typeof status.isAuthenticated !== "boolean") process.exit(1);
        process.stdout.write(status.isAuthenticated ? "authenticated" : "unauthenticated");
    } catch { process.exit(1); }
});' 2>/dev/null); then
            if [[ $grok_auth_state == authenticated ]]; then
                printf 'Grok Build 认证：CLI 报告已认证\n'
            else
                printf 'Grok Build 认证：CLI 报告未登录。建议用户在实际执行机器运行：grok login\n'
                missing=1
            fi
        else
            printf 'Grok Build 认证：状态格式无法识别，认证未核实；未输出原始响应。\n'
            missing=1
        fi
    else
        printf 'Grok Build 认证：状态命令失败或超时，认证未核实。\n'
        missing=1
    fi
fi

if [[ $missing != 0 ]]; then
    printf 'Grok Build 委派先决：不满足或未核实。已提醒，本次不派发；主 agent 继续当前实现，不等待用户回复。\n'
    exit 2
fi
if [[ $grok_auth_deferred == 1 ]]; then
    printf 'Grok Build 委派工具已识别，认证待 ACP 核验。尚未派发任务。\n'
else
    printf 'Grok Build 委派先决：检查通过。仅核对环境，尚未派发任务。\n'
fi
