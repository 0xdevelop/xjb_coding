#!/usr/bin/env bash
# 用当前升版提交的 Git 内容更新 Orca 目录，保留已有版本的固定提交。
set -euo pipefail
cd "$(dirname "$0")/.."

orca_cli=${ORCA_CLI_COMMAND:-orca}
if [[ -z ${ORCA_CLI_COMMAND:-} && $(uname -s) == Linux ]]; then orca_cli=orca-ide; fi
[[ $# == 0 || ( $# == 1 && $1 == --check ) ]] || { echo '用法: scripts/update_orca_catalog.sh [--check]' >&2; exit 2; }
if ! command -v "$orca_cli" >/dev/null; then
    if [[ -n ${ORCA_CLI_COMMAND:-} ]]; then
        echo "找不到指定的 Orca CLI：$orca_cli" >&2
        exit 1
    fi
    echo "未找到 ${orca_cli}，跳过 Orca 原生目录操作，保留已有记录。"
    exit 0
fi
command -v jq >/dev/null || { echo '生成 Orca 目录需要 jq。' >&2; exit 1; }
if [[ ${1:-} == --check ]]; then
    "$orca_cli" plugin validate ./skills --json
    if [[ -f orca-catalog.json ]]; then "$orca_cli" plugin validate orca-catalog.json --json; fi
    exit 0
fi

version=$(jq -er '.version' agents.public.json)
jq -e --arg version "$version" '.version == $version' skills/orca-plugin.json >/dev/null ||
    { echo 'Orca 清单与统一发布版本不一致。' >&2; exit 1; }
git_url=$(jq -er '.repository | select(startswith("https://")) | sub("^https://"; "ssh://git@") | rtrimstr(".git") + ".git"' agents.public.json)
commit=$(git rev-parse HEAD)
if [[ ! $(git log -1 --format=%s) =~ ^(Prepare\ release|Release:--:)" v${version}_"[0-9]{4}(-[0-9]{2}){2}_[0-9]{2}(:[0-9]{2}){2}_UTC$ ||
      -n $(git status --porcelain --untracked-files=all -- skills/) ]]; then
    echo "请在 v${version} 的升版提交上生成目录，并保持 skills/ 干净。" >&2
    exit 1
fi

mkdir -p tmp
scratch=$(mktemp -d "$PWD/tmp/orca-catalog.XXXXXXXX")
trap 'rm -rf -- "$scratch"' EXIT
if [[ -f orca-catalog.json ]]; then
    cp orca-catalog.json "$scratch/original.json"
else
    jq '{catalogVersion: 2, name, owner, plugins: []}' orca-marketplace.json > "$scratch/original.json"
fi
TMPDIR="$scratch" "$orca_cli" plugin release-entry ./skills --json > "$scratch/release.json" || { cat "$scratch/release.json" >&2; exit 1; }
jq -e --arg commit "$commit" --arg version "$version" '
    .ok and .result.sourcePath == "skills" and .result.entry.commit == $commit and .result.entry.version == $version
' "$scratch/release.json" >/dev/null

jq --arg git_url "$git_url" --slurpfile release "$scratch/release.json" --slurpfile manifest skills/orca-plugin.json '
    $release[0].result as $native | $native.entry as $pin | $manifest[0] as $plugin |
    (.owner + "." + $plugin.id) as $id |
    ([.plugins[] | select(.id == $id) | .releases[]]) as $previous |
    if any($previous[]; .version == $pin.version and (.commit != $pin.commit or .contentHash != $pin.contentHash))
    then error("已有版本绑定了不同的提交或内容，不能覆盖") else . end |
    .plugins = ([.plugins[] | select(.id != $id)] + [{
        id: $id,
        source: {kind:"git", url:$git_url, ref:"main", path:$native.sourcePath},
        description: $plugin.description, categories: ["commands", "development"],
        releases: ([$pin, ($previous[] | select(.version != $pin.version))] | sort_by(.version | split(".") | map(tonumber)) | reverse)
    }])
' "$scratch/original.json" > "$scratch/orca-catalog.json"
"$orca_cli" plugin validate "$scratch/orca-catalog.json" --json > "$scratch/check.json" || { cat "$scratch/check.json" >&2; exit 1; }
if ! cmp -s "$scratch/orca-catalog.json" orca-catalog.json; then
    if [[ -e orca-catalog.json ]]; then
        cmp -s "$scratch/original.json" orca-catalog.json || { echo "目录已被其他操作修改，请重新生成。" >&2; exit 1; }
        mv "$scratch/orca-catalog.json" orca-catalog.json
    else
        ln "$scratch/orca-catalog.json" orca-catalog.json
    fi
fi
printf '已校验 orca-catalog.json，版本 %s，提交 %s。\n' "$version" "$commit"
