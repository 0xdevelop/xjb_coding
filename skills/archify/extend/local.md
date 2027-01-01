# xjb_coding 适配

本文件由 `skills/archify/SKILL.md` 加载。图表 schema、编写方法、交付门禁与修复规则以安装版本固定的官方 Skill 为准。

- **路径与分发**　按本 Skill 顶层 `SKILL.md` 用 `scripts/docs.sh` 取得固定版本。官方相对链接以官方 `archify/SKILL.md` 所在目录解析。命令从目标项目调用对应 CLI 的绝对路径。
- **产物归属**：正式 HTML 与可继续编辑的 JSON 保存在目标项目，用户指定位置优先；默认沿用官方 `.archify/<type>-<slug>-<时间>/`。先创建目标项目 `tmp/archify/`，在单次 CLI 命令的环境中把 `TMPDIR` 和 `ARCHIFY_UPDATE_CACHE_DIRECTORY` 设为该目录的绝对路径（Windows 的临时目录使用 `TEMP` / `TMP`）；浏览器临时目录和更新缓存随之落在项目内，不更改全局环境变量。临时截图与探针也放目标项目 `tmp/`。输入、输出和回执分开命名，保留人工修改与历史版本。
- **运行与验收**：仓库图按官方 `build` 的交付回执验收，原生图表 JSON 用 `finalize`。非零退出或任一门禁未通过都不算交付成功。`finalize` 的 `browser-check` 是官方 CLI 自带的 Chrome / Chromium 自动检查，不使用宿主 Playwright MCP 或 ego-browser；缺少所需浏览器时报告该门禁缺口，不拿人工打开页面替代其回执，也不自动安装浏览器。继续生成或诊断可复用官方 `deliver`、严格 provenance `check`，报告实际通过的层次。
- **人工浏览器检查**：额外的交互检查、预览、截图按当前项目浏览器规则、官方指南与实际能力执行；本仓库执行层见 `skills/web-browser-debug/SKILL.md`。单独安装本 Skill 时直接使用宿主已有浏览器能力，缺项明确报告。官方自动检查回执与人工视觉检查分别记录；结果页保留与进程生命周期服从当前用户及目标项目约定。
- **更新**：严格离线时可仅为本次命令设 `ARCHIFY_UPDATE_CHECK_DISABLED=1`。官方内置更新提示只提供信息，不授权下载、安装或覆盖本包。上游提交由本仓库 `scripts/update_upstreams.sh` 同步；维护者先检查更新与本文件的冲突，再发布插件。不要对插件缓存执行上游安装、npm 构建或更新命令，也不改动用户已有独立 Archify 安装。
- **许可**　使用官方代码、字体和图标时，读取该提交的 `archify/LICENSE`、`archify/THIRD_PARTY_NOTICES.md` 以及相应资源附带的许可。

普通交付按官方规则简短给出 HTML 链接；验证不完整、缺失源码证据或有官方更新提醒时，明确写出相应事实。
