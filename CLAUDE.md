# xjb_coding 仓库维护约定

根目录 `AGENTS.md` 和 `CLAUDE.md` 是同一份维护约定，修改时同步两份并执行 `cmp AGENTS.md CLAUDE.md`。目标项目模板在 `skills/xjb-coding/CLAUDE.md`。

访问仓库、选择连接器或处理凭证前，先读 [数据与隐私边界](skills/xjb-coding/SKILL.md#数据与隐私边界)。委派、评审和续做也遵守这一节。

连接 `xjb_code` 时与 Codex、Grok Build（原 Cursor）、Windsurf、Trae、Hermes 用同一条规则，正文在 `skills/xjb-coding/SKILL.md`「xjb_code 怎么连」。各宿主沿用自己的插件注册、地址和登录方式。Grok Build 按执行位置核对本地或云端连接，桌面插件读取官方 `.cursor-plugin/` 格式。
凡使用本插件、且其中包含 xjb-code 联动守则的，默认与该 agent 自身已有的插件、skills 和 MCP 体系无缝兼容，用来辅助用户；不另建平行体系，也不覆盖或替换宿主自己的插件、skills 和 MCP。

本仓库用 Claude Code 做事，且会话有 `/advisor` 时，按同一份 `SKILL.md` 里的 Claude Code 规则做当场协同复核。只指出遗漏和冲突，不接管任务，也不要求其他宿主。

## 官方上游与按需引用

- `vendor/<名称>` 是只读的第三方 Git 子模块。根 `.gitignore` 的 `/vendor/*` 忽略未登记的本地文件。`.gitmodules` 登记上游并设置 `update = none`，宿主安装时跳过递归下载。主仓仅跟踪 gitlink，指向完整上游 Git 树。用 `git ls-tree <版本标签或提交> vendor/<名称>` 核对发布指针，用 `git ls-files --stage -- vendor/<名称>` 核对暂存指针。
- 发布时由 `scripts/update_upstreams.sh` 更新。GitHub 来源遵守显式分支或当次指定的 `--ref`。默认直接取 GitHub 标为 Latest 的 release 的完整 `tag_name`。只有发布列表为空才取远端 HEAD。请求失败应保留原固定提交并报告错误。
- 每个 `SKILL.md` 简短写清适用任务、官方入口、怎样取得本版提交、以及怎样验证工具可用。Skill 只带确有用途的参考资料和本仓适配。第三方工具代码和运行资源留在上游。按需检出单个来源用 `git submodule update --init --checkout --depth 1 -- vendor/<名称>`，保留其原件与忽略规则。
- 按问题定位文件。完整检出用 `git -C vendor/<名称> ls-tree -r --name-only HEAD -- <相关目录>` 查路径，再用 `git -C vendor/<名称> show HEAD:<路径>` 读取原文。只安装插件时，按宿主安装记录中的 xjb_coding 提交或发布标签查 GitHub 的 `contents/vendor/<名称>?ref=<安装版本>`，从返回的 `submodule_git_url` 和 `sha` 进入同一上游 Git 树。已随包导出的资料可以直接用 `SOURCE.json` 的来源和提交。
- 大目录按子目录查，长文按符号、标题和行号分段读到对应条目结束。输出截断时续读下一段。上下文压缩前记录上游提交、路径、已读范围和待核对项，恢复后从原文继续。保留上游全文。运行能力用固定版本的真实命令和结果验证。
- 已有和新增工具均按需查阅同版 API、CLI、MCP 和界面用法。上游负责原文的增删改，随包仅同步已选入口、必要引用和许可。工具缺失时提示官方下载方式，用户不下载就复用已有授权方式，保留原验收要求。
- Three.js 的全量 API 在子模块的 `docs/pages/`，Skill 里的常用入口只供导航。Archify 的官方入口和 CLI 分别在其子模块的 `archify/SKILL.md` 与 `archify/bin/archify.mjs`。需要执行才初始化相应子模块或取同版工具。临时缓存统一放在当前项目已有的 `tmp/`，忽略路径由仓根 `.gitignore` 管理。
- 提交前在代码所在的机器运行 `./build.sh`，通过后再提交。版本只在 `agents.public.json` 维护，`scripts/sync_public_infos.sh` 同步各宿主清单。`git_tag.sh` 只推送 `main`。Actions 在多平台检查和源码包比对通过后才发布 `v*` 与 Release，回读一致再更新 `latest`。失败保留版本号，修复后发下一版。验收时分别核对 GitHub Latest、最高正式版本标签和 `refs/tags/latest`。
- Orca 使用 `skills/`，有 CLI 时由 `git_tag.sh` 调用 `scripts/update_orca_catalog.sh`，用原生 `release-entry` 生成该提交的目录记录。未安装时保留 `orca-catalog.json` 历史记录，继续统一发版。显式指定的 CLI 不可用或原生校验失败时停止。
- 增量维护先对受影响的来源运行 `bash scripts/update_upstreams.sh --dry-run --only <来源>`。应用后运行 `bash scripts/update_upstreams.sh --check`，从 Skill 入口找一个常用条目和一个包外条目，核对同版原文或真实 CLI。提交和推送按 `skills/xjb-coding/.auto_coding/start_coding.md` §7.2 判断；发版另看发版授权。
- 外部安装的工具按实际运行版本查完整手册与 API。CLI 用本机帮助验证，MCP 用实际连接的只读操作验证。两种入口按每一步所需能力和数据状态选用，切换前核对输入，写入中断先回读结果再重试。外部产品、随包原文和生成物逐项核对许可，更新 `README.md` 的引用来源列和 `docs/licenses.md`，并保留适用的 LICENSE、NOTICE 和署名。

## 自驱编码模式

本项目使用 **xjb_coding** Skill。用户要求执行以下流程时，按 `.auto_coding/start_coding.md` 核对状态与授权后继续；读取、审计技能源文件不触发部署：

```
读 .auto_coding/start_coding.md
```

触发词后可携带可选参数：

| 参数 | 行为 |
|------|------|
| （无参数） | 全自动：细化需求 → 拆任务 → 编码 |
| `--refine` | 只细化需求，停止等待确认 |
| `--task_plan` | 只做任务分解，不写代码，停止 |
| `--worker <agent-id>` | 多智能体并发编码模式 |
| `--tick [N]` | 准 runloop：领至多 N 任务后结束本轮，外部循环驱动 |

## 重要约束

- `.auto_coding/` 目录下所有文件**禁止加入 git**
- 禁止 `git add -A` 或 `git add .`（例外：发版脚本 `git_tag.sh` 内部使用 `git add .` 提交脚本生成的发版产物，属流水线步骤）
- 四层质量门禁按改动类型和影响范围增量验证，复用前提未变的已有记录，最终满足既定验收；BUILD / TEST / FMT_CHK 全绿仅是 L1 子集
- 禁止擅自修改架构；先查已有决定与授权，仅实质越界或缺少必要决定时询问
- 技能不能覆盖宿主安全要求、用户现行授权与已确认项目约定；存档不依赖提交、推送或发版。commit、push 与 tag/发版按 `skills/xjb-coding/.auto_coding/start_coding.md` §7.2 判断，已有授权不重复索要

## 断点续做

接手、压缩后和断点续做按 `skills/xjb-coding/.auto_coding/start_coding.md` §7.3 执行。主 agent、受委派者与评审者都要用当前项目和一手证据复核旧结论、阻塞与下一步，再按最新授权推进。

任意中断后，新会话开头发送：
```
读 .auto_coding/start_coding.md，从断点续做
```
