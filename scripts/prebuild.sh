#!/usr/bin/env bash
# 发版前置：更新上游。有变化时先在暂存区检查一遍，通过后由 release.sh 提交
set -euo pipefail
cd "$(dirname "$0")/.."
bash scripts/update_upstreams.sh
git add -- vendor skills
git diff --cached --quiet || bash ./pre_build.sh
