# GitHub Actions 打包与发布

修改发布配置或运行会写入仓库的升版脚本前，按[改动前同步可写 fork](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/projects.md#改动前同步可写-fork)核对基线。同批已同步的复核结果即可。

用户提到打包、发版、`git_tag.sh`、SDK 联编、产物缺失或 Actions 续跑时，先读项目现有入口和实际分发方式。沿用已有版本源、签名、依赖、安装和回归要求。只发布已有版本时沿用本仓流程。接入、修正发布体系时按下表取用同版 Skill 的 `scripts/release/`。先核对授权，模板不会自动写入项目、推送或发版。

| 场景 | 起点 | 保留的项目逻辑 |
|---|---|---|
| CLI、服务、已有预编译库的桌面应用 | `cli.json` | 每个目标只占一次打包 runner，依次检查、分别打包、验包。可仅发正式包 |
| 原生库必须先编译并写回源码的 SDK | `gui.json` | 先用各平台原生工具编译并写回，确认全平台与共享文件一致，全部打包使用同一个提交。示例与 fltk2go 的四平台八包对应 |
| 只分发源码或插件 | 沿用项目源码校验 | 参照 xjb_coding 的 [工作流](https://github.com/0xdevelop/xjb_coding/blob/latest/.github/workflows/release.yml) 和 [脚本](https://github.com/0xdevelop/xjb_coding/blob/latest/.github/release.sh) 比对下载的源码包、清单和提交。不要为凑矩阵造二进制 |

## 接入

1. 在仓根将 `KIT` 指向当前加载的 `skills/xjb-coding/scripts/release`，运行 `node "$KIT/render.mjs" --detect`。按返回的 `evidence` 查看项目脚本、工作流和已有配置。`profile` 对应上表，`source` 保留源码校验，`unknown` 先查清分发物和 SDK 是否写回。确认使用者下载的文件名、版本标签、`latest`、GitHub Latest 和最近成功的 Release。保留项目的签名、保护规则、安装升级回归和跨仓依赖。
2. 二进制项目沿用 `.github/release.json`，缺少时从适用示例起步。逐项替换成项目自己的值，按下表核实分支写入权限、脚本、平台和产物。运行生成器预览。

```bash
mkdir -p tmp
node "$KIT/render.mjs" .github/release.json tmp/release-preview
```

3. 生成器先核对唯一版本值、构建与验包脚本、工具链的 `*-version-file`。文件缺失、为空、指向仓外或与生成路径冲突时停止，校验期间不运行项目脚本。输出目录须尚未创建。对照 `git_tag.sh`、`.github/release.sh`、`.github/workflows/release.yml` 和可选的 SDK、重排文件合并差异。保留项目专用脚本，检查重复触发、标签和恢复入口。项目运行时不依赖生成器。
4. 在忽略的 `tmp/` 下用本地裸仓和模拟 API 测试成功、断网、缺包、摘要错误、并行写回冲突、重复执行和过期提交。校验工作流和真实产物。按项目要求本机先执行构建再提交。获准推送和发版后，先同步业务提交，再单独运行一次 `./git_tag.sh`。记录运行、版本、提交及下载验收，区分模拟与线上结果。

## 项目变量清单

配置完整列在两个 JSON 示例中。必填项缺失、多项、绝对路径、重名产物或未知占位符会停止生成。命令项填写仓根相对的 Bash 脚本及可选固定参数，用空格分隔。需要管道、变更目录、签名或条件判断时放在项目脚本里。凭证不进配置。

| 字段 | 取值与约定 |
|---|---|
| `branch`、`remote` | 发布分支、本机推送远端。Actions 的 checkout 固定使用本次仓库的 origin |
| `versionFile`、`versionKey` | 单一版本文件和唯一键。支持独占一行的 Go 字符串常量或 JSON 字符串键。纯版本文件键填空串。保留原有 v 前缀习惯，标签统一为 vX.Y.Z。其他格式沿用本仓版本读写逻辑 |
| `check` | 升版后、提交前的本机构建脚本路径，无参数。不得自行推送或打标签 |
| `setup[]` | 工具链安装步骤，可空。每项 `uses` 为上游真实存在的 action 引用，`with` 为公开字符串参数对象。查最新稳定版，仅在发布者维护同名 ref 时用 `@latest` |
| `targets[]` | 每个目标填 `os`、`arch`、`runner`、`selfHosted`、`ext`。系统和架构组合唯一，扩展名不带前导点。默认用托管标签，备用标签填数组，无备用填 `[]` |
| `asset` | 仓根相对路径。文件名含 `{version}`，可用 `{mode}`、`{os}`、`{arch}`、`{ext}`。每个目标每种模式一个唯一附件，产品前缀、路径和顺序由项目填写 |
| `modes` | `["release"]` 或 `["release","test"]`。两种包分别执行和验证 |
| `steps.prebuild` | 安装系统依赖、检查和测试。SDK 项目在固定提交上复核库。可调用已有 `build.sh --check` |
| `steps.build` | 打包命令，末尾追加模式参数。可用 `build.sh --package-only`，避免重复跑测试 |
| `steps.verify` | 末尾追加模式、产物相对路径。空串仅适合用 `unzip -tq` 检查的 ZIP。其他格式及安装、升级、架构、调试能力验收调用项目脚本 |
| `sdkWorkflow` | 空串关闭 SDK 前置任务。启用时填写独立的 `.yml` 文件名，并配置下列三项 |
| `steps.sdk` | 原生编译并校验本平台 SDK。手动 prebuild 只执行这一步，不写回 |
| `steps.commit` | 限定本平台文件范围，沿用升版提交身份，基于远端新头重试普通推送。拒绝其他源码变动和不一致的共享头文件。无变化时成功退出 |
| `steps.pin` | 末尾追加升版提交和全部回写后的提交。核对提交范围、平台清单、依赖版本、共享文件和所有静态库，失败即停 |
| `keep` | `0` 保留所有正式版本。明确采用轮换策略时填写至少 2，按实际成功版本保留，跳过预发布及文件清单不匹配的历史版本。失效自动草稿单独核验 |
| `requeueAttempts` | 省略或 `0` 不生成重排文件。填写 2 到 40 的整数限制总尝试次数，含首次。例如 `3` 最多自动重排两次。旧配置可直接使用新版生成器，使用 0.0.64 生成器时须省略此字段 |

平台脚本读取 `TARGET_OS`、`TARGET_ARCH`、`TARGET_EXT`。SDK 写回使用 `SOURCE_SHA`。仓库变量 `USE_SELF_HOSTED_MAC=true` 仅切换配置了备用标签的 Darwin 行，`USE_SELF_HOSTED=true` 切换全部有备用标签的行。自托管机需预装项目依赖、Git、Bash、gh、jq 和校验工具，只接可信发布任务。无自动跨池切换。Actions 使用当前仓库的 `github.token`，不要求发版人安装 gh 或保管专用发布凭证。

## 发布和恢复

- 干净的发布分支与远端对齐后，`./git_tag.sh` 自动将补丁位加一，满 1000 进位。`./git_tag.sh custom v1.2.3` 只接受更高版本。`Prepare release v…` 表示申请。变更从远端 `latest` 起算，只过滤完整匹配的新旧升版标题，保留失败版本之间的修复。旧 `Release:--: v…` 仍可恢复。脚本只提交版本文件及本版 changelog，单独推送该提交，以减少路径过滤漏触发。
- Actions 核对分支、升版标记、新增 changelog 和版本变化。每个平台直接上传到同一运行、同一提交的非公开草稿，逐个下载比对。完整清单和摘要通过才公开正式 Release 和版本标签。随后回读 GitHub Latest 和最高正式标签，带租约推进 latest。三个入口依次更新，更新中断时须修复并复核。
- 二进制工作流在成功发布且三个入口一致后，核对自动草稿的仓库、工作流、分支、运行状态、提交、版本和正文。只按 ID 删除已经被成功版取代且回读未变的草稿。人工、正在运行、已编辑或证据不足的草稿保留。`keep=0` 在发布作业末尾执行，重跑该作业可补做。启用正式版轮换时复用 `RemoveOldRelease` 作业。源码插件直接发布，不执行草稿清理。
- 网络请求局部重试。队列或临时故障用 Actions 原运行的 **Re-run failed jobs**，保留成功平台和原版本。发布前有非 SDK 源码混入则停止。代码需修复时保留已提交的版本号，修复后发下一版。推送结果不明先核实远端，重推原提交。
- 启用重排时将 `.github/workflows/requeue.yml` 和 `.github/scripts/requeue.sh` 一起合入默认分支。已有重排入口时避免重复监听。停用时同步移除相应工作流，单改配置不会更新仓内文件。
- Requeue 只监听本仓发布分支的 `Release_Build`。标题显示上游运行编号、尝试次数和结果。成功、跳过、取消和达到上限时会留下跳过记录，不占重排 runner。显示“检查是否重排”时，按作业日志核实是否真的重新排队。失败或超时后，逐页核对本次尝试，全部异常任务都未分到 runner 且有明确排队失败注解，才对仍处于该轮的原运行执行 `gh run rerun --failed`。证据不足、接口异常或混有构建失败时留给人工核实。
- 有权限者可在发布分支手动选择 `full` 补漏触发。只有它可新增正式版本。`prebuild`、`release`、`test`、`verify` 分别做前置检查、单模式打包和整套验包。单步诊断不抵扣正式发布的前置条件。`latest` 对已发布版本复核后补齐别名，`cleanup` 仅在启用保留策略时提供。检查不通过时保留现场，不回退版本或删除已交付版本。
