# Grok 公共市场提交稿

本次申请分发 `xjb-coding` 插件。来源填公开 GitHub 仓库，每位使用者自行配置可选的 `xjb-code` 服务。提交后由市场审核。[官方提交表](https://grok.com/marketplace/submit-a-plugin)

| 表单字段 | 建议填写 |
| --- | --- |
| First name | 提交人本人的名 |
| Last name | 提交人本人的姓 |
| Work email | 提交人能收审核反馈的工作邮箱 |
| Organization | `0xdevelop` |
| Organization handle | `0xdevelop`，表单已带 `@`，以页面的可用性检查为准 |
| MCP server URL or public GitHub repository | `https://github.com/0xdevelop/xjb_coding` |
| Logo URL | 如沿用组织头像，可填 `https://github.com/0xdevelop.png?size=256`（256 × 256 PNG） |
| Website（可选） | 可留空 |
| What it does | 复制下方的英文简介 |
| Where should it be listed? | 本次 Grok Build 申请选表单里的 **Cursor**。申请 **Grok Bot** 时应先在该产品完成验证。表单把普通 **Grok** 标为 *Coming soon*。 |
| How to test it | 复制下方的英文测试步骤 |
| 本地和 App 实测确认 | 提交人用待提交版本完成下方检查后再勾选 |

### What it does

```text
Adds coding, API testing, and architecture diagram skills to Grok Build. An optional xjb-code connection saves project progress across sessions.
```

### How to test it

```text
1. In Grok Build, open Customize, choose From GitHub Repository, and enter https://github.com/0xdevelop/xjb_coding. Install xjb-coding.
2. Start a new agent session. Ask: “Read the installed archify skill and tell me the upstream paths for its instructions and CLI.”
3. The skill identifies archify/SKILL.md and archify/bin/archify.mjs. This check works without an xjb-code account.
4. To test optional project sync, configure a reviewer-controlled xjb-code server and its API key. Call auth.jwt_token.check in the same session to verify the connection.
```

提交按钮同时表示接受表单链接中的 Publisher Terms。公共市场上架结果以审核回执为准。[提交表与条款入口](https://grok.com/marketplace/submit-a-plugin)
