#!/bin/sh
# 按版本取官方资料并查找。用法：docs.sh 来源 关键词... [版本]
# 没写版本时用项目里安装的版本，都没有才用下面固定的提交。
# ref 由 scripts/update_upstreams.sh 跟随 vendor/ 更新，不手动改。
set -eu
installed() { :; }
version_ref() { echo "$1"; }
case "${1:-}" in
    drawio)
        repo=https://github.com/jgraph/drawio-mcp.git
        ref=43cbb800b53778f4b60de21ae4d9d94e8c57be2c # vendor/drawio
        dirs='shared plugins/codex/drawio/skills/drawio' ;;
esac

# ---- 以下各技能逐字相同，改动时一起改 ----
source=${1:-}
[ -n "${repo:-}" ] && [ $# -ge 2 ] || { echo "用法：docs.sh 来源 关键词... [版本]。来源见脚本开头" >&2; exit 2; }
shift
for last in "$@"; do :; done
case "$last" in
    [0-9]*.[0-9]* | r[0-9]*) version=$last count=$(($# - 1)) ;;
    *) version=$(installed) count=$# ;;
esac
[ "$count" -gt 0 ] || { echo '没有写关键词' >&2; exit 2; }
if [ -n "$version" ]; then ref=$(version_ref "$version"); fi
[ -n "$ref" ] || { echo '没有找到安装的版本，请在命令最后写上版本' >&2; exit 2; }
echo "资料版本：${version:-随插件固定，没有指定或找到安装的版本}（${ref}）" >&2

denied='如果是连不上网或不能写文件，可能是宿主的沙箱不允许。向用户申请联网和写缓存的权限后重试，不要凭记忆继续'
dir="${XDG_CACHE_HOME:-$HOME/.cache}/xjb-coding/docs/$source/$(echo "$ref" | tr '/' '-')"
if [ ! -d "$dir" ]; then
    # 先取到临时目录，取完整了才改名，中断后下次重来
    part="$dir.$$"
    trap 'rm -rf "$part"' EXIT
    trap 'exit 1' INT TERM
    mkdir -p "$part" || { echo "不能写缓存目录 ${part}。${denied}" >&2; exit 1; }
    # 不受调用处的仓库和用户 git 配置影响：不改写地址、不弹登录、不跑 hook，60 秒没有数据就放弃
    unset $(git rev-parse --local-env-vars)
    export GIT_TERMINAL_PROMPT=0 GIT_LFS_SKIP_SMUDGE=1
    get() {
        git -C "$part" -c core.autocrlf=false -c core.hooksPath=/dev/null -c credential.helper= -c "url.$repo.insteadOf=$repo" \
            -c http.lowSpeedLimit=1 -c http.lowSpeedTime=60 "$@" >&2
    }
    get init -q
    get config remote.origin.url "$repo"
    get config remote.origin.promisor true
    get config remote.origin.partialclonefilter blob:none
    get sparse-checkout init --cone
    get sparse-checkout set $dirs
    get fetch -q --depth 1 --filter=blob:none origin "$ref" && get checkout -q FETCH_HEAD ||
        { echo "取不到 $repo 的 ${ref}，原因见上。没有改用其他版本。${denied}" >&2; exit 1; }
    [ -n "$(cd "$part" && ls -d $dirs 2>/dev/null)" ] ||
        { echo "这个版本没有已知的资料目录（${dirs}）" >&2; exit 1; }
    mv "$part" "$dir"
fi

# 文件名正好是关键词的算一页
page() {
    for end in '' .html.md .md .mdx .rst .html; do
        found=$(find "$dir" -name .git -prune -o -type f -iname "$1$end" -print)
        [ -n "$found" ] || continue
        [ "$(echo "$found" | wc -l)" -eq 1 ] || return 0
        echo "$found"
        return 0
    done
}
# 否则列出文件名或正文含有关键词的文件
matches() {
    { find "$dir" -name .git -prune -o -type f -iname "*$1*" -print; grep -rliF --exclude-dir=.git -e "$1" "$dir" || true; } | awk '!seen[$0]++'
}

pages='' missing=''
for key in "$@"; do
    [ "$count" -gt 0 ] || break
    count=$((count - 1))
    found=$(page "$key")
    if [ -n "$found" ]; then
        pages="$pages$found
"
        continue
    fi
    found=$(matches "$key")
    if [ -z "$found" ]; then missing="$missing $key"; continue; fi
    echo "“${key}”没有同名页面，下面 $(echo "$found" | wc -l | tr -d ' ') 个文件里有，最多列出 50 个，按路径读原文：" >&2
    echo "$found" | head -n 50
done
# 查了多页时先列出全部路径，输出被截断也能按路径续读
[ "$(printf '%s' "$pages" | wc -l)" -le 1 ] || printf '%s\n' "$pages"
printf '%s' "$pages" | while IFS= read -r file; do echo "$file"; cat "$file"; done
[ -z "$missing" ] || { echo "这个版本的资料里没有：${missing# }" >&2; exit 1; }
