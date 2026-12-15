# AI 自驱编码作战手册 (Skills-first, MCP-enhanced)

> **提交身份**：Git 提交不得出现任何非人类协作者 commit 信息。author、committer、message、trailer 只记录人类用户本人。禁止 `Co-authored-by`、`Signed-off-by` 及任何 agent 或工具的名称、邮箱和会话标识。提交前核对完整消息，移除自动追加的署名。保留宿主个人设置，提交后复核作者、提交者与正文。禁止 force-push（含 `git push --force` 与 `--force-with-lease`）。已推送历史不擅自改写；要清掉已推送提交里的这类信息或改写历史，必须用户当次明确说改历史。
>
> **触发词**：用户要求按“读 .auto_coding/start_coding.md”执行工作流时进入本规范；引用、审计或读取规则不触发初始化与编码。续做先恢复原状态。
>
> **适用顺序**：遵守宿主安全要求、用户现行指令与授权、已确认项目约定；本 Skill 提供通用工作流，不自行扩大范围。冲突时保留用户原话与出处，按有效约定执行；只有缺少必须由用户决定的信息才询问。既有知识与工具复用、意图与既有演进、对用户的交付和原则底线见 `AGENT_COLLABORATION.md`。与宿主自身插件、skills、MCP 体系的兼容也见该文件。
>
> 实施前按 `AGENT_COLLABORATION.md`「既有知识与工具」核对现有职责和入口，避免重复维护。缺工具时按「工具选择与缺项」继续，保留用户的选择和原验收条件。
>
> **驱动模型**：执行编码工作流时先核对已配置的 [xjb_code](https://github.com/0xdevelop/xjb_code) 连接。认证通过后沿用原项目和任务。仅在服务不可用时按 §0.1 续做。`xjb_code` 是独立的通用 MCP Streamable HTTP 后端，配合本 skill 使用效果更佳。
>
> **数据边界**：本工作流不采集遥测。MCP 模式按项目绑定的 `project_id` 向用户配置的 `xjb_code` 写入必要的任务状态和交接摘要（见 §1.1）。不自动发送仓库全文、差异、对话原文或凭据。
>
> 触发词后可携带可选参数：
>
> | 参数 | 行为 | 何时用 |
> |------|------|--------|
> | （无参数） | **全自动**：检测 daemon → 拆需求/任务 → worker 循环编码，一气呵成 | 直接开干 |
> | `--refine` | 只细化需求（`requirement.refine`），**停止**等用户确认 | 需求碎片化或术语混乱 |
> | `--task_plan` | 接续已细化需求 → 多次 `task.add` 拆任务，**不写代码，停止** | 需要人工确认任务列表再开工 |
> | `--worker <agent-id>` | 接续已有任务，按授权范围用 `task.next` 和 `task.lock` 领取 | 单/多智能体并行开发 |
> | `--tick [N]` | **准 runloop**：恢复状态 → 领取至多 N 个任务（默认 1）→ 四层门禁 → 写状态 → 结束本轮（详见 §7.4） | 外部循环驱动（宿主定时循环 / cron / headless CLI / 编排器） |

---

## 0. 前提：检测 xjb_code daemon（可选增强）

在实际执行的宿主检查已启用的连接。首次启用或刚填写连接设置时，执行随包 `SKILL.md`「xjb_code 怎么连」中的当前宿主步骤。项目只保留本手册时也先核对当前连接，确实不可用才按 §0.1 走本地文档模式。

**第一步**：核对当前会话的 MCP 连接及实际可调用的 xjb_code 工具。本文使用业务方法原名，按宿主提供的调用名和参数执行。用 `auth.jwt_token.check` 核对身份，arguments 为空，凭证用连接上的 `Authorization: Bearer`，不另传 `jwt_token`。xjb_code 当前返回 `user`、`device_id`、`auth_source`（`session` 或 `api_key`）。不使用领取任务等业务操作探活。

| 结果 | 含义 | 后续 |
|------|------|------|
| 已连接且 `auth.jwt_token.check` 成功 | daemon 在线且凭证有效 | 核对原账号、项目和任务。有离线进度先按 §0.1 接回，续做按 §7 恢复 |
| 身份检查返回 `error_code=10004` | 当前请求未通过认证 | 核对宿主实际使用的地址和 Bearer 配置。确需换 key 时由用户在自己的 Dashboard 签发。仅继续已获授权的本地工作 |
| 服务已列出工具，宿主跳过或禁用了所需工具 | 当前会话缺少该操作 | 核对来源、名称和启用范围，暂停受影响的操作。保留原任务和其他可用能力，不另建账本 |
| 服务未配置或确实不可达 | 此执行端没有可用的原服务连接 | 记录执行端和实际错误，按 §0.1 续做。公网状态不能判定本机或局域网服务的状态 |

**实例身份与连接。** 用户可按引擎配置专用 Key，也可授权多个实例共用连接。首次优先选择本引擎已授权的专用连接，缺少时可用获准的共享连接。续做核对原连接、账号、项目和任务。程序只用 `auth.jwt_token.check` 核对当前凭证。禁止遍历账户密钥、跨连接借用凭证、代替用户答复审批或根据显示名判断身份。

- 先看真实工具参数。新版 `task.lock` 接收 `agent_token`，上报另需 `claim_id`。新执行实例首次写入前，使用 `agent.create(name, project_id, host, engine)` 登记一次。宿主和引擎按实填写，未知可省略。只在当前实例的私有执行上下文使用返回的 `agent_id` 和 `agent_token`。后者只能传给原服务声明该参数的方法，禁止写入聊天正文、日志、仓库、任务、断点、共享记忆或交给另一个实例。
- 凭据有效就复用原实例。换执行端或凭据丢失时按当前实例登记，保留原项目、任务、会话和历史执行者。原持锁者先释放，失联或旧版未绑定的锁由有权限的登录用户核对后在任务详情释放。接手后重新领取，核对新的 `claim_id`。不得凭旧 ID 代报完成或新建同名任务。
- 下文按新版参数演示。旧服务以实际声明为准，并标明实例未验证。禁止把新凭据发往旧入口。遇到身份不符或权限拒绝，停下相关写入，核对原连接和授权。单纯查询不登记实例、不新建任务。

公司项目（`company`）本实例所有账号可读任务详情与历史记忆，个人项目（`private`）只有活跃成员可读，管理员也不例外。`task.next` 只给候选，普通账号限本人，管理员可见的范围不扩大本次授权。记录编辑受归属和角色限制，领取、上报及心跳还须核验实际执行实例。技能目录写操作仅管理员。

**接入提示模板**：
```
⚠️ xjb_code MCP 当前不可用。先核对用户部署的服务地址，不擅自启动本机服务。
插件默认连接 http://127.0.0.1:12100/，私有部署修改用户配置：
  Codex：~/.codex/config.toml → [mcp_servers.xjb-code] → url +
    http_headers = { Authorization = "Bearer xjbk_..." }。
    不要再写 bearer_token_env_var 或其他 token 字段。
  Claude Code：用户级 ~/.claude/settings.json →
    pluginConfigs["xjb-coding@xjb-coding-marketplace"].options.mcp_url；
    凭证只走 /plugin 配置对话框的 mcp_api_key（sensitive），由清单写成 Authorization: Bearer。
凭证来源：登录 session 进 xjb_code Dashboard（http://<host>:12101/）签发。成员在右上入口自签，或由管理员在「账户中心」代签。明文只显示一次。key 不能再签发 key。前缀是 xjbk_，不要写成 key_。
Claude 插件的 mcp_url 未设置时取默认值；其他 marketplace 使用实际插件 ID。
不要在 settings.json 顶层写 mcpServers，或在项目 settings 中写 pluginConfigs。
独立配置与插件配置分别核对，保留已有有效入口及授权范围。禁止自动迁移、删除其他连接或交换凭证。
修改后重启宿主，保留其他配置，不编辑插件缓存。
通过宿主 /mcp 确认连接和工具列表。受保护方法不再单独登录。
当前回退到 markdown 模式（功能受限，见附录）。
```

**状态后端契约（一套语义，两个实现）**：需求 / 任务 / 锁 / 审批 / 会话这五类工作流状态是**同一套操作语义**；`xjb_code` DB 与本地 markdown 是它的两个后端实现，后端切换**不得改变工作流规则**（门禁、行为准则、任务边界全部同源生效）。**自驱动力来自宿主执行循环**（会话内主循环、宿主定时循环、cron、headless CLI、外部编排器），不依赖 MCP —— MCP 后端换来的只是下面这些能力差异：

按 `AGENT_COLLABORATION.md` 的「长期约定与会话恢复」「调试与联调」核对现有规则、身份、项目和授权。已认证时沿用原服务端状态。已有 `session_id` 时先 `session.restore`。将返回的 `project_id` 与目标项目和 `task.get` 对照，不一致时先查明归属，暂停相关写入。旧服务未返回该字段或只知道任务时，从 `task.get` 核对 `project_id` 和 `session_id`。缺少任务 ID 时，在已确认的项目内用 `task.list(project_id, compact=true, search=…)` 按原任务线索定位，按需分页，再用 `task.get` 核实。多项匹配、会话字段为空或断点为空时，回查原交接记录，不猜最近一条，不重建原任务。

确实不可用才走附录的既有 markdown 回退。权限拒绝不能用新项目或本地状态绕过。服务恢复后先核对回退期间的改动与原任务，接回同一状态源，不同时维护两份进度。

| 能力 | markdown 后端 | xjb_code DB 后端 |
|------|--------------|-------------------|
| 任务锁 | DISPATCH.md 软锁（弱一致，单机兜底） | DB 行级 CAS（强一致） |
| 状态持久 | TRACKER.md（单仓单机） | SQLite（跨机器跨会话） |
| 卡住审批 | 等用户回到 IDE，或 runloop 降级（§7.4） | `request.approval` 远程响应（dashboard `:12101` 点批） |
| 观测 | 读 TRACKER.md | Web dashboard `:12101`（项目完工判定 + SSE 实时） |

---

### 0.1 从文档接回 xjb_code

执行任务的 agent 在首次启动、恢复会话和每个离线批次结束时检查当前宿主已配置的连接。有外部执行循环时在下一次 tick 开头检查。公网中断时照常检查原本机或局域网连接。官方云端 MCP 只有在用户已配置并启用时才用于其指定功能。模型提供方的网络连接、文档源和项目状态服务各自独立。

1. **继续离线工作。** 读取项目已有的本地进度文档或 `.auto_coding/tasks/TRACKER.md`。尚未部署模板的项目可以只建这份 Markdown。用 §7.2 留下的标识接续原分工。给每一批新进度分配一个固定的 `offline/<UUID>`，记录负责人、原话与范围、动作、证据和未完成的一步。新建任务没有服务端 ID 时也分配各自的固定标记。worker 交付各自已分配部分，由 controller 汇总。不同机器失联时沿用断线前划定的范围。
2. **核对接回目的地。** 通过原连接调用 `auth.jwt_token.check`，核对用户、仓库、`project.get`、已知任务和 `session.restore`。首次上线按 §1.1 绑定项目，从已有任务、交接和宿主记录寻找可续的会话 ID。若曾发出创建会话请求且结果未知，先核实原请求。身份、实例、项目、持锁者或任务终态与离线预期有冲突时，保留原线上状态和待核对记录，只暂停受影响项。
3. **逐项接回。** 同一会话的离线批次交给一名 controller 依次接回。交接期间先确定写入人。已有任务按原 ID 读取。确需补建的新任务先用 `task.list(project_id, search=标记)` 查全部页，再用 `task.get` 核对完整标记和归属。唯一匹配就记下 ID。多条匹配保留全部候选 ID，由原负责人核对。首次提交且查无匹配时，先在文档记下提交意图，再带同一标记 `task.add` 一次。断电或响应丢失后先查回执。结果仍不明确时保留待核对，交接也不重发。不同 controller 接班先读上一位的记录。
4. **核对回执。** 按 §7.2 将本批增量、证据、任务映射和未决项写入原会话的 `session.checkpoint`，保留下一位继续工作所需的完整上下文。用 `session.restore` 读回标记和 `memory_record_id`，在文档注明已接回。断点写入超时后先读回。读回不含本批标记且上次写入状态仍不明确时保留待核对，再处理独立批次。此后的在线进度只更新服务端。只传本次协同所需的摘要，凭证留在宿主。

上述检查由正在工作的 agent 执行。暂停的宿主从下一次启动或 tick 续做。模板未部署且只有一份交接文档时，下一位 agent 同样可以按这四步继续。

## 1. 主循环（MCP 驱动）

### 1.1 阶段 0：项目自检（每次启动必做，<1 分钟）

按 §2 工具链适配器识别主语言。**依次读取**（存在则读，不存在跳过）：

1. `AGENTS.md` 及用户当前给出的项目协作约定
2. 当前宿主适用的项目指令，例如 Claude Code 的 `CLAUDE.md`
3. `go.mod` / `package.json` / `Cargo.toml` — 模块名 + 语言版本锁（Go 项目检查 `go directive` 是否符合项目铁律）
4. `README.md` — 项目定位
5. 根目录直接子目录（`ls` 一层）
6. 若项目由 `project_template_go` 实例化，或具备 GitHub Release 资产、官方安装脚本与 systemd 服务：读取本 Skill `references/product-acceptance.md`，以及项目根 `docs/` 中的对应验收文档（如 `docs/product_acceptance.md`）。此产品验收闭环是强制项目约束，不是可选建议。

汇报实际核对结果：语言、项目、恢复或新建的会话，以及本次授权范围；未创建会话不得称“已创建”。

`project_id` 按 xjb-coding Skill 的 `references/projects.md` 绑定：先读 `.auto_coding/project.json` 并用 `project.get` 验证；未绑定时取仓库标识（用户指定或版本管理远端，规范为 `<host>/<命名空间…>/<仓库>`，不限 GitHub）→ `project.list(repository=…)` 唯一匹配即复用、多个问用户、没有就 `project.create(visibility=private)` → 写回 `.auto_coding/project.json`。不回退 `default`。

已知 `session_id` 按 §7.3 恢复；只有确需首次开工且没有可续会话时，按 §0 核对执行实例，再 `session.create(agent_id, agent_token, project_id)`。仅缺少某个 ID 时先查原记录和项目绑定，不重建整个项目或任务。后续项目级调用带上 `project_id`。

### 1.2 阶段 1：任务拆解

```
先读取已有需求、任务（含进行中、阻塞、已完成）与会话：
  → 续做原任务，不因 pending 为空重新拆单
  → --refine 仅细化当前需求后停止；--task_plan 仅核对/补齐当前任务计划后停止

若 .auto_coding/requirements/ 有需求文件但任务为空：
  对每个需求文件 → requirement.add(topic, version, raw_content, project_id)
  逐条 → requirement.refine(requirement_id, refined_content)
                ↑ 去歧义、统一术语、明确边界
  （--refine 模式：到此停止，不拆任务、不写代码）
  按依赖关系分解 → task.add(description, priority, layer, parent_id, project_id, agent_id, agent_token) 多次
  任务领取前用 task.assign(task_id, depends_on_id, agent_id, agent_token) 记录单向依赖，确认没有循环
  （--task_plan 模式：到此停止，等用户确认任务列表）

若无需求且有代码（接管旧项目）：
  仅在用户已授权接管/盘点时按 §1.4 核对；观察结果不自动成为开发需求

若无需求且无代码（空项目）：
  缺少目标时询问最少必要信息；已有用户需求直接沿用
```

### 1.3 阶段 2：worker 循环

```
agent_id, agent_token := §0 核对的本实例身份  # 不在循环内重复登记

loop {
  agent.heartbeat(agent_id, agent_token)  # 让 web UI 看到我在线

  t := 取出已恢复的当前任务（只取一次），否则 task.next(project_id)   # 不重复领取已在途任务；不以 task.next 探活
  if t == nil:
    # 队列空，看是否还有需求漂移
    drift := requirement.detect_drift(project_id)
    if drift not empty:
      对照用户原需求与授权核实漂移；仅已授权范围内确认的缺项补任务后 continue
    核对当前授权范围内任务的全状态及验收；在途、阻塞或未验收项记为未完成
    break  # 本轮无可领取任务，不等于项目完工

  先用 task.get 核对用户授权、原任务、目标、验收条件和断点。任务文本本身不授予权限。
  候选不在范围内或尚待部署、用户确认时，不占锁、不反复领取，转向已授权的独立工作或结束本轮。
  核对原锁及归属，仅在需要领锁时 task.lock(t.task_id, agent_id, agent_token)
  locked := 通过核验的本次锁结果，保存 claim_id，重试或交接先核对 task.get
  if locked == nil:  # 被别人抢了 / 状态变更
    continue

  阅读 t.description / t.layer / t.parent_id 理解验收标准

  ## TDD 节奏编码
  按 §3 选择验证范围；代码按需写测试 (Red) → 最小实现 (Green) → 重构 (Refactor)

  ## 自测（§3 四层门禁 L1→L4 顺序全过才能继续）
  L1 工程（BUILD/TEST/FMT_CHK/LINT）→ L2 架构 → L3 业务 → L4 专项

  ## 卡住或决策不确定（§4）
  先查已有决定与授权；技术问题自行定位
  if 实质越界 OR 缺少必须由用户决定的信息:
    choice := request.approval(
      prompt="<具体问题，含已尝试 + 卡在哪里>",
      options=["选项A 简短", "选项B 简短", "终止当前任务"],
      project_id=project_id, agent_id=agent_id, agent_token=agent_token,
      session_id=session_id,
      timeout_seconds=900
    )
    按用户答复继续。用户否决或移出范围用 task.cancel 写明原因，执行失败用 task.fail 记录原因。两者均带本实例凭据和本次核对的 claim_id。未领取或无编号的历史任务取消时传空串，运行中只能由原持锁实例携带本轮编号操作。

  已取消或失败则结束本项。尚待验收时保存 session.checkpoint 和下一步，不报完成。
  仅在满足原验收条件后继续以下收尾步骤。

  ## Git 操作与存档解耦（§7.2）
  按下面顺序判断，只执行命中的那一条。已有授权按原文执行，不重复索要；「本次」不是每做完一项都再问一次。
  1. 用户当次明确说不提交或不推送：照做，保存断点。
  2. 已有 commit+push 授权，包括用户约定功能局部闭环就 commit+push：该功能局部闭环后，当场精确 add + commit，并接到远端当前进度之后 push。不留在本地等催，不覆盖别人已推的进度，禁止 force-push。
  3. 已有提交授权、没有推送授权：只精确提交，不推送。
  4. 没有提交授权：不 commit，不 push，仍可保存断点。
  tag 和发版不在上面四条里。没有单独的发版授权就不打 tag、不发版。发版未授权，不能用来停下已经授权的 commit 和 push。
  说明采用用户语言与仓库惯例，简短写事实；未授权不影响保存断点

  ## 关闭任务
  task.complete(t.task_id, agent_id, agent_token, locked.claim_id, notes=<验证证据与交付状态>)  # 已提交时可带 commit_hash；未提交不伪造哈希
}
```

### 1.4 现有代码扫描（已授权盘点旧项目时）

下表只生成待核查现状，须读实现、引用及对应需求；不能从代码反推用户架构或自动立项。仅将已授权范围内确认的问题写入原任务后端。

| 信号 | 核对方式 |
|---|---|
| 函数有实现且测试通过 | 核对需求与验收证据，不能仅据此称业务完成 |
| 函数是空 stub / TODO 注释 | 核对实际调用、归属与需求，确认是否待实现 |
| 测试存在但实现疑似缺失 | 读取相关实现与引用，核实后记录 |
| README 列出的功能在局部代码找不到 | 继续核对入口和依赖，不直接断言未实现 |
| 编译或测试当前失败 | 记录实际错误、影响与既有基线，不擅自扩成修复任务 |

### 1.5 阶段 3：完工验收

读取当前授权范围内任务的全部状态、需求闭合情况及验收记录。`task.next` 为空只说明暂无可领取项。

1. 完成或取消任务后，按原需求 ID、用户后续决定和交付证据核对对应范围。确认全部交付后用 `requirement.set_status` 标 `done`，明确废弃、重复或已被替代的标 `cancelled`，在原断点记明理由和替代项。尚有待验收工作、只做了一部分或找不到对应证据时保留原状态。禁止凭闲置时长、项目名或任务全部完成批量关需求。
2. 用 `project.list(project_id=…)` 回读任务、目标、开放需求、待批数量及 `workflow_status`。新版 `pending` 表示待办，`in_progress` 表示有执行，`blocked` 优先。只有 `completed` 表示项目完工。遇到旧服务把待办也算为进行中时，同时报告实际执行数，不能据此推断有人在做。
3. 新工作沿用原项目，新增待办或重新打开确需继续的需求后再回读。具体任务按原验收条件收尾，不为改变项目显示而关闭其他未结事项。报告注明任务验收与项目整体状态。

```markdown
## 验收报告
**项目**: [name] · **完工时间** (UTC): [iso]
**任务**: X / X 完成

| ID | 标题 | commit |
|---|---|---|
[逐行]

### 验证与验收
[本次增量检查、复用记录及适用前提、最终必要验收；未验证项明确标注]

### 待跟进
[未完成的 P2/P3 或 TODO]
```

适用本 Skill `references/product-acceptance.md` 时，「验证与验收」必须引用项目根 `docs/` 中的实测过程文档；未实际走完「GitHub Release assets 下载 → 官方安装脚本部署到脚本指定目录 → systemd 启动 → 跑完全程得到预期业务结果 → 官方脚本卸载」不得宣告产品完工或把进度标为通过。L1 全绿、本地构建包或复用已有环境的结果不能代替该闭环。

---

## 2. 工具链适配器（语言识别 + 命令）

先复用项目既定命令、锁文件与工具链；下表只作缺少约定时的候选，不据此安装工具或重跑无关检查。多语言项目按本次受影响模块选择：

| 检测文件 | 主语言 | BUILD | TEST | FMT_CHK |
|---|---|---|---|---|
| `go.mod` | Go | `go build ./...` | `go test -race ./...` | `test -z "$(gofmt -l .)"` |
| `Cargo.toml` | Rust | `cargo build` | `cargo test` | `cargo fmt --check` |
| `package.json` + `tsconfig.json` | TypeScript | 项目 build 脚本 | 项目 test 脚本 | 项目格式检查脚本 |
| `package.json` 仅有 | JavaScript | 项目 build 脚本 | 项目 test 脚本 | 项目格式检查脚本 |
| `pyproject.toml` / `requirements.txt` | Python | `python -m compileall -q .` | `pytest -x` | `black --check .` |
| `pom.xml` | Java/Maven | `mvn -q compile` | `mvn test` | `mvn spotless:check`（未配置 spotless = 记「L1 部分未配置」） |
| `build.gradle` | Kotlin/Gradle | `./gradlew build` | `./gradlew test` | `./gradlew ktlintCheck` |
| `CMakeLists.txt` | C/C++ | `cmake --build build/` | `ctest --test-dir build/ --output-on-failure` | 项目 clang-format 脚本（shell glob 不可靠，须显式文件列表） |
| `*.csproj` | C# | `dotnet build` | `dotnet test` | `dotnet format --verify-no-changes` |

**反假绿规则（对每条门禁命令生效）**：

- **可证伪自检**：跑之前答得出「这条命令什么情况下会红？」——答不出 = 假绿，换命令
- **命令成功是必要条件**：日志“看起来没错”不算；`gofmt -l` 这类“列出问题但 exit 0”的命令必须包 `test -z "$(...)"`。命令通过仍须核对它是否验证了目标行为
- **空集绿不算绿**：适用的 TEST 收集到 0 个测试、BUILD 没有编译目标、FMT 扫到 0 个文件，不能报通过；规则文档等本就不适用的检查说明理由，不为凑门禁新增测试
- **「（可选）/（若有）」不是永久豁免**：项目具备条件后立即转强制；跳过必须在完成报告写明「L1 部分未配置：<项> + 原因」

未识别时先查项目脚本与既有验证记录，只有缺少必要信息才询问并记入项目特定约定区（§9）。

---

## 3. 质量门禁 —— 四层继承模型（task.complete 的唯一入场券）

> 门禁按**类继承**组织：L(n) 继承 L(n-1) 的全部要求再扩展本层检查；低层不过则高层不评（fail fast）；**L1→L4 全过才能 `task.complete`**。
> **BUILD/TEST/FMT_CHK 全绿只是 L1 的机械子集 —— 全绿 ≠ 完成。**

**增量验证与最终验收**：规则文档核对语义、引用和副本一致性；脚本/局部代码验证新增与受影响路径；最终集成按项目既定标准完成必要真实业务验收；适用 `references/product-acceptance.md` 时，该项验收就是该文件规定的产品闭环，不能用过程增强或本地打包代替。每步选择与改动相称的检查，记录范围、环境、结果与证据。历史通过记录在代码、依赖、配置、契约及环境等适用前提未变时可复用；前提变化或出现新失败才补测相关范围。不把每个小改扩成历史全流程重跑，不新增无意义测试，也不能将未完成的既定验收标成通过。不适用项须说明依据，不能代替适用但未验证的项。

### L1 工程门（机械可验证）

| 检查 | 命令 | 要求 |
|------|------|------|
| 编译/类型 | BUILD | 零 error；有 warning 概念的工具链零新增 warning |
| 测试 | TEST | 适用范围全部通过，且实际收集到测试（空集绿不算绿，见 §2）；不适用时说明依据 |
| 格式 | FMT_CHK | 无 diff（不通过先跑 FMT 再重检）；命令须以 exit code 判定 |
| LINT（可选） | LINT | 无新增 warning |

- 无硬编码密钥 / 密码 / token
- `git add` 精确到本任务文件
- 报告中的量化断言（行数 / 覆盖率 / 文件数）实测得出（`wc -l` / 实际命令输出），不估算

### L2 架构门（继承 L1）

- 只动授权范围与 owned files；范围内常规技术选择自行处理，实质越界才 `request.approval`
- 公共契约（对外 API / schema / proto / 依赖方向 / 存储命名归属）先查已有决定与授权，按确认方案实施，不重复审批；缺少必要决定时再询问
- 命名符合项目既有约定与目录风格；不引入语义稀薄的泛词（Manager / Helper / Common 类占位名）
- 不为假想未来加脚手架；每个新增抽象说得出当前用途
- 新增能力若引入新数据形态 / 新契约，**配套存量数据、存量调用方的纳入机制**（回填 / 迁移 / 版本兼容），不留一次性孤儿

### L3 业务门（继承 L2）

- 任务 description 的验收标准**逐条核对，逐条留证据**
- 主要失败路径（非法输入、依赖不可用、并发冲突、半写入）有处理或**显式拒绝**，不静默吞
- 术语与需求文档一致，不造词、不用多义词糊核心概念
- 行为对齐需求本意，而不是仅让现有测试碰巧通过
- Web 页面 / 前端改动收口时必须真浏览器端到端验证：执行层按 `web-browser-debug` Skill 的当前官方指南与能力探测选定；证据目录、结果页保留和进程生命周期服从当前用户与目标项目约定

### L4 业务专项扩展门（继承 L3）

- 执行 §9 约定区「L4 专项检查」定义的项目专属检查（性能预算 / 合规 / 集成联调命令 / 领域校验清单等）
- 若项目属于本 Skill `references/product-acceptance.md` 的适用对象，则 L4 **必须包含**该文件规定的产品验收闭环；即使 §9 尚未填写对应行，也不能把 L4 视为空集，更不能用 L1 测试、本地构建包或复用已有环境的结果代替
- 不属于上述适用对象、且 §9 未定义其他专项检查时，L4 为空集，等同 L3 通过即整体通过
- 项目既定约定可定义各层适用检查与命令；通用模板不覆盖这些约定，也不得借此省略已确认的质量与验收要求

**完成报告按层汇报**：L1 附命令输出摘要；L2 / L3 逐条结论；L4 附执行记录。

### 3.1 执行行为准则（门禁之外的过程纪律）

- **负面断言必须一线证据**：报「缺失 / 未实现 / dead code / 未迁移」前，必须读到具体文件行或命令输出；subagent 的此类报告先复核再采信
- **完成 = 彻底**：改名 / 重构 / 迁移一次到位全仓收口（代码 + 注释 + 文档 + 测试 fixture + 文件名）；见到「已完成的清理」默认核查是否半成品（grep 旧名）
- **架构形状不从代码反推**：不确定该是什么形状时，找需求原文或问用户，不从「迁移到一半」的现状归纳出规范
- **卡住只补缺的那一小块**：被指出问题时先精确定位错在哪一块，只改那一块；不 180° 推翻重来
- **不把自己造成的后果报成外部约束**：说「不能 / 做不到」前先问这是外部给定的，还是自己先前选择的结果
- **不把用户当验证者**：按已明确标准自行核对证据并推进；禁止把计划写成已发生，禁止伪造业务结果或科学质量。不要靠反复向用户确认来推进已明确的工作。仅在缺少用户才能提供的硬授权或凭据时停止，并说明缺的是哪一项

**绝对禁止**：
- 任一层门禁未过就 `task.complete`
- 削弱有效断言来伪造测试通过；测试随已授权契约变更时同步核对需求
- `git add -A` 或 `git add .`（防止提交构建产物 + secrets）
- 没有已有授权时执行 commit / push，或没有发版授权时执行 tag 或发版（存档不依赖这些操作，见 §7.2）
- 擅自更改架构或需求（先查已有决定与授权；未获授权的实质变化才按 §4.1 询问）
- 提交含硬编码密钥 / 密码 / token 的文件（发现立即停止 + 通知用户）

---

## 4. 决策点 + 卡住升级（happy 风格远程响应）

### 4.1 何时调 `request.approval`

先查当前用户指令、已有决定与授权；授权仍有效且未实质越界时直接执行。上下文恢复、文件数量、常规技术选择本身不触发重复审批。已明确的项目约束与验收标准由执行者自行核对证据，不把用户当验证者，不靠反复确认推进。保留法律条款确认、用户空间接管、敏感操作及宿主要求的真实安全确认；仅在缺少用户才能提供的硬授权或凭据，或授权缺失时询问或停止，不以超时或非交互模式代替同意。

| 触发 | 说明 |
|------|------|
| 同一 BUILD/TEST 错误反复失败 | 先核对根因；仅需用户信息或越界决定时询问，否则记录阻塞并推进独立工作 |
| 多个任务阻塞 | 汇总共同原因；数量本身不产生审批要求 |
| 发现硬编码密钥 / 密码 / token | 立即停 |
| 用户约定与代码冲突 | 说明差异，按用户约定执行；仅规范或授权不明确时询问 |
| 架构或任务范围实质变化 | 查已有决定；未获授权的变化先询问，不以文件数判断 |
| 环境配置失败（git config / module cache / SSH key / DNS） | 不擅改用户环境，报告需要用户处理的具体信息；继续不受影响工作 |

### 4.2 调用格式

```
request.approval(
  prompt="<问题描述：背景 + 已尝试的方案 + 卡在哪里 + 提供哪些选项>",
  options=["选项A", "选项B", "终止当前任务"],
  project_id=<project_id>, agent_id=<your-id>, agent_token=<本实例私有凭据>,
  session_id=<session_id>,
  timeout_seconds=900
)
```

返回 `{approval_id, response}` —— `response` 就是用户在 web UI 上点的选项字符串。

### 4.3 用户响应流程

发起账号或管理员登录已配置的 Dashboard，在「待批决策点」选择原有选项。`request.approval` 返回后按 `response` 继续。新版 `request.respond` 仅接受登录会话，MCP 不提供此工具。过期或取消后不能补答。

**非交互场景（runloop / headless）** 遇到 `request.approval` 不可用或超时，按 §7.4 保存阻塞原因，继续已授权的独立工作。

---

## 5. 中途加需求

用户提出新需求时：

```
1. requirement.add(topic, version="v<下一版>", raw_content=<用户原话>)
2. （可选）requirement.refine(requirement_id, refined_content=<去歧义后的结构化版>)
3. 按依赖分解 → task.add(description, priority, parent_id, layer, project_id, agent_id, agent_token) 多次
4. 评估对当前进行中任务的影响：
   - 无冲突 → 按用户当前优先级衔接；未另行指定时完成当前任务后按 priority 排入
   - 有依赖冲突 → 先按用户已有优先级与决定处理；仅缺少必要决定或需实质越界时 request.approval
5. 汇报："已接收 v<X.X.X>，新增 N 个任务"
```

按用户当前优先级与决定衔接；未另行指定且无冲突时，完成当前任务后将新任务按 priority 排入。

---

## 6. 多智能体并发

每个独立执行实例使用服务返回的 `agent_id` 和对应私有凭据。名称仅用于展示，不能手填成实例 ID。

并发模型：
- `task.lock(task_id, agent_id, agent_token)` 原子核对依赖与待办状态。交接用 `task.unlock(task_id, agent_id, agent_token, claim_id)`。版本冲突先回读，不能拿新版本代替旧领取结果。
- `task.next` 自动跳过已锁任务，执行端只能领取已获授权的工作。已取消的前置任务不能当成完成。
- 按目标项目并行约定隔离文件或工作树；分支、合并及清理由当前授权决定，不自动合并主干或删除用户分支
- 每次领任务前调用 `agent.heartbeat(agent_id, agent_token)`，只报告本实例活跃状态。

MCP 模式不使用 `DISPATCH.md` 文件锁；它仅在 markdown 回退模式作单机多会话软锁兜底（弱一致，见附录）。

---

## 7. 存档 + 断点续做

### 7.1 触发条件

- 收到 `<system-reminder>` 含 compaction / 上下文警告
- 用户消息含「快满了 / token 不足 / 开新会话 / 上下文不够」
- 每个实质批次结束保存断点；切换任务或需移交时同样保存
- 文件数量和自我估算的上下文百分比不单独触发紧急存档或重新拆任务

### 7.2 存档步骤

```
1. snapshot := <markdown 状态快照：
     - 原 project_id / task_id / session_id、当前 agent_id、状态与锁版本，不含私有凭据
     - 可在当前项目共享的用户关键原话、出处与日期，当前需求与架构约定
     - 从上次快照保留仍有效的长期约定、适用范围和后续更正，剔除已失效的授权
     - 已确认边界、否决路线、验收标准、授权范围与有效性
     - 本轮核对的对象与版本、证据位置、实际动作及结果。区分本轮实测、复用的记录和未验项
     - 与上轮有出入的判断、变化依据及影响。保留仍适用的约定，避免把历次摘要整段叠加
     - 相关工作树与未提交差异、在途任务与进程，未完成的一步、当前阻塞依据和下一步>
2. MCP 模式由指定 controller 先 `session.restore(session_id)`，以上次实际读取的 `memory_record_id` 为 `base_memory_record_id`，确无断点时传空串。按 `session.checkpoint(session_id, snapshot, agent_id, agent_token, base_memory_record_id)` 存档。对跨会话或断网续做的任务，由 controller 在本地已有的交接文档或被 Git 忽略的 tasks/TRACKER.md 中保留该会话的连接名、user_id、project_id、session_id、在途任务 ID、已确认的 memory_record_id、领取版本 claim_id 和下一步。按会话更新自己的记录。
   断线时从这条记录继续，将离线增量按 §0.1 写入同一文档。线上状态以服务端为准。
3. 同一会话由指定 controller 存档。用 session.restore 读回本批 memory_record_id 和关键约定。
   若有并发更新，核对双方增量再合并，禁止用旧摘要覆盖新进度。超时按 §0.1 先读回。
   确认成功后报告存档位置和未完成项，失败说明缺口。
```

存档不要求 Git 操作。commit、push 与 tag/发版按 §7.2 的场景判断；已有授权不重复索要。无授权仍可保存未提交 diff 的断点。提交说明采用用户语言与仓库惯例，简短写事实，不强制英文。已授权的 Git 操作失败时保留文件与原断点，记录实际结果，不为存档重试未授权操作。

### 7.3 断点续做

主 agent、worker 和评审者在接手、换宿主、重启、上下文压缩或下一轮执行时，都按本节处理。断点用于定位。里面的完成结论、阻塞和下一步都可能过期。

1. **找回原目标。** 以用户最新指令、原需求、已确认的演进方向、否决路线、授权和验收条件为准。按 §0 恢复原会话。用 `task.get` 核对原任务、依赖、执行者与锁，必要时按项目和会话查 `task.list`，核对有关需求和并行交付。离线读原交接记录，待接回批次按 §0.1 处理。缺断点不代表未做，不重复建会话或拆单，不抢占在途任务。
2. **只复核影响下一步的事实。** 对照断点以来的相关提交、工作树（含暂存、未暂存和新增文件）、实际调用方与产物。运行问题查目标机器实际加载的版本、配置、进程和业务结果。涉及多仓或交接时追到对应仓与执行端。代码说明实现，用户约定决定方向，任务状态和摘要不能代替验收。
3. **按差异行动。** 证据对象、环境和前提仍适用时可复用并注明来源。前提变化、证据缺失或矛盾时，先核实受影响部分，再修正判断。已完成的对照原标准验收，写入结果不明先回读。旧阻塞已解除就继续，仍存在则说明本次依据，并推进其余独立工作。不要重放副作用、沿用过期授权或扩大权限。
4. **按原范围交付。** 已授权实施且仍有可做事项时，本轮就执行下一步并验证，不能只报恢复、复述计划或更新状态。只查、评估、仅恢复上下文或暂停时守住指定范围。汇报本轮核实了什么、据此做了什么、结果和剩余缺口。实质批次按 §7.2 存档。

### 7.4 准 runloop 模式（`--tick [N]`，外部循环驱动）

自驱不依赖某个特定宿主机制：**任何能反复触发本规范的执行循环都是驱动器**——宿主内置定时循环、cron、headless CLI（如 `claude -p` / `codex exec`）、外部编排器。MCP 后端可选（§0 契约）。

**tick 契约**（单次触发 = 幂等有界工作单元）：

```
1. 按 §0 / §7.3 恢复原项目、任务和会话。有离线增量时按 §0.1 接回。Git 仅核对文件事实
2. 领取至多 N 个任务（--tick N，默认 1），逐个走 §1.3 编码 + §3 四层门禁
3. 按 §7.2 保存断点与验证记录，适用门禁全过才 task.complete / TRACKER 标完成；Git 操作另按授权
4. 输出机器可读摘要后结束本轮，等待下一次外部触发：
   TICK_RESULT: done=<n> blocked=<n> remaining=<n> status=<progress|idle|stalled>
```

**降级与停机规则**：

- 审批不可用或超时，在原会话断点写明原因和恢复条件，继续已授权的独立工作。`blocked` 用于 tick 汇总及实际 runloop 轮次，`task.*` 没有此状态。不要为等待部署或用户决定而报失败、取消或重复建任务。
- 无可领任务、无在途工作且 `requirement.detect_drift` 无漂移 → `status=idle`；有阻塞或未验收项仍记录未完成，不能据 idle 宣告项目完成
- 连续 2 个 tick `done=0` 且 blocked 未减少 → `status=stalled`，必须人工介入，外部循环应停
- 单 tick 内禁止吃光整个队列（有界性是 runloop 与「一气呵成」模式的本质区别）

---

## 8. 通用质量与安全约束

按本文件开头的适用顺序执行，不赋予技能高于宿主安全要求、用户现行授权和已确认项目约定的权限。提交身份与 force-push 的完整规则见文首。既有知识与工具复用、意图与既有演进、对用户的交付和原则底线见 `AGENT_COLLABORATION.md`。与宿主自身插件、skills、MCP 体系的兼容也见该文件。

- 构建与测试复用项目既定工具和环境，不擅自安装或改环境
- Go 调试用 IDE 已有的 Debug，不在项目 `tmp/` 另设 `GOCACHE`、`GOMODCACHE` 或 `go-build`。调试进程自带编译缓存
- 写给所有项目共用的规则时，来源只记 agent，不记会话号。会话号按项目分开存放，写进去就带上项目
- ❌ 禁止 `git add -A` 或 `git add .`（精确 add 本任务文件；发版脚本除外）
- ❌ 禁止跳过四层质量门禁（§3 L1→L4 全过才能 task.complete；BUILD/TEST/FMT_CHK 全绿仅是 L1 子集）
- ❌ 禁止擅自修改架构（先查已有决定与授权；未获授权的实质变化才按 §4.1 询问）
- ❌ 禁止将 `.auto_coding/` 加入 git（含 `git add -f`）
- ❌ 禁止削弱有效断言来伪造通过；按已授权契约更新测试须保留需求依据
- ❌ 禁止提交含硬编码密钥 / 密码 / token 的文件
- ❌ 禁止 force-push（含 `--force` / `--force-with-lease`），不擅自改写已推送历史
- ❌ 禁止在适用产品验收闭环的项目上，用本地打包目录、手工半套包或非官方安装路径冒充 GitHub Release 资产验收；闭环正文见 `references/product-acceptance.md`

---

## 9. 项目特定约定区

> 本区域记录已确认的项目约定及其出处，不把代码观察或 AI 推断写成用户规范。
> 空值不代表授权，也不允许推断架构；先查项目原指令，缺少必要信息才询问。
> 阶段 0 读取，按本文件开头的适用顺序执行；可在各层定义适用检查，不限于 L4。

| 配置项 | 值 | 说明 |
|---|---|---|
| 主语言覆盖 |  | 留空则按 §2 自动检测 |
| 项目定位 |  | 一句话描述 |
| 禁止修改的文件/目录 |  | 如 `generated/` `proto/` `vendor/` |
| 特殊构建前置步骤 |  | 如 `protoc` / `go generate` |
| 测试依赖说明 |  | 本机预启服务（DB端口、缓存等） |
| 构建与测试环境约定 |  | 用户已确认的工具、容器与运行方式，不擅自变更 |
| 语言版本锁定 |  | 例：`go directive = 1.25.0`，防 toolchain auto-bump 漂移 |
| L4 专项检查 |  | 本项目的业务专项扩展门（§3 L4）：压测命令 / 合规检查 / 集成联调脚本 / 领域校验清单；留空则 L4 为空集 |
| 依赖发版联动 |  | 例：基础库 X 发 tag 后，依赖 submodule 跑 `go get -u <X>@latest && go mod tidy` |
| submodule 互依规则 |  | 例：`A ⊥ B`；共享代码归公共仓 |
| 私仓认证策略 |  | 例：SSH 走通即可，禁动 `~/.gitconfig` 全局 rewrite |
| 产品验收闭环 | 适用则强制；正文见本 Skill `references/product-acceptance.md` | 由 `project_template_go` 实例化，或具备 GitHub Release 资产 + 官方安装脚本 + systemd 服务时必须执行，不是可选建议。项目内实测过程写在根 `docs/`，README 只做短链。未填写本行不能使该约束失效 |
| 官方安装根目录 |  | 以官方安装脚本写明的目录为准（模板默认为 `/${ProjectName}`）；禁止自行改前缀或装到 `~/.local/share` |
| 官方安装/卸载脚本 |  | 例：`example_files/install_<project>.sh` |
| 预期业务结果 |  | 发版安装验收必须跑完全程并记录实际产物；不得把计划写成已发生 |
| 其他约束 |  | |

---

## 附录：Markdown 回退（xjb_code daemon 不可用时）

按 §0 确认 MCP 未配置或服务确实不可达时，使用既有 markdown 回退。认证失败、权限拒绝或宿主缺少具体工具时，按 §0 暂停受影响的操作，不另建账本。不以 `task.next` 探活。保留原项目与任务身份，服务恢复后核对接回。**功能受限**：

- 默认单 agent 模式（多 agent 仅可用 DISPATCH.md 软锁作单机兜底，弱一致，不建议长期并发）
- 任务追踪手动写 `.auto_coding/tasks/TRACKER.md`
- 不支持 `request.approval` 远程响应：交互模式等用户回到 IDE；runloop 模式按 §7.4 记录阻塞并继续独立工作
- 不支持 web UI 实时观测
- 上下文存档手动写 `.auto_coding/tasks/TRACKER.md` 的「断点续做指引」段

完整旧 markdown 自驱规范（v0.0.9 之前的 stages 0-3 / DISPATCH.md 文件锁 / 16 列 review 文档等）保留在 git tag `v0.0.9` 处，需要时：

```bash
# v0.0.9 tag 内仍是旧目录布局（plugins/...），此路径写法只对该历史 tag 有效
git -C ~/.claude/plugins/repos/xjb-coding-marketplace show v0.0.9:plugins/xjb-coding/skills/xjb-coding/.auto_coding/start_coding.md > tmp/legacy_start_coding.md
```

回退基本流程：

```
1. 读原 .auto_coding/tasks/TRACKER.md；仅首次启用且已授权时创建缺失文件，不覆盖已有状态
2. 按原任务与 §1.2 继续，仅新增已授权需求才补任务，不重复拆单
3. 按 .auto_coding/DISPATCH.md 软锁协议领单，再更新 TRACKER 状态
4. 编码 + 自测（§3 同上）
5. 按 §7.2 保存断点；commit、push 与发版按 §7.2 的场景判断
6. 在 TRACKER 标 ✅，写完成日志到任务文件
7. 每个实质批次及上下文移交时按 §7.2 更新原 TRACKER「断点续做指引」，无需 Git 写操作
```

---

> **版本**：v0.0.51 (Skills-first, MCP-enhanced)
> **适用语言**：Go · Rust · TypeScript · JavaScript · Python · Java · Kotlin · C++ · C#
> Skills 与 Markdown 可独立使用。Claude Code、Codex、Grok Build（原 Cursor）等 MCP 客户端可按需连接 [xjb_code 服务](https://github.com/0xdevelop/xjb_code)。
> **使用方式**：按 SKILL.md §零 核对首次启用或续做；已有状态直接恢复，不覆盖目录。如 MCP 可用且已认证则使用原服务端状态
> **规则维护**：目标项目约定及出处优先记入 §9，升级时对比保留；通用源文件可在授权下维护，不以模板限制用户或项目约定
