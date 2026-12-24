#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

config=agents.public.json
current=v$(sed -n 's/^  "version": "\([0-9.]*\)".*/\1/p' "$config")
if [[ ! $current =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    echo "无法读取 $config 中的版本号" >&2
    exit 1
fi

IFS=. read -r major minor patch <<< "${current#v}"
# 保留旧版只读查询。实际清理由 Actions 按成功发布的版本决定。
if [[ ${1:-} == -get_pre_del_tag_name ]]; then
    if (( patch == 0 )); then
        if (( minor == 0 )); then
            if (( major == 0 )); then echo '没有更早版本' >&2; exit 1; fi
            major=$((major - 1))
            minor=1000
        fi
        minor=$((minor - 1))
        patch=1000
    fi
    echo "Pre Del Tag With  $major.$minor.$((patch - 1))"
    exit 0
fi

# 只从配置向前递增，发布失败也保留已写入的版本。
patch=$((patch + 1))
if (( patch == 1000 )); then patch=0; minor=$((minor + 1)); fi
if (( minor == 1000 )); then minor=0; major=$((major + 1)); fi
next="v$major.$minor.$patch"
# 只向来源更新器传递明确指定的 --ref，保留原始参数和顺序。
git_tag_check_refs() {
    while (( $# )); do
        if [[ $1 != --ref || $# -lt 3 ]]; then
            echo 'Usage: ./git_tag.sh [auto] [--ref SOURCE REF]...' >&2
            return 2
        fi
        shift 3
    done
}
if [[ ${1:-} == auto ]]; then shift; fi
git_tag_check_refs "$@"

changes=$(git status --porcelain --untracked-files=all)
if [[ $(git symbolic-ref --quiet --short HEAD) != main || -n $changes ]]; then
    echo '请先核对并提交在途改动，在干净的 main 上发版。' >&2
    exit 1
fi
if git show-ref --verify --quiet "refs/tags/$next"; then
    echo "版本号已使用: $next" >&2
    exit 1
fi
remotes=$(git remote)
if [[ -z $remotes ]]; then echo '缺少发布远端' >&2; exit 1; fi

# 按远端成功发布的 latest 计算范围，失败的升版提交仍会计入下一次发布。
primary=$(git remote | head -n 1)
if git remote get-url origin >/dev/null 2>&1; then primary=origin; fi
refs=$(git ls-remote --refs "$primary" refs/tags/latest 'refs/tags/v*')
previous=$(awk '$2 == "refs/tags/latest" {print $1}' <<< "$refs")
if [[ -z $previous && -n $refs ]]; then
    echo '远端已有版本标签但缺少 latest，请先核对发布状态。' >&2
    exit 1
fi
if [[ -n $previous ]] && ! git merge-base --is-ancestor "$previous" HEAD; then
    echo '当前 main 不包含远端 latest，请先同步完整发布历史。' >&2
    exit 1
fi
if awk -v ref="refs/tags/$next" '$2 == ref {found=1} END {exit !found}' <<< "$refs"; then
    echo "远端版本号已使用: $next" >&2
    exit 1
fi
if [[ -z $previous ]]; then previous=$(git rev-list --max-parents=0 HEAD | tail -n 1); fi

echo "$current → $next"
bash scripts/update_upstreams.sh "$@"
edit="s/^  \"version\": \"[0-9.]+\"/  \"version\": \"${next#v}\"/"
if [[ $(uname -s) == Darwin ]]; then
    sed -E -i '' "$edit" "$config"
else
    sed -E -i "$edit" "$config"
fi
bash scripts/sync_public_infos.sh

range="$previous..HEAD"
count=$(git rev-list --count "$range")
message="Release:--: ${next}_$(date -u +%Y-%m-%d_%H:%M:%S)_UTC"
mkdir -p changelog
{
    echo "## $next ChangeLog"
    echo
    echo "- $message"
    echo "- Range: $range"
    echo "- Commits: $count"
    echo
    echo "###  commit infos"
    echo
    if (( count == 0 )); then
        echo "- (no commits between releases)"
        echo "- (no file changes)"
    else
        stat=$(git diff --shortstat "$range")
        echo "- ${stat:-(no file changes)}"
        echo
        echo '```'
        git diff --stat "$range"
        echo '```'
    fi
    echo
    echo "### commit messages"
    echo
    if (( count == 0 )); then
        echo "- (no commits between releases)"
    else
        git log --reverse --date=short --pretty=format:"- %ad %h %s" "$range"
    fi
    echo
} > "changelog/$next.md"

# 上游校验读取暂存区的 gitlink。
git add .
bash ./build.sh
git diff --exit-code --stat
git commit -m "$message"

bash scripts/update_orca_catalog.sh
if [[ -n $(git status --porcelain -- orca-catalog.json) ]]; then
    git add -- orca-catalog.json
    git commit --only -m "同步 Orca 插件目录至 ${next}" -- orca-catalog.json
fi

# 升版提交触发 Actions。验收通过前不创建版本标签。
failed=0
for remote in $remotes; do
    if ! git push --no-follow-tags "$remote" refs/heads/main; then
        echo "请核对远端后重试 git push --no-follow-tags $remote refs/heads/main" >&2
        failed=1
    fi
done
exit "$failed"
