# 按场景查 xjb_code MCP

需要选方法、填参数或核对返回值时查本页。什么时候可以写、领取或交接，按主引擎 `.auto_coding/start_coding.md` §0、§1、§7 执行。查阅本身不创建项目、实例、会话或任务。

## 先找当前服务的接口

1. 看原连接在当前会话实际提供的工具及 `inputSchema`。本页用业务原名，如 `task.get`。Grok CLI 可见 `task_get`，宿主还可能加命名空间。选择该连接实际暴露的名称。直接调用宿主工具只填参数对象，如 `{"task_id":"<原任务 ID>"}`。不要再嵌套 `tools/call` 或把 schema 当参数。
2. 按服务端 `serverInfo.version` 或已核实的部署提交，查 **xjb_code 同版** [生成的接口索引](https://github.com/0xdevelop/xjb_code/blob/latest/xjb_docs/api_methods.md)。公开链接指向最新版，运行版不同时把 `latest` 换成对应标签或提交。插件版本不能代替服务版本。已有服务仓时在该仓把 `service_ref` 设为已核实的服务标签或提交。以下命令读取 `task.lock` 完整条目。

   ```sh
   git show "${service_ref:?指定服务标签或提交}:xjb_docs/api_methods.md" | awk '/^##? [0-9.]+ / {show = ($NF == "task.lock")} show'
   ```

3. 部署在 Debug 或 Test 模式且已启用 API Lab 时，也可在该测试界面的地址查 `/docs_api`。它先读服务工作目录的 `xjb_docs/api_methods.md`，再回退到内嵌文档，仍须核对版本。Release 模式没有这个入口。带 `mcpHidden` 和 `exampleArguments` 的 API Lab 按协议筛选，预填与文档共用示例。示例里的项目、实例、领取编号和审批选项须按实际任务替换。旧版表单可能混列其他协议的方法或填入空的可选字段。宿主仍以当前连接的 `tools/list` 和 `inputSchema` 为准。
4. 阅读对应方法的说明、`required`、`properties`、枚举与约束。用当前 MCP 声明复核类型，再看调用身份和状态是否满足业务条件。示例中的占位值须按真实值替换。`enabled` 是布尔值，`options` 是字符串数组。版本不明或声明不一致时，先核实受影响的方法，保留可用的只读能力。

服务端 `gen_api_docs.sh` 从 `xjb_ability.LoadAbilityAPIMethods` 加载的注册表生成多协议接口索引。[MCP 适配器](https://github.com/0xdevelop/xjb_code/blob/latest/xjb_api/xjb_api_mcp/xjb_supported_methods_adapter.go) 会过滤 `MCPHidden` 方法，工具的 `inputSchema` 还会移除通用入参 `jwt_token`。索引没有完整返回 schema。字段不明时查同版方法处理函数、返回结构和真实回执，勿靠写操作探测。维护时只更新受影响的场景，不随包复制方法表。

## 连接与身份

- 以下账号和实例协同依赖服务启用 `auth_cfg.auth_type=jwt` 鉴权。`bridge` 或关闭鉴权不会建立这里所需的用户身份。在原连接调用 `auth.jwt_token.check`，入参 `{}`，核对 `user.user_id`、`user.role`、`auth_source`、`device_id`。`test` 只能说明服务可达。`auth_source=api_key` 不能证明使用了哪把密钥。
- 账号凭证由该连接的 `Authorization: Bearer` 头提供，不传 `jwt_token`。优先使用当前引擎已授权的独立密钥。仅在用户明确授权时才共用连接。`auth.api_key.*` 不向 MCP 发布，密钥由用户登录 Dashboard 管理。
- 公司项目对实例内已认证账号开放读取，个人项目仅活跃成员可读，管理员也遵守。能读不代表能写。任务、需求的编辑受归属和角色限制，执行操作另验实例，技能目录写入限管理员。
- 下表列出当前场景实际需要的字段，包含工作流要求的项目和会话归属。**实例凭据**指同一次 `agent.create` 返回的 `agent_id` 和 `agent_token` 两个独立参数。只交给原连接中声明它们的方法。服务核验账号、认证来源、设备、密钥和实例所属项目。多个实例即使获准共用连接，也各自登记，不能共用实例凭据。私有令牌不写入任务、日志、断点或交接。

## 找回上下文或首次开工

| 场景 | 方法和参数 | 读回与判断 |
|---|---|---|
| 已有会话 | `session.restore` 传 `session_id` | 读 `project_id`、`session_id`、`memory_record_id`、`content`。返回 `null` 表示尚无快照，仍从原任务核对归属。业务会话 ID 来自 `session.create`，勿用宿主线程或传输连接 ID |
| 确认项目 | `project.get` 传 `project_id`。未绑定按[项目识别](projects.md)用 `project.list` 传 `repository` | 核对项目 ID、仓库和可见性，列表按 `limit`、`offset` 翻页。只有确需新建才 `project.create`，传 `project_title`、已知的 `repository` 和约定的 `visibility` |
| 找回任务 | `task.list` 传 `project_id`，可带 `search`、`compact=true`，按需分页。`task.get` 传 `task_id` | 核对 `project_id`、`session_id`、`status`、`references`、`previous_tasks`、`next_tasks` 及锁。多条匹配时回查原交接，不能默认取最新 |
| 登记新实例 | `agent.create` 传 `name`、`project_id`，已知时带 `host`、`engine` | 私下保留返回的实例凭据，原凭据有效就复用。`agent.get` 传 `agent_id` 可查 `task_counts`，不能取回令牌 |
| 确无会话且要开工 | `session.create` 传 `project_id` 和实例凭据 | 留存 `session_id`，核对 `project_id`、`user_id`、`agent_id`。换实例不自动重建会话 |

## 需求、依赖和执行

| 场景 | 方法和参数 | 读回与判断 |
|---|---|---|
| 需求 | `requirement.list` 按 `project_id` 查重。`requirement.add` 传 `project_id`、`topic` 和必要的 `raw_content` | 取 `requirement_id`。`requirement.refine` 传该 ID 和 `refined_content`，`requirement.set_status` 传该 ID 和 `status`，成功后用 `requirement.get` 传该 ID 查回 |
| 新任务 | `task.add` 传 `description`、`project_id`、`session_id` 和实例凭据 | 取 `task_id` 并确认归属，`parent_id` 只表示父子关系 |
| 关联需求或目标 | `task.reference` 传 `task_id`、`kind`、`target_id`、`enabled` 和实例凭据 | `requirement` 对应 `requirement_id`，`goal` 对应 `job_id`。用 `task.get` 查 `references`。关联不影响领取 |
| 任务前置 | `task.assign` 传 `task_id`、`depends_on_id` 和实例凭据。每个同项目直接前置登记一次 | 用 `task.get` 查双方前后项 |
| 项目协作 | 两个项目都须可读且活跃。本项目活跃所有者用 `project.dependency` 传 `project_id`、上游 `depends_on_id` 和 `enabled`。API key 调用还须传本项目的实例凭据 | 用 `project.get` 先查 `can_edit_dependencies`，写后核对 `upstream_projects` 和 `downstream_projects`。关系不影响任务领取 |
| 选择与领取 | `task.next` 传 `project_id` 取候选。`task.lock` 传 `task_id` 和实例凭据 | `null` 候选只表示无可领取项。领取返回任务记录。用 `task.get` 确认 `status=running`、`locked_by` 和本轮 `claim_id` 后再执行 |
| 进度与心跳 | `task.progress` 传 `task_id`、实例凭据、`claim_id` 和 `progress_note`。`agent.heartbeat` 传实例凭据 | 成功返回 `true`。用 `task.get` 查 `progress_note` 和 `progress_at`。进度去首尾空白后 1–240 字，重复内容不续期。心跳只续本实例已开放接手的锁 |
| 决策 | `request.approval` 传 `prompt`、2–4 个非空互异选项组成的 `options`、实例凭据和本项目、会话 ID | 正常返回 `approval_id`、`project_id`、`response`。超时按原项目 `request.list_pending` 或用 `request.get` 传 `approval_id` 核对，不能代答。`request.respond` 不向 MCP 发布 |
| 交接或收尾 | `task.unlock`、`task.complete`、`task.fail`、`task.cancel` 均传 `task_id`、实例凭据和核实的 `claim_id`。完成另传 `notes`，已提交才带 `commit_hash`。失败或取消另传 `reason` | 成功返回 `true`。用 `task.get` 核实状态与锁。完成或失败自动释放，查 `reported_by`、`notes`、`completed_commit`。解锁回到 `pending` 并保留上轮编号，取消时仅确无编号才传空串 |

**接手**按主引擎 §1.3。原领取显式 `allow_takeover=true` 且确认执行中断、已到 `takeover_after` 时，同账号另一实例才可把读取的旧编号作为 `previous_claim_id` 随 `task.lock` 提交。普通领取省略此字段。不要先解锁。复核新编号和 `previous_claims`，旧实例停止写入。无编号的历史运行锁由有权的登录用户核实释放。

**断点**按 §7.2。项目可读成员可恢复，只有会话本人在同项目的已验证实例能存档。指定 controller 先 `session.restore`，合并最新 `content` 与本批证据，再用 `session.checkpoint` 传 `session_id`、实例凭据、`snapshot`、`base_memory_record_id`。基线取合并时读到的 `memory_record_id`，仅确认无快照时传 `""`。成功取新 `memory_record_id`，再恢复核对编号和内容。换了执行实例也要另行核对旧任务锁。

## 专项技能与产物

- **查来源**。用 `skills.source_status` 传 `project_id` 和 `name`，优先匹配项目目录，未命中才查共享目录。核对返回的 `project_id`、来源、版本和状态。`source_hash` 是 `content` 原文、一个零字节与 `workflow_manifest` 原文依次拼接后的 SHA-256，十六进制前加 `sha256:`。`skills.list` 每次只查一个目录。按 `skill_id` 查正文用 `skills.get`。按项目、角色和标签选技能才用 `skills.route`，它会记录命中。命中不代表用户要求启动专项工作流。
- **授权同步**。管理员用 `skills.sync` 提交 `name`、`content`、`source_repository` 和 `source_version`。项目级同步必须带 `project_id`，省略会写共享目录。专项工作流同时提交原文 `workflow_manifest`，核对并保留原有 `role`、`triggers`。同步会写回这些字段，空标签可让专项技能进入通用候选。不要为了查询而同步。
- **追踪运行**。用 `workflow.list` 传 `project_id` 查已有运行。`workflow.get` 另传 `workflow_run_id` 核对固定版本与状态。仅在明确启动时用 `workflow.start`，传 `project_id`、`skill_name`，API key 调用还须传实例凭据。技能须为已启用的 `upstream` 来源并有有效清单。服务核验活跃项目、用户和所属设备。普通账号须为活跃成员，管理员仍须有项目读取权限。沿用返回的 `run.workflow_run_id` 和 `tasks[].task_id`。阶段任务及依赖已生成，即使 `session_id` 为空也按原运行核对，勿重复建单。
- **查交付**。用 `artifact.list` 传 `project_id` 和 `workflow_run_id`。运行归属人或管理员在 `running` 期间用 `artifact.add` 登记索引，另传 `kind`、`name`、`uri`，取回 `artifact_id`。它不上传文件，`status` 默认 `ready`，草稿显式传 `draft`。生成任务全部完成、必需产物各有可用的 `ready` 记录后，才由归属人或管理员用 `workflow.complete` 传 `project_id` 和 `workflow_run_id`。定时目标与租约另见 [Runloop](runloop.md)。

## 失败与响应丢失

先区分连接、协议错误和业务回执。原始 `CallToolResult` 看 `isError` 和 `content[0].text`，宿主已解包时直接读业务值。成功时字符串直接返回，其他值按 JSON 读，如记录、数组、布尔值或 `null`。业务失败读 `error_code`、`error_msg`。HTTP 成功不能代替业务判断。

| 信号 | 处理 |
|---|---|
| 工具缺失、协议报错、`10001` 或 `10002` | 核对当前宿主实际工具、名称和服务版本。部分工具不可用时保留其他能力 |
| `10003` | 按本方法 schema 复核必填字段、类型、枚举和业务条件 |
| `10004` | 身份检查失败时暂停受保护操作，核对连接、鉴权模式和认证头。业务方法失败时核对项目可见性、记录归属和实例绑定。不能据此推断密钥失效 |
| `10005`、`10006` | 前者为验证码投递失败，后者为操作失败。按错误正文核实具体对象与结果 |
| `10007` | 状态或版本冲突。重新读任务或断点，换锁后停写，断点更新后先合并，已结束的会话不能继续提交 |
| 超时、断线、回执不明 | 创建先按原项目与唯一线索核对，领取和上报先查 `task.get`，存档先恢复。未确认状态时不重复创建、不盲重试、不换账号。只有服务确实不可用才按 §0.1 离线衔接 |
