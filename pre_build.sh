#!/usr/bin/env bash
# 在当前平台校验固定上游和随包插件，不更新来源。
set -euo pipefail
cd "$(dirname "$0")"

cmp AGENTS.md CLAUDE.md
git ls-files --stage -- vendor/ | awk '$1 != "160000" { print "Expected submodule:", $0; bad=1 } END { exit bad || !NR }'
git submodule status | awk '
    substr($0,1,1) != " " { print "请先核对上游检出与固定提交", $0; bad=1 }
    END { exit bad }'
bash scripts/update_upstreams.sh --check

node --test scripts/tests/test_orca_plugin.mjs scripts/tests/test_plugin_links.mjs \
    scripts/tests/test_hermes_plugin.mjs scripts/tests/test_grok_delegation.mjs \
    scripts/tests/test_archify.mjs scripts/tests/test_release.mjs
node scripts/tests/test_xjb_code.mjs "$@"
