---
name: sketch-to-prototype
description: 用户要求把草图、截图或需求片段做成可点击的 UX 原型时使用，交付前验证交互。仅要求「规划原型」时使用 planning-prototype，仅需图表或设计建议时不启动原型工作流。
metadata:
  version: "0.1.0"
---

# Sketch to Prototype

根据输入核对产品需求，输出相互可追溯的产品模型、UX 决策、可点击原型和审核结果，供开发者继续编码。已有规划原型时复用已确认的角色、流程和字段，保留原编号与产品模型 ID 的对应关系。

## 边界

- 本 Skill 是 `xjb_coding` 中的宿主中立入口，适用于 Codex、Claude Code、Hermes、OpenClaw 及其他支持 Agent Skills 的宿主。
- `xjb_coding` 是规则第一源。不要把本文件或工作流清单复制成 `xjb_code` 内的另一份可独立编辑规则。
- `xjb_code` 负责同步、运行、任务、审批和产物状态。服务不可用时按下方规则续做。
- 除用户所用宿主模型外，新增工具链只选开源且可免费本地运行的实现。优先 MIT，其次 BSD、Apache-2.0；不引入 GPL/AGPL 依赖。
- 默认输出桌面 Web 原型；用户明确指定移动端或其他平台时才改变。

## 启动

1. 完整读取 `references/workflow.yaml`；它是阶段、依赖和必需产物的机器可读契约。
2. 读取 `references/product-model.md`；所有页面、状态、动作和跳转都必须有稳定 ID。
3. 查找项目配置 `.product-prototype.yaml` 和已有构建命令。缺项时参考 `assets/product-prototype.example.yaml`，其中的 React 示例仅适用于没有既定技术栈的项目。无需用户先建配置。
4. 盘点用户指定输入；未指定时查找 `sketches/`、`references/` 和需求说明。保留原文件，不移动、不覆盖。
5. 宿主可直接引用本 Skill 完成原型交付。仅需本地原型时按下方六个阶段验证和交付，无需向服务登记技能。项目已采用服务跟踪该流程或用户要求联动时，按 `xjb-coding` 的 `.auto_coding/start_coding.md` §0 和 [MCP 场景说明](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/mcp.md#专项技能与产物)核对身份、项目及实际工具参数。续做时用原 `project_id` 和 `workflow_run_id` 调 `workflow.get`，沿用该次固定的版本和清单。新建运行时按以下步骤核对。
   - 调 `skills.source_status(project_id=<原项目 ID>, name="sketch-to-prototype")`。服务端优先查项目技能目录，未命中再查共享目录。确认技能已启用，且来源仓、版本、哈希均匹配后才启动。
   - 未登记（`skill not found`）或同源版本、哈希不符时，将目标项目 ID（或明确授权的共享目录）、技能名、来源仓、版本、本 `SKILL.md` 和 `references/workflow.yaml` 原文交给平台管理员。由其登录 Dashboard 后通过控制台 `skills.sync` 同步，执行端用 `skills.source_status` 从原项目回读。MCP 和 API key 均不能同步。
   - 遇到同名异源、停用、缺少工具或权限不足，说明缺口并暂停受影响的操作，继续获准的材料整理和核对。不覆盖记录、换凭证或另建账本。
   - 项目成员用 `workflow.start` 提交 `project_id`、`skill_name="sketch-to-prototype"` 和用户主语言 `language`（如 `zh-CN`）。API key 调用还须传本项目实例的 `agent_id` 和 `agent_token`。记录返回的 `run.workflow_run_id` 和 `tasks[].task_id`。阶段任务和依赖已生成，沿用这些任务执行，不重复建单。
6. 只有服务不可用时才按 §0 回退，在原项目保留相同阶段、产物和审核要求。恢复后按 §0.1 核对原运行和任务，再接回进度。

## 执行原则

任务描述、产品文档、原型界面和交接说明跟随用户主语言。Skill 名、阶段 ID、字段名及其他机器标识保持契约原文。

### 1. Understand

- 读取全部草图、截图和文字，在输入清单中记录来源与范围，保留原件。
- 对每条结论标注 `confirmed`、`inferred` 或 `proposed`。
- 识别目标用户、核心目标、业务对象、输入约束、成功条件和明显冲突。
- 只有会改变产品主体、数据含义或关键路径的缺口才请求用户决策；其余缺口采用可逆假设并记录。

### 2. Product Model

- 以 `output.product_model` 指定的文件为机器可读事实源，结构遵循 `references/product-model.md`。
- 建立角色、实体、信息架构、页面、状态、动作、跳转和关键用户流。
- 所有 `screen_id`、`state_id`、`action_id`、`flow_id` 稳定且唯一；后续原型实现必须引用这些 ID。

### 3. UX Design

- 先沿用项目组件和设计规范。需要补充交互或无障碍建议时可用 `ui-ux-pro-max`，需要梳理复杂分支时可用 [Archify](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/archify/SKILL.md) 画流程图。按需选择当前会话已授权的内置能力、Skill 或插件，同一用途选一个即可。核对建议是否适合实际页面，只把采纳的结论写入已有产物。未指定工具时可直接按产品模型完成设计。
- 在 `output.ux_decisions` 对应的文件中说明导航、层级、反馈、表单、确认、撤销、错误恢复和无障碍决策。
- 每个页面至少处理适用的 loading、empty、error、success 状态。
- 完成一条端到端主流程后再扩展次要页面；不做只有静态页面集合的“原型”。

### 4. Prototype

- 在 `output.prototype` 指定的目录生成可本地运行、可点击的前端原型。优先沿用目标项目的前端技术栈与构建命令。无既定方案时可选 React + Vite。
- 使用 mock data，不为原型虚构生产后端、鉴权或付费云服务。
- 每个页面根节点标记对应 `screen_id`，关键控件标记 `action_id`，使产品模型与代码可互相追踪。
- 不使用仅有图片热点的伪交互；表单、对话框、抽屉、导航、成功/失败反馈应真实可操作。

### 5. UX Review

- 按 [web-browser-debug](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/web-browser-debug/SKILL.md) 选择已授权的真实浏览器，按 `flow_id` 走通主流程，覆盖关键异常状态和键盘操作。设计建议或图表校验不能代替实际交互验收。宿主自带的 Playwright MCP 等入口可按该规则承担交互验收，无需因此给项目新增测试依赖。
- 要求交付可重复运行的自动化测试时，沿用项目原有语言、测试框架和运行命令，交付测试文件与执行结果。宿主本次交互记录不能替代这些交付物。
- 在 `output.review` 对应的报告中逐条记录流程、预期、实测、问题、修复和复测结果。临时截图和日志放在目标项目已被 Git 忽略的 `tmp/`。需随报告交付的截图经脱敏后放入报告同级的 `screenshots/` 目录。
- 发现主流程问题时直接修复并复测；不要把待验证的草稿称为完成。

### 6. Handoff

- 确认产品模型、原型和审核报告引用的 ID 一致。
- 在编码交接文档中写明运行命令、入口页面、已覆盖流程、尚未确认的假设，以及可直接拆成编码任务的清单。
- 只有必需产物存在、主流程可点击且 UX Review 通过后，才能完成工作流。

## 产物目录

路径以项目配置的 `output` 为准，未指定项使用下列默认值。阶段依赖与产物类型以 `references/workflow.yaml` 为准。

| `artifact.add.kind` | `output` 字段 | 默认路径 |
| --- | --- | --- |
| `source-manifest` | `source_manifest` | `product/SOURCE_MANIFEST.yaml` |
| `product-model` | `product_model` | `product/PRODUCT.yaml` |
| `ux-decisions` | `ux_decisions` | `product/UX_DECISIONS.md` |
| `prototype` | `prototype` | `prototype/` |
| `ux-review` | `review` | `review/UX_REPORT.md` |
| `coding-handoff` | `coding_handoff` | `product/CODING_HANDOFF.md` |

联动时由运行归属人或获授权的管理员在原运行仍处于 `running` 时用 `artifact.add` 登记产物索引。传 `project_id`、`workflow_run_id`、`kind`、`name` 和 `uri`（项目相对路径或 URI）。接口不上传文件，草稿显式传 `status="draft"`，验收后登记 `ready`。核对阶段任务全部完成、六类产物各有 `ready` 记录且实际验收通过后，再用原项目与运行 ID 调用 `workflow.complete`。
