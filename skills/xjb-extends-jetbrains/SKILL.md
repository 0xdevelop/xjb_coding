---
name: xjb-extends-jetbrains
description: Use JetBrains official documentation to run and debug projects in GoLand, IntelliJ IDEA, WebStorm, PyCharm, and other JetBrains IDEs on Windows, macOS, and Linux. Use for IDE Run/Debug configurations, shared .run files, keymaps, and controlling the correct project window; browser page debugging uses web-browser-debug.
metadata:
  version: "0.1.0"
---

# xjb-extends-jetbrains

本页仓库链接供人工浏览；执行时优先从本次加载的插件目录读取 URL 中 `blob/latest/` 后的同路径文件，不依赖固定安装目录或线上正文。单独安装时，URL 中 `skills/xjb-extends-jetbrains/` 对应当前 Skill 目录。

## 官方知识来源

先读取 [官方知识库入口](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-extends-jetbrains/references/official-docs.md)，再按当前 IDE 产品、版本、操作系统和 Keymap 打开对应官方说明。GoLand 链接只用于 GoLand；其他产品从官方文档首页选择，不猜测跨产品快捷键或配置行为。

官方已有的操作说明只引用，不复制手册，不另造教程或维护快捷键表。只加载本次运行、调试或配置问题涉及的说明；链接由仓库现有上游检查流程维护。

## 目标项目的集成约定

- 确认目标 IDE 缺失时提示[官方产品下载入口](https://www.jetbrains.com/products/)。用户不下载时沿用项目已有的调试入口，继续核对配置、日志和服务响应。项目限定 IDE 的步骤保留未验项，不另起服务。

- 先按[调试与联调](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/.auto_coding/AGENT_COLLABORATION.md#调试与联调)核对项目已有的 MCP、CLI 和已授权界面入口。查任务、验收记录或本地配置时，直接从对应入口读取。需要操作 IDE 窗口时按 [computer-use](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/computer-use/SKILL.md) 复用现有授权，禁止用系统脚本试探窗口来触发额外授权。

- 逐个核对目标 IDE、版本和项目。宿主已连接该 IDE 的 MCP 时，用实际提供的项目或运行配置查询核实目标。只有文件任务时可用该产品支持的 CLI 并回读产物。JBR 启动、帮助可读、CLI 文件处理、MCP 连通及 Run/Debug 成功分别报告。某个产品的成功不能推及其他 IDE。

- 先检查目标项目现有 `.run/*.run.xml` 和 IDE 中已保存的运行配置，核对当前 Run/Debug 选择器中的配置名、工作目录、参数及目标进程，复用已确认的配置。缺失时按官方配置文档排查 SDK、插件、信任状态与项目根；需要新增配置时遵守目标项目约定和用户授权，不固定配置名或另造启动器。
- Go 调试用 IDE 已有的 Debug。不在项目 `tmp/` 另设 `GOCACHE`、`GOMODCACHE` 或 `go-build`。调试进程自带编译缓存，再开一份只是多堆一份。
- 配置保留 `$PROJECT_DIR$` 等 IDE 宏，不写当前电脑绝对路径或凭证。跨平台核对当前 IDE 的 SDK / 运行时、工作目录和实际配置，不能凭 macOS 成功宣称 Windows/Linux 已实测。
- 多项目窗口并存时，每次运行/停止/重启前核对目标窗口项目路径、配置名与进程。只控制被授权的项目窗口；无法限定到窗口时不要通过反复激活整个应用抢占用户操作。用户要求取消控制时停止动作并释放控制会话。
- 快捷键以当前 IDE、操作系统和实际 Keymap 为准，不推广个人快捷键经验。操作前确认对应动作；没有明确快捷键时使用可见的 Run/Debug 动作，仍须遵守当前用户对桌面控制的授权。
- 端口/PID/父进程用于核对目标；重启后按目标项目约定核对新 PID、启动时间和必要日志，不能用端口可用代替重启成功。IDE 启动成功、进程存在、HTTP 可用和业务流程通过分别验收。进程生命周期服从当前用户和项目约定，只处理本次任务获授权的进程，保留用户原有运行会话。

## 与浏览器调试的边界

IDE 的配置、启动、停止、调试和窗口选择属于本 Skill。需要验证 Web 页面时，另用可用的 web-browser-debug；单独安装本 Skill 也能处理 IDE 调试，不依赖浏览器 Skill。
