#!/usr/bin/env bash
# 插件从 Git 安装。本地提交前跑同一套校验，并检查本机可用的原生目录工具。
set -euo pipefail
cd "$(dirname "$0")"
bash ./pre_build.sh "$@"
bash scripts/update_orca_catalog.sh --check
