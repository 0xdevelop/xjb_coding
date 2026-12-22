# Runloop 接单与续做

`--tick` 是宿主的一轮有界推进；需要持久化定时调度、Dashboard 下发事项或手机接单时，使用 xjb_code 的原生 Go `runloop` 执行端。服务端保存目标与轮次，本机 CLI 执行工作，Skill 提供步骤和约束。不要另写 Python 调度器或在 Skill 中复制状态库。

先核对已绑定项目和同版 `xjb_code` 执行端。执行端从自己的环境读取 `XJB_CODE_URL`（无需重定向的最终 MCP 地址，仅 `localhost`、`127.0.0.1`、`::1` 可用 HTTP，远端须用 HTTPS）和 `XJB_CODE_API_KEY`（原始 API key 或服务签发的 JWT，程序自动加 `Bearer`）。不向子进程传递该密钥变量。宿主中的 MCP 连接须独立核对。缺少配置时说明所需信息，由用户维护，不擅自改环境。

本机须已安装并登录所选宿主 CLI，能从 `PATH` 找到它或用 `--executable` 指定路径。把示例目录和 `PROJECT_UUID` 换成已授权的项目路径与对应项目 ID。

```sh
xjb_code runloop --project /absolute/project --project-id PROJECT_UUID --host codex
```

`--host claude` / `--host hermes` 切换宿主；`--skill /absolute/SKILL.md` 指定此 Skill；`--once` 至多接一单退出。宿主和项目路径必须由本机执行端明确配置，微信文字不能自行切换到任意本地目录。执行端跟随既有宿主权限，不绕过审批。

## 从工作台查目标与轮次

在「目标与调度」先选项目，再点「新建调度」。`runloop.create` 创建的配置用 `job_id` 标识。执行目标选 `goal`，需要目标正文和执行宿主。状态汇报选 `report`，需要本人在同项目已连接的微信账号。查看配置和执行记录见[只读查询示例](mcp.md#从工作台核对执行情况)。

1. 分别翻页查 `runloop.list` 和 `runloop.runs`，按同一项目的 `job_id` 匹配。后者的入参只有 `project_id`、`limit` 和 `offset`。查某个目标时先筛选轮次再分页，首批未命中仍要查后续页。历史轮次缺少配置关联时从「全部执行记录」核对。
2. 对照 `project.list` 的目标指标，只计 `goal`。待执行包括 `queued` 轮次和已启用但从未生成轮次的目标。执行中为 `running`，阻塞合计 `blocked`、`failed`、`interrupted`。投递状态与执行结果分开看。
3. 暂停后续调度用 `runloop.set_enabled` 传 `job_id` 和 `enabled=false`。取消当前轮次用 `runloop.cancel` 传 `run_id`。阻塞、失败或中断后核实现场，由归属人或管理员用「补充并继续」或 `runloop.resume` 传原 `run_id` 和 `message`。操作前核对授权，响应丢失先读回原记录。

## 执行端接单

执行端负责 `runloop.claim`、`runloop.heartbeat` 和 `runloop.finish`。子进程不重复领取或回写。调度租约、任务的 `claim_id` 和会话的 `memory_record_id` 分别使用。收到带 `run_id` 和结果文件路径的目标时，按以下步骤执行。

1. 读取目标项目指令，恢复、锁与存档统一按 `start_coding.md` §0、§6、§7 和 `AGENT_COLLABORATION.md` 执行；不要因为执行端已创建 `.auto_coding/runloop/` 就覆盖或重新初始化整个工作区。
2. 每次 tick 按 `start_coding.md` §7.3 核对原项目、任务与执行现场。前轮 `summary`、`evidence` 和 `continuation` 是历史输入，按最新要求核实后再推进。指定的 controller 按 §0.1 接回离线批次，worker 沿用原分工。Web 调试按 web-browser-debug 选择实际可用浏览器。
3. 先查已有决定与授权。仅实质越界或缺少必须由人决定的信息时，将具体问题写入 `summary`，状态返回 `blocked`；合理技术选择自主处理。能继续则返回 `continue` 并保存明确断点，不能将等待结束当成用户同意。法律条款确认、用户空间接管等真实安全要求仍须满足。
4. 在 `evidence` 写清本轮检查的对象、动作与结果，注明复用依据。继续执行时把尚未完成的一步留给 `continuation`。按实际状态写入执行端指定的 JSON 文件，并输出同一份 JSON：

```json
{"status":"succeeded","summary":"完成内容","evidence":"真实步骤、结果及产物位置","continuation":""}
```

`succeeded` 必须有证据；`continue` 必须有 `continuation`。未完成可返回 `failed` / `blocked`。执行端负责租约和回写，agent 不另行 claim/finish 同一个 run，避免双重接单。断点保留用户关键原话及出处、确认边界、否决路线、验收和已有验证记录；Git 状态只核对文件事实，不覆盖需求、架构或授权。进程生命周期和临时目录服从当前用户及目标项目约定。checkpoint 不要求 commit / push。commit、push 与发版按 `start_coding.md` §7.2 的场景判断，已有授权不重复索要；部署另按用户授权。未授权不妨碍保存断点。

用户主动使用 Runloop 时，目标、摘要、断点和证据会存入其配置的 xjb_code 服务；绑定微信后，相应文字和工作状态会通过微信传输。不要将凭证或不必要的源码放进这些字段。

微信采用 Hermes 支持的个人 ClawBot / iLink 协议，Go 后台直接接入，无需安装 Python 网关。Dashboard 扫码后普通文字创建目标，“状态”查询进展，`/继续 RUN_ID 补充说明` 恢复；同一账号只由一个接收实例管理。

完整部署、状态和验收边界见 xjb_code 的 [Runloop 文档](https://github.com/0xdevelop/xjb_code/blob/latest/docs/ability_runloop.md)及 [Weixin 文档](https://github.com/0xdevelop/xjb_code/blob/latest/docs/ability_weixin.md)。按[服务版本](mcp.md#先找当前服务的接口)核对同版文档。宿主已支持的命令适配不等于在当前机器验收通过，分别记录 Codex / Claude / Hermes 的实际结果。
