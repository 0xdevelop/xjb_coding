---
name: grok-delegation
description: 在明确指定 Grok Build 接手有界任务或核查 Grok 委派能力时使用。通过 acpx grok-build 创建或继续独立会话。查询安装、配置和普通 CLI 用法走 agent-cli，检查环境不会派发任务。
---

# Grok Build 任务委派

先看当前宿主是否已提供目标 Grok 会话。能按原约定委派时复用它，不为同一任务再开一个 ACP 会话。需要本机独立委派时，使用 acpx 内置的 `grok-build`，对应 `grok agent stdio`。桌面启动器 `grok-build` 与终端命令 `grok` 用途不同。

## 哪些情况可执行

- 独立委派的环境检查用 [scripts/check_tools.sh](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/grok-delegation/scripts/check_tools.sh)，只核对 Node.js、acpx 和当前 Grok CLI 的版本与命令。仅在帮助中列出 `whoami` 时读取认证布尔值。缺少该命令时，认证留给已获准的 ACP 会话核验。已有命令报错、返回格式异常或明确未登录时停止委派。各项检查限 8 秒，不显示账户或凭据，不创建会话。Mira 已有的 Grok 会话无需 acpx。
- 派发前确认委派和内容共享已获授权，主 agent 负责需求、架构和最终验收。在目标项目已忽略的 `tmp/` 写一份简短任务说明，包含可共享的需求原话、基线、允许改动的文件、范围外事项、现有调试入口、验收命令和结果格式。禁止扩大权限、另建调试流程或二次委派。
- 同一任务沿用原工作目录与会话名，不同任务用不同名称。acpx 的 `sessions ensure` 可能复用父目录会话。脚本用 `sessions show` 回读工作目录、会话名和关闭状态，核对失败时不发送任务。

## 调用

从当前安装的 Skill 目录定位 [scripts/dispatch.sh](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/grok-delegation/scripts/dispatch.sh)。以下示例用于已有写入授权和限定策略的任务，路径和会话名按实际替换。

```bash
bash /path/to/grok-delegation/scripts/dispatch.sh \
  --cwd /path/to/project --task /path/to/project/tmp/grok-review.md \
  --session project-review-1 --write --permission-policy /path/to/confirmed-policy.json
```

- 只读任务去掉 `--write` 和 `--permission-policy`。默认只自动批准读与搜索，其余非交互请求拒绝。写任务使用已确认的 acpx 策略，检查允许的工具和未匹配项，不允许默认批准或全量通配。策略和 `--cwd` 无法限制所有文件路径或命令参数，沿用项目已有隔离方式。
- 脚本自行核验环境，无需先跑一次检查。确认目标会话后，用 `-s` 指定会话、`-f` 提交一次任务文件。创建或恢复会话和发送任务都使用 `--auth-policy fail` 并关闭标准输入，默认超时分别为 30 和 600 秒，可通过 `--init-timeout` 和 `--timeout` 调整。
- Windows 使用已有 Git Bash。按本机帮助和 [acpx 权限说明](https://github.com/openclaw/acpx/blob/main/docs/permissions.md)、[会话管理](https://github.com/openclaw/acpx/blob/main/docs/session-control.md)、[Grok 官方 ACP 说明](https://docs.grok.com/build/cli/headless-scripting) 核对实际行为。不套用示例里的全自动批准参数。

## 缺项与恢复

- 缺少工具时按需提供 [Node.js](https://nodejs.org/en/download)、[acpx](https://github.com/openclaw/acpx/blob/main/docs/install.md)、[Grok Build](https://docs.grok.com/build/overview) 或 [Git Bash](https://gitforwindows.org/) 官方入口。只有获准在 Ubuntu 安装时才按 [ubuntu-shell-tools](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/ubuntu-shell-tools/SKILL.md) 处理。用户不安装则由主 agent 继续，检查过程不下载、不改配置。
- 仅缺 acpx 且已获准用原生 Grok 做单次任务时，按 [agent-cli](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/references/agents/grok-build-official.md) 核对 `grok --prompt-file`、工具权限和 MCP 范围。不能保留原授权、会话或写入限制时不切换，不通过旧客户端重发。
- 创建会话失败时任务文件还未发送。发送后断线、超时或被拒时，先查 `acpx --cwd /path/to/project grok-build status -s project-review-1`、原会话和 `git diff`。需要且获准取消时用同一目标的 `cancel -s project-review-1`。未确认停止前不重发、不同时改同一部分。
- 主 agent 回读实际差异，运行约定验证，分别报告已完成和未验项。沿用原项目的任务与断点，不为委派初始化工作流或另建账本。
