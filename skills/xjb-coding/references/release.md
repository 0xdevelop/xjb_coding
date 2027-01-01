# GitHub Actions 打包与发布

修改发布配置或触发发版前，按[改动前同步可写 fork](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/projects.md#改动前同步可写-fork)核对基线。同批已同步的复核结果即可。

只要求发版时，沿用项目现有流程。接入或改造时才用本文的模板，先核对授权，保留项目的签名、安装升级测试和跨仓依赖。

## 什么时候改版本号

> **正式版本号只在最后写入：所有平台全部通过后，由 `git_tag.sh` 写进配置文件，和 changelog、标签一次推送。在这之前，任何人、任何步骤都不提交版本号。**

- **构建时**只改流水线里的临时副本，用来打包，不提交。
- **本机**不改版本号，包括手动改和提前改。
- **写版本号的地方**只有配置文件一处。其他文件也要带版本号时，由 `git_tag.sh` 的 `sync` 脚本从配置文件同步，和版本号进同一个提交。
- **每个仓都要有测试**：收尾推送前任一步失败，`main` 上的版本号、changelog 和标签都不变。模板里的 `test_release.py` 就是检查这条的。

## 主线

所有项目走同一条主线，只填自己有的步骤，没有就留空。

| 步骤 | 做什么 |
|---|---|
| 触发 | 运行 `./git_tag.sh` 或 `./release.sh`，可带版本号 `vX.Y.Z`，也可在 Actions 页面手动运行。本机不改文件 |
| 前置 | 各平台编译静态库等产物，有变化才提交到 `main` |
| 构建 | 固定一个提交，各平台写入新版本号，测试、打包并检查安装包 |
| 收尾 | 把安装包传到草稿，再一次推送版本提交、版本标签和 `latest`，最后公开草稿 |
| 清理 | 按 `keep` 删除旧版本和标签。失败单独报告，不影响本次发布 |
| 核对 | 本机取回新版本，确认线上线下一致，见[最后一步](#最后一步线上线下一致) |

`release.sh` 负责触发和串联，`git_tag.sh` 负责收尾。安装包里记录的提交是版本提交的前一个，两者只差版本号和 changelog。

## 接入

从本次加载的 Skill 目录复制 `scripts/release/` 下的文件，再与项目现有文件合并。脚本各项目逐字相同，只改开头的配置。项目专用的编译、测试、签名和验包写在自己的脚本里，由配置调用。凭证不进配置。

| 文件 | 放到 | 需要改的地方 |
|---|---|---|
| `release.sh` | 仓根 | 前置、核对、构建的脚本，保留几个版本 |
| `git_tag.sh` | 仓根 | 版本号所在文件和键，版本号写成 `"vX.Y.Z"`。其他文件也带版本号时填 `sync` 和 `sync_files`，同步脚本改了没列出的文件会在构建前报错 |
| `release.yml` | `.github/workflows/` | 平台表、工具链、安装包路径 |
| `requeue.yml` | `.github/workflows/` | 不用改。监听名为 `Test` 和 `Release_Build` 的工作流 |
| `requeue.sh`、`test_release.py`、`test_requeue.py` | `.github/scripts/` | 不用改 |

- 保留 `.sh` 文件的可执行权限。
- 在项目的 `Test` 工作流里用 `python3` 运行两份测试，改过发版脚本后本机也要运行。
- 平台脚本可读取 `TARGET_OS`、`TARGET_ARCH`，构建时还有 `VERSION`。
- 没有前置步骤时，留空即可，`PreBuild` 会直接通过。想省掉这一轮，按 `release.yml` 里的注释删除。
- 没有安装包时，删掉 `release.yml` 里上传和下载安装包的两步。
- 前置步骤不分平台时，例如更新第三方来源，给 `PreBuild` 单独指定一台机器，平台表移到 `Build`。
- 流水线用 `github.token` 推送。`main` 有保护规则时，先确认它能推送版本提交和标签。这样推送的提交和标签不会触发其他工作流。
- 从旧模板迁移时，删除 `.github/release.json`、`.github/release.sh` 和旧的 SDK 工作流。

接入后先勾选 `dry_run` 演练，它不提交也不发布，fork 上也能运行。演练不包含收尾，首次正式发版后还要下载安装包核对。

## 最后一步：线上线下一致

Release 公开后，在本机执行。核对一致才算发版完成。

```bash
gh repo sync <fork> --source <主仓> --branch main   # 没有 fork 就跳过
git pull --ff-only
git fetch https://github.com/<主仓>.git --tags --force   # latest 会移动，fork 同步不带标签
git rev-parse HEAD
git ls-remote https://github.com/<主仓>.git refs/heads/main refs/tags/<版本> refs/tags/latest
```

- 本地 `main`、主仓 `main`、版本标签和 `latest` 是同一个提交，有 fork 的 `main` 也一样。
- 配置文件里的版本号、GitHub Latest 和这个版本一致。
- 把版本、提交和核对结果记进任务。不一致就查清原因，不强推，也不手动改版本号。

## 失败处理

- **收尾推送前失败**：`main` 上没有版本提交和标签，版本号没有用掉。临时故障用 **Re-run failed jobs**。代码有问题就修好后重新发版，仍用同一个版本号。已提交的前置产物会保留，下次直接使用。
- **构建期间 `main` 有新提交**：收尾会整批拒绝，要重新发版，只重跑失败的任务没有用。发版期间不要往 `main` 合并。
- **标签已推送、草稿没有公开**：用 **Re-run failed jobs** 接着发布。
- **已经公开的版本有问题**：修好后发下一版，不替换已发布的安装包，也不移动它的版本标签。
- **没排到 runner**：`requeue.yml` 自动重跑没排到的任务，执行失败的不重跑。单数次用 GitHub 官方机器，双数次用平台表里 `selfHosted` 指定的自建机器，自建机器 2 分钟没接单就换回官方，最多 8 次。没有填 `selfHosted` 的平台一直用官方机器。
