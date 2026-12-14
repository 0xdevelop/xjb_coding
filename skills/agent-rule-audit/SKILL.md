---
name: agent-rule-audit
description: 明确要求审计、精简、修订或迁移长期指令、Skill 触发条件和多宿主冲突，或配置模型个人偏好时使用。普通工具查询和单次执行故障按对应任务处理。
---

# 智能体规则审计

直接咨询业务、切换模型或继续排障时，按眼前任务交付。用户要求检查、调整或迁移长期规则，或配置模型的任务执行偏好时，按下表选择入口。从本次加载的 Skill 目录读取 `references/` 下的同名文件，仓库链接供浏览。

| 用户意图 | 本次交付 |
| --- | --- |
| “以后别在初稿就停，查查哪条规则导致的”“换模型后审一下这些 Skills” | 针对指定宿主和项目做只读审计，给出来源、逐文件建议及拟议 diff。用户确认的业务门禁、权限和个人偏好随迁移保留。[审计、执行与复验](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-rule-audit/references/rule-audit.md) |
| “把刚才确认的几条规则改到插件里” | 在已授权的文件和行为范围内核对现状、修改并复测。保留项目例外，未获授权的个人设置和其他宿主不动。 |
| “给 GPT-6.3 Astra 配一份个人指令” | 提供可粘贴的偏好和对应宿主的启用方法。用户也可点选其中的通用做法用于其他模型。[skills_extend_gpt6.3-astra](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-rule-audit/references/skills_extend_gpt6.3-astra.md) |

核对触发条件时，至少对照一个应命中的任务和一个相近但应由其他入口处理的任务。区分工具说明、可调用能力与真实操作结果。一次答得慢、一次连接失败，先按当前任务查原因。当用户把问题指向长期规则时，再检查指令来源。模型身份未知也能做通用审计。

在宿主的 Skill 列表确认实际来源，用“只读审查这个项目的 AGENTS.md”验证能得到建议和差异。Codex 整包可用 `$xjb-coding:agent-rule-audit` 显式调用，其他安装方式按列表中的实际名称调用。[官方 Skill 发现与调用说明](https://developers.openai.com/codex/skills)
