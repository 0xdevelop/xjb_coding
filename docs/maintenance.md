# 维护

## 上游、安装版本和随包资料

`vendor/` 下的每个来源都在根 `.gitmodules` 登记。主仓记录的 gitlink 指向上游完整 Git 树。每个子模块设置 `update = none`，让使用默认递归克隆的宿主跳过第三方代码。开发者需要某个工具时执行 `git submodule update --init --checkout --depth 1 -- vendor/<名称>`。需要随包提供原文时，登记 `references` 和实际使用的 `referenceRoot`，按需用 `referenceScope` 或 `referenceUrl` 限定引用范围。新增智能体或宿主的官方资料可用已有的[来源登记脚本](../skills/agent-cli/scripts/add-source.sh)。

- **从本仓查。** 用 `git ls-files --stage -- vendor/<名称>` 核对暂存指针，`git ls-tree HEAD -- vendor/<名称>` 核对已提交指针。在指针对应的子模块用 `git ls-tree -r --name-only <提交> -- <目录>` 查全量索引，用 `git show <提交>:<路径>` 读原文。稀疏检出不影响该提交的文件索引。部分克隆缺少文件内容时，按需从同一提交读取，离线时明确缺少的条目。
- **从已安装插件查。** 随包资料的 `SOURCE.json` 给出仓库、提交和原始路径。只有 gitlink 时，按宿主记录的插件提交或标签查询 GitHub 的 `contents/vendor/<名称>?ref=<安装版本>`，取返回的 `submodule_git_url` 和 `sha`。同一问题下的文件和运行工具沿用该版本。长文按标题、符号或行号续读。
- **从外部工具查。** Blender 等由用户安装的工具先读取实际版本，再打开对应版本的完整手册或 API。CLI 能力查本机帮助，MCP 能力查实际连接。工具、官网正文及衍生资产的许可分别核对。[许可证与依赖边界](licenses.md)

## 两仓联动核对

按本次改动选取下列检查，记录各自的提交、实际服务版本、插件版本和验证环境。服务与插件独立编号，界面资源随服务二进制交付。校准和发版分开进行。

| 检查对象 | 核对操作与通过条件 |
| --- | --- |
| 服务及 MCP | 从同版 [xjb_code](https://github.com/0xdevelop/xjb_code#开发与发版) 的方法注册表生成接口索引。对照连接的 `tools/list`、[场景示例](../skills/xjb-coding/references/mcp.md)和真实响应，核对方法可见性、参数、权限及返回值。核对项目方法可用，管理方法不在对外索引中。线上只读。隔离验收中确认管理员 API key 不能授权或同步技能，登录 Dashboard 的管理员操作后可从项目回读 |
| 新项目和存量项目 | 分别按首次启用和[已有项目升级](installation.md#已有项目升级)核对需求、任务和断点。原绑定与项目定制应保留，缺失的历史字段应有提示，恢复时不重复建单 |
| 流程与产物 | 用插件同版 [技能原文](../skills/sketch-to-prototype/SKILL.md) 和 [工作流清单](../skills/sketch-to-prototype/references/workflow.yaml) 在隔离环境验证依赖顺序、缺少必需产物时拒绝收尾、全部就绪后可完成。更新清单后复查旧运行仍使用原版本 |
| 工作台与执行端 | 真实浏览器核对大屏与工作台的可见项目、详情返回和刷新。核对[调度配置和轮次](../skills/xjb-coding/references/runloop.md)、首轮未生成的目标、失败与恢复。分开记录页面、接口和实际执行端的结果 |

两仓各自在代码所在机器上通过 `./build.sh` 后再提交。首次开发插件时运行 `git submodule update --init --checkout --depth 1` 检出固定上游。插件可以单仓构建，涉及 MCP 入参或示例变更时在插件仓传入目标服务版本的方法清单。

```sh
./build.sh ../xjb_code/xjb_docs/api_methods.md
```

插件的 `pre_build.sh` 在当前平台校验固定上游、随包引用、插件和协作模板。省略清单路径时只跳过跨仓示例比对。`build.sh` 还会用本机可用的 Orca CLI 校验目录。服务仓的 `build.sh` 通过本仓 `pre_build.sh` 后打包。

发版另按用户授权执行。两仓分别核对在途改动，插件的 `git_tag.sh` 会整树暂存。涉及接口升级时，先保存断点并交接在途锁，更新兼容的服务和使用中的执行端，再更新插件、重新加载工具，复查原会话及新任务。线上技能目录的同步另行核对作用域和写入权限。

## 同步与发版

已有和新增工具都用上游固定提交的 Git 树查完整资料。上游负责增删改，`vendor/` 内的原件和忽略规则保持不动。根 `.gitignore` 忽略 `vendor/` 下的未登记文件，已登记的指针仍受 Git 管理。上游同步和 CI 显式检出原件，插件安装只需主仓。

API、CLI、MCP 和界面用法按需查阅完整原文。官网独有的资料按工具实际版本查阅。第三方 Skill 只补充方法和验证工具，遇到差异以实际版本的官方规范、接口和运行结果为准。

- `threejs` 的 `SOURCE.json` 中，`pages` 按固定 Git 树的 `docs/pages/` 收录所有官方 Markdown 路径及 Git blob ID，`files` 只列随包原文与许可。同步时从 Git 树重建索引，检查 HTML 与 Markdown 配对，随版本增删。查到未随包的页面时从该提交读取全文。用 `git -C vendor/three.js ls-tree -r HEAD -- docs/pages/` 复核。具体项目仍以自身锁定的版本为准。
- `blender` 的参考仓只登记 gitlink。技术校验用 `blender-el4cteo`，视觉参考用 `blender-arjun988`，[图纸重绘](../skills/blender/references/cad.md)用 `autocad-dwg-redraw-skill`。更新后核对[引用路径和命令](../skills/blender/references/blender.md)、许可与实际版本。重绘脚本还要复查目标文档选择、进程操作、覆盖行为和单位换算。不要把外部 Skill 目录递归注册给宿主。

`scripts/update_upstreams.sh` 读取现有登记。公开的 GitHub 来源（含缓存来源）用 `curl` 读取 `releases/latest` 返回的完整 `tag_name`，本机无需 `gh` 或额外凭证。遇到匿名请求限流时保留原指针，等配额恢复后再试。显式分支或当次 `--ref` 优先。只有确认发布列表为空才使用远端 HEAD。请求错误或有 release 却没有 Latest 时，停止并保留原指针。

```bash
bash scripts/update_upstreams.sh --dry-run --only archify
bash scripts/update_upstreams.sh --dry-run --ref drawio 43cbb800b53778f4b60de21ae4d9d94e8c57be2c
bash scripts/update_upstreams.sh --check
```

预演在项目 `tmp/upstreams/` 生成候选和 `report.tsv`、`report.json`。核对各来源的前后提交、增删改、引用及许可。需要复现已验收版本时可传 `--ref <来源> <完整提交>`。需调整随包引用深度时用 `--reference-depth`（0–3，默认 1）。随包上限为每来源 512 个文件、每文件 4 MiB，其他文件仍可按上游提交读取。

draw.io 上游已更换许可证，本版保留[许可清单](licenses.md)中的固定提交。应用和发布时沿用预演的 `--ref`，本版发布命令为 `./git_tag.sh --ref drawio 43cbb800b53778f4b60de21ae4d9d94e8c57be2c`。更新该来源前重新核对许可和收录范围。

单独应用时运行 `bash scripts/update_upstreams.sh` 并附上预演的来源参数。脚本先准备候选并校验旧快照，再替换清单中哈希匹配的生成文件。人工修改、额外源码或子模块内改动会中止覆盖。根 `.gitignore` 中的未跟踪缓存按仓库约定处理。本地适配放在 Skill 的 `extend/`。原文及生成清单通过同步更新。在线链接报告区分 HTTP 错误和网络超时，工具能力另用同版命令验收。

发布前核对随包文件及许可声明，更新 [README 的 Skill 列表](../README.md#支持的-skills-与领域)和[许可明细](licenses.md)。应用后重跑 `--check`，从相关 Skill 入口找一个常用条目和一个包外条目，核对同版原文或真实运行结果。仓库公共名称、版本和宿主清单由 `agents.public.json` 与 `scripts/sync_public_infos.sh` 统一维护。

按当次授权先提交和推送功能改动，再在干净的 `main` 运行一次 `./git_tag.sh`。脚本更新来源，只在 `agents.public.json` 递增版本，随后同步各宿主清单。从远端 `latest` 对应的成功发布提交起算 changelog，保留失败版本间的实际改动，只过滤新旧格式的升版标题。先暂存生成物，让 `./build.sh` 核验本次将提交的子模块指针。本机通过后提交并只推送 `main`，此时没有新版本标签。

[Check official sources](../.github/workflows/check-upstreams.yml) 在普通 `main` 推送和 PR 时用 Ubuntu 跑 `pre_build.sh`，另跑上游更新器和定时巡检自测。改动这两个脚本时，本机可分别用 `bash scripts/tests/test_upstreams.sh` 和 `bash scripts/tests/test_auto_check.sh` 复现。

新增 `changelog/v*.md` 的升版推送触发 [Release_Build](../.github/workflows/release.yml)。`PreBuild` 在 Linux、macOS 和 Windows 复用来源检查，不再单跑一轮 Ubuntu。`Prepare release v…` 表示发版申请，版本和变更记录须来自同一提交。仍可识别旧 `Release:--: v…` 标记。若推送末尾追加了 Orca 目录提交，核对它只改了目录，仍用前一个升版提交。按该提交下载并比对源码包，通过才发布正式版本标签和 Release。服务仓在 Linux x64 检查和打包，另核验两个安装包。

配置版本只增不退。检查失败保留版本号和已有记录，修复后发下一版。验收时分别核对 GitHub Latest、按版本号排序的最高正式标签、`refs/tags/latest` 和实际安装提交。已发布但 `latest` 更新失败时重跑原 `release` 作业。作业重新校验源码包及远端版本，只在当前版本、正式标签、GitHub Latest 和提交一致时补齐 `latest`。Actions 使用仓库自动签发的 `GITHUB_TOKEN`。

`RemoveOldRelease` 只清理最近两版以外的正式 Release 和对应标签。保留无正式 Release 的标签、草稿、预发布及全部 `changelog/`。清理失败单独报告，不改变发布结果。复现更早版本可用 `git log --diff-filter=A -- changelog/v<版本号>.md` 查找对应申请提交。

Orca 的 `skills/orca-plugin.json` 每版都同步。发布机没有 Orca CLI 时，脚本保留目录历史记录，正常发布全部 Skills。已有 CLI 的发布机可运行 `bash scripts/update_orca_catalog.sh --check` 做原生校验。发版时由同一脚本使用 `jq` 和原生 `release-entry` 校验版本、发布提交和内容哈希，只有目录变更才追加目录提交。显式指定的 `ORCA_CLI_COMMAND` 不可用或原生校验失败时停止并报告。禁止手填哈希或改写旧记录。

旧版 `orca-marketplace.json` 用完整提交 SHA 固定到最后使用仓库根清单的 `v0.0.39`，不依赖旧标签。从 `v0.0.40` 起插件移入 `skills/`，旧入口仅供兼容，不能用它判断当前版本。

## 上游巡检

在对 `origin` 有推送权限且工作区干净的机器上，先预演，再运行自动巡检。

```bash
bash scripts/auto_check.sh --dry-run
bash scripts/auto_check.sh
```

脚本先快进 `origin/main`，再调用现有 `scripts/update_upstreams.sh --dry-run`。无更新时 exit 0。有更新时，把发生变更的来源固定到预演得到的提交，传给 `git_tag.sh auto --ref ...`。预演失败不调用 `git_tag.sh`。

可在当次巡检固定某个上游的已验收提交。

```bash
bash scripts/auto_check.sh --ref archify <已验收的完整提交>
```

## systemd 定时巡检

需要 systemd 240 及以上。不要用 root 作为维护用户。

```bash
bash scripts/install_auto_check.sh
bash scripts/install_auto_check.sh --system
bash scripts/install_auto_check.sh --uninstall
bash scripts/install_auto_check.sh --dry-run
```

默认定时为每天北京时间 12:17。每次覆盖 `tmp/auto_check.last.log`。仓库只跟踪 `tmp/.gitkeep`，保证全新克隆首次启动时日志文件能被打开。
