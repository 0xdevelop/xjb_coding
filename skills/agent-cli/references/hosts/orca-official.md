# Orca 宿主

在运行 Orca 的目标机器使用随桌面应用提供的 CLI。macOS 和 Windows 的命令名是 `orca`，Linux 是 `orca-ide`。确认版本及当前运行实例后再选工作树。macOS 如果命令行入口未注册，可在确认已安装时使用应用包里的 `Contents/Resources/bin/orca`。[官方 CLI 概览](https://api.onorca.dev/docs/cli/overview)

| 想确认什么 | 只读命令 |
| --- | --- |
| 桌面宿主是否就绪 | `orca status --json` |
| 哪个 worktree 对应目标项目 | `orca worktree list --json`，在该目录可用 `orca worktree current --json` |
| 该宿主现有的终端和插件 | `orca terminal list --json`、`orca plugin list --json` |
| 与当前安装版本配套的使用指南 | `orca skills get orca-cli`、`orca skills get orca-cli --reference references/plugins.md` |

**MCP 来源与运行位置。** `orca mcp list --json` 显示所选 host 配置的服务，包含传输方式、来源插件等信息。界面入口是该 host 的 Settings → MCP servers。插件可用 `contributes.mcpServers` 提供 URL 服务或 stdio 命令；在插件、智能体和工作区都已启用时，从对应的新会话核验工具。已运行的终端可能仍沿用旧的清单。URL 的位置取决于服务实际部署；配对的 Remote Orca Server 有它自己的一份清单。[官方 MCP 配置](https://api.onorca.dev/docs/agents/mcp-servers) · [插件声明规范](https://github.com/stablyai/orca/blob/main/docs/reference/plugin-authoring.md)

Orca 的 CLI 在已连接宿主执行。查看其 MCP 清单是一次宿主查询，不能据此将 `orca` 作为其他客户的 stdio MCP 服务。用已注册的插件服务时只调用当前所需工具。查看使用说明或连接清单无需桌面录制。

随包原文包含 CLI、MCP 和插件作者指南。[文件与提交清单](../upstream/hosts/orca/SOURCE.json)
