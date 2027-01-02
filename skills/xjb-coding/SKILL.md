---
name: xjb-coding
description: 在项目已采用 xjb_coding 工作流，或用户要求启用、初始化、读 .auto_coding/start_coding.md 或从断点续做时使用。用户直接要求打包、发版、执行 git_tag.sh 或接入、修改、排查 GitHub Actions 发布流程时也使用，覆盖 GUI SDK、桌面应用、服务和 CLI。按授权细化需求、拆解任务、编码与验收。仅咨询、检查安装或审计 Skill 时不部署模板、不登记编码任务。
version: 0.0.70
---

# xjb_coding — AI 自驱编码作战手册 (SKILL)

本仓链接供预览。执行时从本次加载的 Skill 目录读取 `skills/xjb-coding/` 下的相对路径。跨目录引用优先查同版插件，单装时先核实目标是否可用。缺失时不自动改读线上最新版。

> **SkillName**：`xjb_coding`
> **适用工具**：Claude Code · Codex · Grok Build（原 Cursor）· Trae · Windsurf · Copilot Chat · Cline · 任意支持系统提示词或 MCP 的 AI 编码助手
>
> **Version**：v0.0.70
> **适用语言**：Go · Rust · TypeScript · JavaScript · Python · Java · Kotlin · C++ · C#

> 本 Skill 可独立运行。`xjb_code` MCP 后端用于可选的跨会话协同。

> **与宿主自身能力兼容**：凡使用本插件、且其中包含 xjb-code 联动守则的，默认与该 agent 自身已有的插件、skills 和 MCP 体系无缝兼容，用来辅助用户。不另建平行的插件、skills 或 MCP 体系，也不用 xjb 联动覆盖或替换宿主自己的插件、skills 和 MCP。上一句「本 Skill 可独立运行」只说明本 skill 不绑定某一个宿主，未连通时仍可用本地 Skills / markdown 工作；「可选的跨会话协同」不降低已连通时的联动要求，也不改变各连接分开核对、互不覆盖的规则。

## 数据与隐私边界

主 agent、受委派的 agent、评审者和接手者在选用工具前都遵守本节。只读取任务需要的数据，私有地址与项目内容只在用户授权范围内使用。

### 凭证与身份

凭证留在原连接内，禁止提取、解密、借用或换地址试钥。日志、交接和提交中不写凭证。区分服务端签发、宿主保存、会话加载和实际认证。当前会话未加载密钥，不能据此断定从未签发或已经吊销。按原连接的身份回执核对，查签发状态只看有权查看的账户记录。

### 仓库访问与 GitHub 连接器

**GitHub 连接器默认禁用。** 只有用户明确要求启用或使用该连接器时，才在授权范围内操作。用户给出 GitHub 链接、要求查私有仓库、查看 Actions 或发布版本，都不代表同意使用连接器。即使宿主已安装、已连接或将其列为首选，也不主动探测、调用、提示开通或触发授权弹窗。此规则约束工具选择，不自动修改宿主设置。

- **改动前先识别仓库属性。** 获准修改且用户有写权限的 fork，第一步先 [Sync fork](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/projects.md#改动前同步可写-fork)，确认远端 fork 和本次工作基线都已包含上游更新，再写文件。初始化、续做和委派同样适用。只读任务不触发同步。
- **源码和历史**优先查已有本地仓库。用 `rg`、`git grep` 定位原文，用 `git log -- <路径>` 查历史，用 `git show <提交>:<路径>` 核对指定版本。需要同步时先核对分支、上游和工作区。有重叠草稿时用 `git fetch` 后查远端跟踪分支，适合快进且任务需要更新工作区时再用 `git pull --ff-only`。
- **远端状态**按需查询。用 `git ls-remote` 核对远端引用，用已登录的 `gh` 查询 PR、Actions 和 Release。公开资料也可直接查 GitHub 网页、原始文件或公开 API。私有仓库沿用用户已有的 Git、SSH、`gh` 或获准的浏览器会话，不把私有信息发给公开查询服务。宿主从 GitHub 安装和更新插件仍走原生机制。
- **访问受限**时保留原权限。说明哪些结论来自本地，哪些远端事实尚未核实，继续能做的部分。读取权限不包含推送、发版或删除授权。

### 项目共享与协作记录

- 本工作流不采集遥测。在执行机器上读取项目文件，只向用户配置的 `xjb_code` 对应项目写入必要的任务状态和交接摘要，不自动发送仓库全文、差异、对话原文或凭证。其他云端官方 MCP 只在用户已配置并启用时用于相应功能。
- `xjb_code` 是用户自部署的通用 MCP Streamable HTTP 后端，不接 LLM；它与本 skill 独立存在，配合使用效果更佳。
- 服务不可用时按主引擎 §0.1 继续已授权的本地工作。认证未通过、身份不符或权限拒绝时保留原项目与任务，暂停相关写入，禁止借凭证或另建账本。
- 项目绑定先核对当前仓库和服务端权限，见 [项目识别与共享范围](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/projects.md)。普通账号仅能查看自己负责或获授权的项目，平台管理员可读全部项目并管理授权。公司和个人仅作分类，新建默认 private，不回退 `default`。仓库标识不限 GitHub，自定义平台或其他版本管理工具按同一规则规范化。

---

## 零、读取、初始化与续做

读取本文件用于了解、审计或修改 Skill 时，不部署到目标项目。技能服从宿主安全要求、用户现行指令与授权、已确认的项目约定；不能以通用规则扩大任务范围。

各模型按用户本次给出的范围和完成条件交付。只查或评估时交付查证结果。已授权实施时，遇到可恢复的失败先定位并继续。按影响范围选择检查，保留项目规定的验收门禁。所有 agent 按[调试与联调](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/.auto_coding/AGENT_COLLABORATION.md#调试与联调)沿用用户指定的 MCP、CLI 和已授权界面入口。禁止诱导扩大系统权限或另建测试流程。缺少能力时说明实测范围和缺口。

接手任务、换宿主、续做或用户要求记住、更正约定时，按[长期约定与会话恢复](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/.auto_coding/AGENT_COLLABORATION.md#长期约定与会话恢复)核对宿主记忆、项目指令和原任务断点。沿用已授权的记忆入口，不因安装插件就批量导入各宿主的记忆。单独记住偏好不触发项目初始化、建任务或规则审计。

新增跨平台文件、调整生成器或排查换行警告时，按 §七「跨平台文件行尾」核对生成和检出结果。准备提交时按主引擎 `.auto_coding/start_coding.md` §7.2 核对用户及所有协作者的改动。发现未闭环项，按 §1.3 核对原任务的领取者、实际进度和接手条件。

查宿主、命令、插件加载或 MCP 连接用 [agent-cli](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/SKILL.md)。需要操作界面时按 [computer-use](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/computer-use/SKILL.md) 复用当前宿主。用户明确要求检查、修订或迁移长期指令，或配置模型的任务执行偏好时，使用 [agent-rule-audit](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-rule-audit/SKILL.md)。

动手前按[工具选择与缺项](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/.auto_coding/AGENT_COLLABORATION.md#工具选择与缺项)区分现场操作、项目交付和查阅资料。能完成本步验收就复用已有授权入口。宿主自带能力不自动成为项目依赖。缺工具时提醒官方下载途径，用户不下载就按原验收标准继续可做部分，交接时沿用已作出的选择。

- JetBrains IDE 调试使用独立的 [xjb-extends-jetbrains](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-extends-jetbrains/SKILL.md) Skill，按实际 OS 和 Keymap 操作，复用仓库 `.run/` 配置，只引用官方知识库。
- 设计或修改实际页面时沿用项目组件、数据与交互，收到截图不自动启动原型流程。明确要求「规划原型」用 [planning-prototype](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/planning-prototype/SKILL.md)，要从草图、截图或需求片段交付可点击原型用 [sketch-to-prototype](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/sketch-to-prototype/SKILL.md)。需要交互图表再引用 [archify](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/archify/SKILL.md)。同名 UI/UX 工具先核对实际加载来源和建议适用的平台，Web 交互用[真实浏览器](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/web-browser-debug/SKILL.md)验收。
- Ubuntu 上安装软件优先用 [ubuntu-shell-tools](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/ubuntu-shell-tools/SKILL.md) 和当次获取的 [shell_tools](https://github.com/0xdevelop/shell_tools) 已有安装脚本。没有对应脚本才用该软件官方入口。不把上游脚本复制进本仓或其他 Skill。
- 制作、渲染或导出 Blender 资产，以及按尺寸建模、工程制图和 CAD 重绘，用 [blender](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender/SKILL.md) 按交付物选工具。开发 Three.js 场景、交互或加载现成模型用 [threejs](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/SKILL.md)。只有交付跨两端时才衔接。按实际版本查完整官方原文，先验证正确性，再优化视觉并复验。

### xjb_code 怎么连

按[场景查 MCP 方法、必填参数、返回值和错误处理](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/mcp.md)。用当前连接的工具定义和服务端同版生成索引核对，任务锁与断点的执行条件沿用主引擎。

连接按条目核对。插件自带的 `xjb-code` 和用户在宿主里单独添加的 `xjb-code` 是两条。插件自带条目连不上，只说明它写的地址当前不可达，不说明用户单独添加的那条不可用。`http://127.0.0.1:12100/` 没有进程在听，就是这个地址不可达。

需要协同时，先核对当前会话实际可调用的工具。握手和 `tools/list` 成功后，宿主仍可能跳过部分工具。本文使用业务方法原名，调用时以原连接提供的工具名和参数为准。缺少所需方法时先查宿主的名称限制、启用范围和跳过原因，保留仍可用的能力，不能据此判定服务离线。

用目标会话的 `auth.jwt_token.check` 确认身份，再按任务读取原项目或断点。连接被拒、超时、地址变量未展开或工具未获准入时，身份仍未验证。身份检查返回 `10004` 时，暂停该连接的受保护操作，核对原地址、鉴权模式和认证头。不要为排查而解密宿主凭证、读取钥匙串或把密钥发到其他地址。获准直连时也要沿用原地址与原认证方式，直连结果单列。没有新的配置、运行版本或响应证据时，说明缺口，停止重复探测。

**首次启用时**，先核对插件来源。各宿主共用源码、公共版本与 Skills，通过自身市场或导入入口独立安装和更新。宿主提供的 Skill 链接只说明当前可见。独立安装要核对该 Agent 自己的安装记录和路径。只使用 Skills 不准备 MCP。需要接入时，在当前宿主按实际范围处理。下面命令里的 `<这份 SKILL.md 所在的技能目录>` 换成这份 SKILL.md 所在目录的绝对路径，不是项目目录。

- **Mira** 先核对会话实际使用的连接。`sh "<这份 SKILL.md 所在的技能目录>/scripts/prepare-mira-mcp.sh"` 只读检查 Mira 管理的条目。已有原生连接能完成任务时沿用它。插件项仍含未展开的变量时跳过该项。仅在用户选择 Mira 全局共享且缺少个人项时，给上述命令加 `--create` 准备空条目。实际 URL 和 Bearer 由用户在 Mira 填写。保留其他宿主的安装、凭证和范围。
- **Magpie** 按[安装与迁移说明](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#magpie)从同仓 `skills/` 目录导入插件。在资源库独立管理 `xjb-code`，保留原地址、认证头和分发范围。按目标智能体实际收到的连接验证身份。
- **Hermes Agent** 使用 `hermes plugins config <已安装插件 ID>` 提供的地址和 API key。在运行该 profile 的会话中执行 `sh "<这份 SKILL.md 所在的技能目录>/scripts/prepare-hermes-mcp.sh"`，让原生连接引用这两项。单独启用 Skills 时可留空。
- **Orca** 自动注册回环服务。若实际引擎已有有效私有连接则继续使用。首次配置私人地址时打开命令面板中的「xjb_coding：显示 Orca MCP 导入模板」，在宿主的 Custom server 粘贴后填写 URL、API key。已有个人项可直接编辑。只向本次 agent 和工作区投放所需连接，按发现的服务命名空间调用。
- **Grok Build** 桌面核对插件 Configure 或用户、项目 `.cursor/mcp.json`，托管云端核对 Cloud Agents 启用的个人或团队 MCP，终端按 [Grok 连接诊断](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/references/agents/grok-build-official.md) 核对实际来源、准入和调用名。

多个入口同时可用时，按当前宿主和引擎区分连接来源。首次执行优先使用已授权的本引擎专用连接，缺少专用入口时可用获准的共享连接。续做优先核对原连接、服务、用户、项目、实例和任务锁，固定同一入口完成本批写入。个人项、插件项和内置项可能同时存在，不能按显示名或最近使用时间认定执行者。身份或项目不符、权限被拒时停下受影响的写入，不切换凭证重试。

已有私有连接时，核对 Codex 的 `config.toml`、Claude Code 的 `/plugin` 配置或对应宿主登记的条目。在 [Claude Cage](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/references/agents/claude-code-official.md#claude-cage) 中按隔离环境和当前账号核对，主机安装记录不能证明环境内已加载。沿用实际认证通过的连接，保留其他条目的配置与授权范围。单条连接失败时，按该条目排查，禁止覆盖可用配置或改走宿主登录。

服务不可用时，按随包 `.auto_coding/start_coding.md` §0.1 在原项目的进度文档或 `.auto_coding/tasks/TRACKER.md` 续做。首次启动、恢复会话、每个离线批次结束及下一次 tick 由执行者复查原连接和项目归属。每批由一名 controller 将进度核对接回原项目与会话，保留任务 ID 和已接回的回执。

账号凭证只放在此连接的 HTTP `Authorization: Bearer` 头。`xjbk_` 是用户自己的 xjb_code 签发的 API key。登录 session 使用服务签发的 JWT。用户本人登录 Dashboard 管理账号和密钥，绑定 Google 验证器后每次密码登录都要验证动态码。成员授权和技能目录维护由平台管理员登录 Dashboard 办理。管理员的 API key 也只能调用对外项目接口。不要索取登录令牌、密码、二维码或动态码。程序只用 `auth.jwt_token.check` 核对当前连接。各引擎优先用各自的密钥，只有明确授权才共用连接。实例私有的 `agent_token` 仅传给原连接声明该参数的方法。公开 `agent_id` 无法证明执行身份。按随包 `.auto_coding/start_coding.md` §0 核实服务能力。

### 触发条件

先按用户要做的事判断。仅安装插件、咨询用法、审计规则或使用单项 Skill 时，不初始化项目。用户明确要在目标项目启用工作流时，核对已有状态和 MCP。以下是常见说法。

- `使用 xjb_coding`
- `初始化 xjb_coding`
- `setup xjb_coding`
- 或：用户要求"用这个 skill 开始编码"、"启用自驱编码"等含义相近的表达

接手、换窗、压缩后或按原 ID 续做时，按本次加载的 `.auto_coding/start_coding.md` §0、§7.3 核对最新要求、任务依赖、当前项目和一手证据。重新判断旧结论与阻塞，再推进并验证授权范围内尚未完成的工作。仅恢复上下文、只查或评估时守住原范围。不要重复部署、建会话或拆单。安装插件不等于授权修改任意目标项目。

### 初始化执行步骤（仅在用户要求首次启用且确需部署时）

```
INIT-1. 定位 Skill 源目录
  → 本 SKILL.md 所在目录即为 Skill 根目录（记为 $SKILL_DIR）
  → $SKILL_DIR/.auto_coding/ 是待复制的工作目录

INIT-2. 定位目标项目根目录
  → 优先使用用户在消息中明确指定的路径
  → 未指定则检测当前工作目录（pwd）
  → 仍无法判断则询问用户："请告知项目根目录路径"（唯一需要问的情况）
  → 记为 $PROJECT_ROOT
  → 任何部署/写入前先按主引擎 §0 核对 MCP 连接、认证、项目归属与已有任务/会话
  → 按「仓库访问与 GitHub 连接器」核对目标仓，先完成可写 fork 的同步
  → 发现原状态则结束 INIT 分支并按 §7 恢复，不因本地没有 .auto_coding/ 而重新初始化

INIT-3. 检查 .auto_coding/ 是否已存在
  → 若 $PROJECT_ROOT/.auto_coding/ 已存在：
      保留全部现有状态，核对项目绑定、任务和会话，按主引擎恢复
      不整目录覆盖；缺少必要规则时，仅在已授权范围内补入缺失规则文件
      更新已存在规则须先对比并保留项目定制，不重复初始化

INIT-4. 复制 .auto_coding/ 工作目录
  → 仅在目标目录不存在且本次已授权部署时复制
  → 将 $SKILL_DIR/.auto_coding/ 复制到 $PROJECT_ROOT/.auto_coding/
  → 保留目录结构，包含所有子目录和模板文件
  → 输出："✅ 已复制 .auto_coding/ 到项目根目录"

INIT-5. 配置 .gitignore
  → 读取 $PROJECT_ROOT/.gitignore（不存在则创建）
  → 检查是否已包含 .auto_coding/ 条目
  → 未包含则追加：
      # AI 自驱编码工作区（本地专用，禁止提交）
      .auto_coding/
  → 输出："✅ 已更新 .gitignore"

INIT-6. 检测当前 AI 工具并复制对应配置文件
  → 按实际宿主选择配置；已有规则先对比，仅合并缺少的 xjb_coding 引用：

  | 检测条件 | 判断工具 | 执行操作 |
  |---------|---------|---------|
  | 当前宿主为 Claude Code | Claude Code | 缺失时用 $SKILL_DIR/CLAUDE.md；已有则保留原文并去重合并入口引用 |
  | 当前宿主为 Grok Build Agents Window（含原 Cursor） | Grok Build | 先核对插件和项目已加载的规则，缺少工作流入口时按 §五 补齐 |
  | 当前宿主为 Windsurf | Windsurf | 缺失时用 $SKILL_DIR/.windsurfrules；已有则保留原文并去重合并入口引用 |
  | 当前宿主为 Codex，或技能列表里只有名字、没有说明 | Codex 等 | 把 $SKILL_DIR/universal_system_prompt.md「先打开技能再动手」一节合并到该宿主读取的项目规则文件，Codex 为项目根 AGENTS.md。文件缺失时新建，已有则保留原文，只补缺少的条目 |
  | 以上都不满足 | 未知工具 | 跳过，在 INIT-7 提示用户手动配置 |

  → 输出："✅ 已复制 [工具名] 配置文件" 或 "⚠️ 未检测到工具类型，跳过配置文件复制"

INIT-7. 汇总部署前已核对的 xjb_code MCP 状态（可选增强后端）
  → 逐条核对已发现的 xjb-code；不使用领取任务等业务操作探活
  → 请求能打开只记服务可达。auth.jwt_token.check 成功才记认证通过
  → 认证通过且账号、项目和授权吻合 → 标记 MCP_AVAILABLE=true，优先沿用原连接
  → 一条地址不可达或返回 10004，只标记这一条；其他条目继续核对
  → 无可用连接 → 标记 MCP_AVAILABLE=false。区分服务不可用和身份或权限问题，按 §0 处理
  → daemon 不是必需；MCP 模式下任务并发、断点续做、远程审批更可靠

INIT-8. 输出本次实际完成摘要（跳过、复用、失败逐项说明，不把示例打勾当作已完成）
  → 格式：
    ---
    🎉 xjb_coding 初始化完成
    项目路径：$PROJECT_ROOT
    已完成：
      ✅ .auto_coding/ 工作目录已就绪
      ✅ .gitignore 已配置
      ✅ [工具配置文件] 已复制（或 ⚠️ 未检测到工具，请参考 SKILL.md §五 手动配置）
    xjb_code MCP daemon：
      （若 MCP_AVAILABLE）✅ 认证通过的那一条可用 → 工作流由 daemon 驱动（强一致 / 多 agent / web UI）
      （服务不可用）按 §0.1 回退到 markdown 模式，保留原任务与接回标记。
      （身份或权限问题）保留原状态，暂停受影响的操作，不创建替代记录。
        各宿主同一条规则，见上文「xjb_code 怎么连」。
        插件自带地址不可达，只说明那一条不可达；用户单独添加的条目单独核对。
        分开报告服务可达、工具准入和认证结果。身份检查返回 10004 时核对该条 Bearer。
        保留原任务与离线进度，在下一执行批次按 §0.1 检查并接回。

    下一步：在此工具中输入触发词开始编码：
      读 .auto_coding/start_coding.md
    ---

INIT-9. 按用户已选择的模式继续
  → 已明确提供开发要求与授权时进入该流程，不重复询问
  → 仅要求安装或初始化时，到此结束；--refine / --task_plan 仍在对应阶段停止
```

### 初始化注意事项

- INIT-4 复制操作**不修改** `start_coding.md` 主体内容，只复制文件
- 若用户已在消息中同时提供了需求（如"初始化并开发一个 xxx 功能"），完成初始化后**自动衔接**编码流程，无需等待
- 初始化失败（如路径权限问题）时，输出具体错误原因和手动解决步骤

---

## 一、Skill 触发说明

### 对 AI 工具的触发方式

| 工具 | 触发方式 |
|------|---------|
| **Claude Code** | 在项目根目录执行：`claude "读 .auto_coding/start_coding.md"` |
| **Grok Build（原 Cursor）** | 在已加载插件的项目会话中输入 `读 .auto_coding/start_coding.md`。只做某一步时可用[桌面命令](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#grok-build)选择细化、规划、续做或只读审计。 |
| **Trae** | 在 Chat 中输入：`读 .auto_coding/start_coding.md` |
| **Windsurf (Cascade)** | 在 Cascade 对话框中输入：`读 .auto_coding/start_coding.md` |
| **Copilot Chat** | 在 Chat 中输入：`读 .auto_coding/start_coding.md` |
| **Cline / Roo** | 在 Task 框中输入：`读 .auto_coding/start_coding.md` |
| **hermes-agents / OpenClaw** | AgentSkills 规范安装后，对话发：`使用 xjb_coding` |
| **通用** | 任意 AI 助手，在对话开头发送：`读 .auto_coding/start_coding.md` |

> 触发词后可追加可选参数，详见下方"模式参数"。

### 模式参数速查

| 参数 | 行为 | 何时用 |
|------|------|--------|
| （无参数） | **全自动**：细化需求 → 拆任务 → 编码，一气呵成 | 直接开干 |
| `--refine` | 只细化需求，保存到当前状态后端（markdown 用 `requirements/details/`），**停止** | 需求碎片化或术语混乱 |
| `--task_plan` | 接续已细化需求做任务分解，写入当前状态后端，**不写代码，停止** | 需要人工确认任务列表 |
| `--worker <agent-id>` | 多智能体并行开发：恢复或领取授权任务，按项目既定隔离与集成方式推进 | 多 IDE / 多会话并发 |
| `--tick [N]` | **准 runloop**：恢复状态 → 领至多 N 任务（默认 1）→ 四层门禁 → 写状态 → 结束本轮 | 外部循环驱动（宿主定时循环 / cron / headless CLI） |

**主流程递进**：`--refine` → `--task_plan` → `--worker`，无参数是三者完整串联；`--tick` 是同一主流程的有界切片，供外部循环反复触发。

需要 Dashboard 定期任务、微信 ClawBot 状态汇报或手机下发目标时，读取 [Runloop 接单与续做](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/runloop.md)，使用 `xjb_code runloop` 原生 Go 执行端。收到执行端的 `run_id` 和结果文件路径时按该契约推进，不重复初始化或领取同一轮次。

---

### 打包与发版

收到打包、发版、升级发布脚本或修复 Actions 的任务时，先按同版 [打包发布指南](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/release.md) 核对已有入口、版本源、目标平台、产物和恢复方式。只要求发版时执行本仓已确认的流程。接入或改造时从本技能的 `scripts/release/` 复制模板，只填项目自己的步骤，再按授权合并差异。推送、打标签和发版各自核对授权。

### 独立任务委派（可选）

普通并行任务优先使用当前宿主已授权的子任务能力。指定 Grok Build 接手有明确范围和验收条件的任务时，按 [grok-delegation](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/grok-delegation/SKILL.md) 复用原会话或通过 `acpx grok-build` 派发一次。只查先决条件不会派发。缺少委派能力时由主 agent 沿原授权继续，任务已发出时先核对在途工作。

### 各宿主如何调用同一份工作流

controller / worker 协作规则（角色、委派 brief、worker 硬边界、审查标签 OK / MUST FIX / RISK / STOP、恢复顺序）只有一份：`.auto_coding/AGENT_COLLABORATION.md`。既有知识与工具复用、意图与既有演进、对用户的交付和原则底线也写在该文件，不另建原则或调度说明。各宿主只是执行层不同：

| 宿主 | 调用 | worker 形态 | 备注 |
| --- | --- | --- | --- |
| Claude Code | 插件安装后按触发词自动命中 | 按当前宿主提供的 `Agent` 子代理协作 | 凭证只进 `/plugin` 的 `mcp_api_key`。会话有 `/advisor` 时按下文查漏 |
| Codex | `$xjb-coding` 或触发词 | 使用当前会话已授权的子任务能力，父 agent 汇总验证 | 凭证只写 `~/.codex/config.toml` 的 `http_headers.Authorization` |
| Hermes Agent | 整包装好后按描述匹配，也可单独安装 Skill | 宿主自身的子任务机制 | 整包提供当前 profile 的服务地址与 API key 设置 |
| Grok Build | 桌面在 Customize 安装，托管云端加载账号或团队插件，终端按其版本加载 | 采用当前执行环境公开的子任务能力 | 在实际会话核对 Skill 来源，私有连接按上文「xjb_code 怎么连」验证 |
| Orca、Mira | 从宿主启用本插件后，在目标会话读取 Skill | 由实际运行的引擎执行 | 宿主绑定的 MCP 与引擎已有的连接按上文「xjb_code 怎么连」核对 |

执行宿主是 Claude Code，且当前会话有 `/advisor` 时，用它做当场协同复核。编码、设计在定形前问一次，宣布完成前再问一次；需求要落成结构时也问。它只指出遗漏、与已定架构的冲突，以及会造成返工的点。执行者保留结论、改动和验证，不把任务交给它。它不另起流程，不扩大范围，不代替用户拍板。小改动和工具结果已经决定的下一步不问。当前会话没有 `/advisor` 时照常做。其他宿主不使用这条。

任何宿主都不得让 worker 在开工后扩大范围；MCP 可用且已认证时使用原服务端状态，确实不可用才用 `tasks/TRACKER.md` 记录状态、`DISPATCH.md` 协调单机软锁。恢复、锁和存档分别以主引擎 §0 / §6 / §7 为准，各宿主不另定协议。

## 二、安装 / 使用步骤

### 方式 A：Plugin 宿主安装

按实际宿主的[插件安装说明](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md)安装。发送 §一 的触发词后，按 §零 核对首次启用与续做，已有项目复用原状态。

### 方式 B：其他 AI 工具（手动）

1. clone 本仓库到本地
2. 在 AI 工具中告知它读取 SKILL.md：路径 `skills/xjb-coding/SKILL.md`
3. 发送触发词（如 `使用 xjb_coding`），AI 先核对首次启用或续做；确需部署且已授权才执行 INIT

完全不通过 AI 触发、且目标目录尚不存在时的兜底：

```bash
test ! -e /your/project/root/.auto_coding && cp -R skills/xjb-coding/.auto_coding /your/project/root/.auto_coding
```

然后在目标项目按 §一 发送触发词进入编码流程。

> 主引擎可从本次加载的 Skill 目录读取，不要求为读取或 MCP 续做部署到目标项目。
> `requirements/` 目录及其内容完全可选——可以没有、可以只有一句话、也可以是完整文档，AI 都能处理。

---

## 三、目录结构说明

```
your-project/
├── .auto_coding/                    ← Skill 本体（复制到项目根目录）
│   ├── start_coding.md              ← 主引擎规则，升级时保留项目定制
│   ├── AGENT_COLLABORATION.md        ← 同一协作协议，各宿主引用
│   ├── DISPATCH.md                   ← markdown 回退的单机软锁，MCP 模式不用
│   ├── requirements/                ← 需求文件（可选；MCP 模式下用 requirement.* 工具，下面文件作起点输入）
│   │   ├── 0_<主题>.<ext>           ← 原始需求（md/pdf/png/jpg 均可）
│   │   ├── v<版本>_<主题>.<ext>     ← 版本迭代需求
│   │   ├── backlog.md               ← 草稿（AI 不自动拆任务）
│   │   └── details/                 ← --refine 输出的细化需求
│   │       └── <topic>_details.md
│   └── tasks/                       ← 仅 markdown 回退模式使用；MCP 模式状态在 SQLite
│       ├── TRACKER.md               ← markdown 回退：进度真相源
│       └── [层级]/                  ← 各层任务文件
│           └── TASK-XXX.md
├── .gitignore                       ← 需包含 .auto_coding/ 排除规则
└── ... (项目源码)
```

> **MCP 模式下**：上面 `tasks/` 目录基本不用——任务状态全部在 xjb_code daemon 的 SQLite 里，通过 `task.list` / `task.next` 等 MCP 工具访问。`requirements/` 目录的 md/pdf/png 文件仍可作为 AI 拆需求的起点输入。
> **markdown 回退模式下**（daemon 不可用）：上面所有文件都启用，AI 手动维护 TRACKER.md。

---

## 四、.gitignore 配置

将以下内容添加到项目 `.gitignore`，确保 `.auto_coding/` **永不进入版本库**：

```gitignore
# AI 自驱编码工作区（本地专用，禁止提交）
.auto_coding/
```

---

## 五、各 AI 工具配置建议

### Claude Code

在项目根目录创建 `CLAUDE.md`，写入：

```markdown
## AI 编码规范
读 .auto_coding/start_coding.md 进入自驱编码模式。
本项目使用 xjb_coding skill，触发词：读 .auto_coding/start_coding.md
```

### Codex

Codex 默认只给模型看技能名和路径，不给说明。在任务里写 `$xjb-coding:技能名` 点名最可靠。作为补充，把 `universal_system_prompt.md` 的「先打开技能再动手」一节合并到项目根 `AGENTS.md`，保留已有内容，不重复添加。

### Grok Build Agents Window（原 Cursor）

整包通过 `.cursor-plugin/plugin.json` 的 `rules` 加载 `cursor_rule.mdc`。插件或项目已提供同一入口时直接复用。仅在首次启用、用户已授权部署且缺少入口时，才将该模板合并到项目 `.cursor/rules/xjb_coding.mdc`，保留已有项目规则。

### Trae

将 `trae_agent_prompt.md` 中的内容粘贴到 Trae 的 Agent 系统提示词设置中。

### Windsurf

将 `.windsurfrules`（见附件）文件放到项目根目录。

### 通用（任意工具）

将 `universal_system_prompt.md` 的内容设为该工具的系统提示词或自定义指令。

---

## 六、Skill 核心能力速览

详细步骤见 `start_coding.md`。规则更新时按[已有项目升级](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#已有项目升级)核对宿主加载版本与项目定制，正常续做沿用原状态。

- **自动识别项目语言**（Go/Rust/TS/JS/Python/Java/Kotlin/C++/C#）并加载对应工具链命令
- **需求管理**：MCP 工具 `requirement.add` / `refine` / `detect_drift`，markdown 模式支持 md/pdf/png/jpg 格式
- **任务拆解**：按优先级（P0~P3）和可独立验收的边界拆分。父子关系表达拆分，工作流阶段表达执行位置。只有同项目内必须等前置完成才能领取的待办才用 `task.assign`，按每个前置登记一次。用 `task.get` 核对直接前置和后续任务。
- **关系联动**：先核对当前服务提供的方法和参数。已明确归属的需求或执行目标用 `task.reference` 关联，按 `reference_kind` 和 `reference_id` 用 `task.list` 反查。项目间已确认的协作关系由项目所有者用 `project.dependency` 维护，`project.get` 查看可见的上下游。两类关系都不改变领取或访问权限。旧服务未提供这些字段时保留未知状态，不按同名或时间推定关联。
- **增量验证与最终验收**：代码按需红→绿→重构；四层质量门禁（L1 工程 / L2 架构 / L3 业务 / L4 业务专项扩展）按任务类型验证，复用前提未变的历史证据，最终收口满足项目既定验收；由 `project_template_go` 实例化或带 GitHub Release 安装与 systemd 服务的项目，L4 必须包含 [产品验收闭环](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/product-acceptance.md)；BUILD/TEST/FMT_CHK 全绿仅是 L1 子集
- **准 runloop**：`--tick [N]` 把主流程切成幂等有界工作单元，任何外部循环（宿主定时循环 / cron / headless CLI / 编排器）都能驱动；卡住不阻塞，标 blocked 继续
- **多智能体并发**：MCP 模式用 `task.lock` 原子领取与接手，离线沿用 §0.1 与 `DISPATCH.md`。
- **上下文保护**：`session.checkpoint` 写 L3 memory，新会话 `session.restore` 续做
- **卡住 / 决策点**。先查已有授权。仅实质越界或缺少用户必要决定时按主引擎 §4 调用 `request.approval`。非交互场景记录阻塞，不以超时代替同意。
- **观测与响应**。Web Dashboard 默认 `:12101`，大屏和工作台默认展示全部可见项目。用[工作台查询示例](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/mcp.md#从工作台核对执行情况)核对需求、任务、流程和调度。项目是否完工看 `project.list` 返回的 `workflow_status` 和 `completed`，空项目不算完工。
- **动态 skills 路由**：daemon 侧 `skills.route(role, tags, project_id)` 按适配度返回 DB 化规则单元供注入系统提示词；`skills.feedback` 计分优胜劣汰（§0 状态后端契约的规则集方向落地）
- **接入引导**。MCP 提示词 `workflow_guide` 只返回共享目录的规则。项目规则通过已认证的 `skills.route` 传项目 ID 获取。服务启动只补缺失的默认引导，保留已有定制。日常引用宿主 Skill 无需将其写入服务目录。只有明确需要服务跟踪专项流程时才按[专项技能与产物](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/mcp.md#专项技能与产物)核实清单与权限。

> **状态后端契约**：需求 / 任务 / 锁 / 审批 / 会话是同一套操作语义，markdown 文件与 xjb_code DB 只是两个后端实现；后端切换不改变工作流规则。**自驱动力来自宿主执行循环，不依赖 MCP**——MCP 换来的是强一致锁、跨机状态、远程审批与观测。

> **驱动模型**：上述增强能力可由 [xjb_code MCP daemon](https://github.com/0xdevelop/xjb_code) 提供。`xjb_code` 可单独作为 MCP Streamable HTTP 后端使用；与本 skill 配合时，AI 会按工作流自动调用工具。daemon 不可用时必须自动回退到 markdown 模式（功能受限）。

---

## 七、快速参考：通用质量约束

以下是通用基线，按宿主安全要求、用户现行授权与已确认项目约定适用，不自行扩大范围。提交身份与通用安全约束见 `start_coding.md` 文首「提交身份」与 §8。既有知识与工具复用、意图与既有演进、对用户的交付和原则底线见 `AGENT_COLLABORATION.md`。

- 构建与测试使用项目既定工具和环境；不擅自安装或改环境
- ❌ 禁止 `git add -A` 或 `git add .`（只精确 add 本任务涉及的文件；发版脚本除外）
- ❌ 禁止跳过四层质量门禁（L1 工程 / L2 架构 / L3 业务 / L4 专项全过才能标记 ✅；BUILD/TEST/FMT_CHK 全绿仅是 L1 子集，不等于完成）
- ❌ 禁止擅自修改架构（先查已有决定与授权；未获授权的实质变化才询问）
- ❌ 禁止将 `.auto_coding/` 下任何文件加入 git
- ❌ 禁止削弱有效断言来伪造通过；按已授权契约更新测试须保留需求依据
- ❌ 禁止提交含硬编码密钥 / 密码 / token 的文件
- ❌ 禁止 force-push（含 `--force` / `--force-with-lease`），不擅自改写已推送历史；提交不得出现协作者（包括 AI / Cursor），正文见 `start_coding.md` 文首「提交身份」
- 适用时的产品验收闭环（GitHub Release assets 下载 → 官方安装脚本部署到脚本指定目录 → systemd 启动 → 跑完全程得到预期业务结果 → 官方脚本卸载 → 根 `docs/` 实测文档）见 [产品验收闭环](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/product-acceptance.md)；该约束由 `start_coding.md` L4 / §9 引用，不是可选建议

### 跨平台文件行尾

- 先查目标仓库的 `.gitattributes`、编辑器配置和格式要求。已有文件保留约定行尾。无明确约定时，新增跨平台源码、脚本和生成文本使用 LF。需要稳定检出的路径声明 `text eol=lf`，仅对明确要求 CRLF 的路径声明 `text eol=crlf`。二进制和必须逐字节保留的原件用 `-text`，按原始字节校验。
- 生成器、测试或 CI 新建独立 Git 仓库时，在首次暂存前声明所需行尾规则。克隆后仍需生效的规则随该仓库提交。不要修改用户的全局 Git 配置、屏蔽警告或顺带重写无关文件。
- 遇到 `LF will be replaced by CRLF` 等警告，先核对命令退出码、失败步骤和实际文件所在仓库。用 `git ls-files --eol -- <路径>` 对照索引与工作区，用 `git check-attr text eol -- <路径>` 查生效规则。修复后在受影响的检出条件下复测脚本、生成物或哈希，单独报告仍未验证的平台。

---

## 八、Skill 文件清单

| 文件 | 用途 | 放置位置 |
|------|------|---------|
| `SKILL.md` | 本文件，Skill 使用说明 | Skill 根目录 |
| `.auto_coding/start_coding.md` | 主引擎，AI 读取并执行 | 项目根目录下的 `.auto_coding/` |
| `.auto_coding/AGENT_COLLABORATION.md` | 各宿主共用的协作协议，含既有知识与工具复用、意图与既有演进、对用户的交付和原则底线 | 项目根目录下的 `.auto_coding/` |
| `.auto_coding/DISPATCH.md` | markdown 回退的单机软锁；MCP 模式不用 | 项目根目录下的 `.auto_coding/`，不入 git |
| `CLAUDE.md` | Claude Code 项目指令 | 项目根目录 |
| `cursor_rule.mdc` | Grok Build 桌面规则入口 | 整包自动加载，项目补充方式见 §五 |
| `trae_agent_prompt.md` | Trae Agent 系统提示词 | Trae Agent 设置 |
| `.windsurfrules` | Windsurf Cascade 规则 | 项目根目录 |
| `universal_system_prompt.md` | 通用系统提示词 | 任意 AI 工具系统提示词设置 |
| `gitignore_snippet.txt` | .gitignore 追加片段 | 合并到项目 `.gitignore` |
| `references/product-acceptance.md` | 可安装产物的产品验收闭环（项目约束） | Skill 目录 `references/`；由 `start_coding.md` L4 / §9 / 完工验收引用 |
| `references/projects.md` | 项目识别与共享范围 | Skill 目录 `references/` |
| `references/mcp.md` | MCP 场景调用与服务端同版接口索引 | Skill 目录 `references/`，按需读取 |
| `references/release.md`、`scripts/release/` | 打包发布指南和可直接复制的模板 | 同版 Skill 目录，按项目需要使用 |
| `references/runloop.md` | Runloop 接单与续做 | Skill 目录 `references/` |

---

> 目标项目的定制优先记入 `start_coding.md` 末尾“项目特定约定区”，便于升级时对比保留；此安排不赋予 Skill 高于用户或项目约定的优先级。本仓技能源文件可在用户授权下维护。
