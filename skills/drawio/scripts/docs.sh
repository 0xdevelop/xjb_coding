#!/bin/sh
# 取回 draw.io 官方资料并打印，已取过的直接用本机缓存。
# ref 由 scripts/update_upstreams.sh 跟随 vendor/drawio 更新，不手动改。
set -eu
ref=43cbb800b53778f4b60de21ae4d9d94e8c57be2c
case "${1:-}" in
    xml) files='shared/xml-essentials.md' ;;
    full) files='shared/xml-reference.md shared/style-reference.md' ;;
    mermaid) files='shared/mermaid-reference.md' ;;
    skill) files='plugins/codex/drawio/skills/drawio/SKILL.md' ;;
    schema) files='shared/mxfile.xsd' ;;
    *) echo '用法：docs.sh xml|full|mermaid|skill|schema' >&2; exit 2 ;;
esac
cache="${XDG_CACHE_HOME:-$HOME/.cache}/xjb-coding/drawio/$ref"
for f in $files; do
    [ -s "$cache/$f" ] && continue
    mkdir -p "$cache/${f%/*}" || { echo '缓存目录不可写，可用 XDG_CACHE_HOME 指定其他目录。' >&2; exit 1; }
    part="$cache/$f.$$"
    if curl -fsSL --retry 2 -m 60 -o "$part" "https://raw.githubusercontent.com/jgraph/drawio-mcp/$ref/$f" && [ -s "$part" ]; then
        mv "$part" "$cache/$f"
    else
        rm -f "$part"
        echo "取不到官方资料：$f" >&2
        exit 1
    fi
done
# schema 只给检查脚本用，打印路径；其余先列出路径，输出被截断时可以续读
for f in $files; do echo "$cache/$f"; done
[ "$1" = schema ] || for f in $files; do echo; cat "$cache/$f"; done
