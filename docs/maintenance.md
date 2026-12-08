# 维护

## 上游巡检

在对 `origin` 有推送权限、工作区干净的机器上运行：

```bash
bash scripts/auto_check.sh --dry-run
bash scripts/auto_check.sh
```

脚本先快进 `origin/main`，再调用现有 `scripts/update_upstreams.sh --dry-run`。无更新时 exit 0。有更新时，把预演得到的同一组提交传给 `git_tag.sh auto --ref ...`，不在发版时重新取上游 `HEAD`。预演失败不调用 `git_tag.sh`。

某个上游需要固定到已验收提交时：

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
