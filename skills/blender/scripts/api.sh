#!/bin/sh
# 按版本打印官网 Python API 的原文。用法：api.sh 名字... [版本]，没写版本时用本机安装的版本。
# 名字写到操作或成员，例如 bpy.ops.export_scene.gltf、bpy.types.Mesh.from_pydata。写模块或类就打印整页。
set -eu
[ $# -ge 1 ] || { echo '用法：api.sh 名字... [版本]' >&2; exit 2; }
for last in "$@"; do :; done
case "$last" in
    [0-9]*) version=$last count=$(($# - 1)) ;;
    *) version=$(blender --version 2>/dev/null | sed -n 's/^Blender \([0-9.]*\).*/\1/p') count=$# ;;
esac
[ "$count" -gt 0 ] || { echo '没有写名字' >&2; exit 2; }
version=$(echo "$version" | sed -nE 's/^([0-9]+\.[0-9]+).*/\1/p')
[ -n "$version" ] || { echo '没有找到安装的 Blender，请在命令最后写上版本，例如 4.2' >&2; exit 2; }

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
base="https://docs.blender.org/api/$version"
# 取一页，返回 1 表示没有这一页。连不上就直接停
get() {
    code=$(curl -sS -m 60 -o "$work/page" -w '%{http_code}' "$base/$1.html") || { echo "连不上 ${base}。可能是宿主的沙箱不允许联网，向用户申请联网权限后重试，不要凭记忆继续" >&2; exit 1; }
    case "$code" in 200) ;; 404) return 1 ;; *) echo "$base/$1.html 返回 HTTP $code" >&2; exit 1 ;; esac
}
get index || { echo "官网没有 Blender $version 的 Python API" >&2; exit 1; }

missing=''
for name in "$@"; do
    [ "$count" -gt 0 ] || break
    count=$((count - 1))
    if get "$name"; then
        url="$base/$name.html"
        awk '/role="main"/ {on=1} /<\/article>|class="sphinxsidebar"/ {on=0} on' "$work/page" > "$work/part"
    elif get "${name%.*}"; then
        # 只取这一项，到同一页的下一项为止
        url="$base/${name%.*}.html#$name"
        awk -v name="$name" '/<dt[^>]* id="/ {on = index($0, "id=\"" name "\"") || on && index($0, "id=\"" name ".")} /<\/article>|class="sphinxsidebar"/ {on=0} on' "$work/page" > "$work/part"
    else : > "$work/part"; fi
    if [ ! -s "$work/part" ]; then missing="$missing $name"; continue; fi
    echo "$url"
    # 去掉标签，还原转义字符
    awk 'BEGIN {RS="<"} NR>1 {sub(/^[^>]*>/, "")} {printf "%s", $0}' "$work/part" |
        sed -e 's/&lt;/</g' -e 's/&gt;/>/g' -e 's/&quot;/"/g' -e "s/&#39;/'/g" -e 's/&nbsp;/ /g' -e 's/¶//g' -e 's/&amp;/\&/g' | cat -s
    echo
done
[ -z "$missing" ] || { echo "Blender $version 的 Python API 里没有：${missing# }" >&2; exit 1; }
