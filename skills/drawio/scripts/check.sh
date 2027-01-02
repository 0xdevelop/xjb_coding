#!/bin/sh
# 检查 .drawio 的文件结构：符合官方 Schema，编号不重复，父级和连线两端存在。
# 不检查图的内容对不对、有没有重叠或出框。
# 退出码：0 通过，1 有错误或取不到官方 Schema，3 缺工具，没有全部检查。
set -eu
[ -s "${1:-}" ] || { echo '用法：check.sh 文件.drawio' >&2; exit 2; }
dir=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
page="$work/page.xml"
failed='' skipped=''

# 官方 Schema 只认 mxfile。官方也允许直接以 mxGraphModel 为根，套一层再检查
case $(grep -oE '<(mxfile|mxGraphModel)' "$1" | head -n 1) in
    '<mxfile') cat "$1" > "$page" ;;
    '<mxGraphModel')
        printf '<mxfile><diagram>' > "$page"
        sed -n '/<mxGraphModel/,$p' "$1" | sed '1s/.*<mxGraphModel/<mxGraphModel/' >> "$page"
        printf '</diagram></mxfile>' >> "$page" ;;
    *) echo '根元素不是 mxfile 或 mxGraphModel' >&2; exit 1 ;;
esac

py=''
for name in python3 python; do
    if "$name" -c 'import sys; sys.exit(sys.version_info[0] < 3)' >/dev/null 2>&1; then py=$name; break; fi
done
if [ -n "$py" ]; then
    PYTHONUTF8=1 "$py" - "$page" <<'PY' || failed=1
import base64, collections, sys, urllib.parse, zlib
import xml.etree.ElementTree as E
try: tree = E.parse(sys.argv[1])
except E.ParseError as e: sys.exit(f"XML 有误：{e}")
bad, packed = [], False
for n, page in enumerate(tree.iter("diagram"), 1):
    if page.find("mxGraphModel") is None and (page.text or "").strip():  # 压缩的页面，展开后再检查
        try: page.append(E.fromstring(urllib.parse.unquote(zlib.decompress(base64.b64decode(page.text), -15).decode())))
        except Exception as e: bad.append(f"第 {n} 页解不开：{e}"); continue
        page.text, packed = None, True
    cells = [(e.get("id"), e if e.tag == "mxCell" else e.find("mxCell"))
             for e in page.iter() if e.tag in ("mxCell", "object", "UserObject") and e.get("id") is not None]
    ids = collections.Counter(i for i, _ in cells)
    bad += [f"第 {n} 页编号重复：{i}" for i in ids if ids[i] > 1]
    for i, c in cells:
        if c is None: continue
        edge = c.get("edge") == "1"
        if (edge or c.get("vertex") == "1") and not c.get("parent"): bad.append(f"第 {n} 页 {i} 没有 parent")
        for k in ("parent", "source", "target"):
            if c.get(k) and c.get(k) not in ids: bad.append(f"第 {n} 页 {i} 的 {k} 不存在：{c.get(k)}")
        for k in ("source", "target"):
            if edge and not c.get(k) and c.find(f"mxGeometry/mxPoint[@as='{k}Point']") is None:
                bad.append(f"第 {n} 页连线 {i} 没有 {k}")
if packed: tree.write(sys.argv[1], encoding="utf-8")
if bad: sys.exit("\n".join(bad))
PY
else
    skipped='编号和连线（缺 python3）'
fi

if ! command -v xmllint >/dev/null 2>&1; then
    skipped="${skipped:+${skipped}、}官方 Schema（缺 xmllint）"
elif grep -qE '<diagram[^>]*>[[:space:]]*[A-Za-z0-9+/]' "$page"; then
    skipped="${skipped:+${skipped}、}官方 Schema（有页面是压缩的，没能展开）"
elif ! sh "$dir/docs.sh" drawio mxfile.xsd > "$work/schema"; then
    echo '没有取到官方 Schema，无法检查' >&2
    failed=1
elif sed 1d "$work/schema" > "$work/mxfile.xsd"; ! report=$(xmllint --nonet --noout --schema "$work/mxfile.xsd" - < "$page" 2>&1); then
    printf '%s\n' "$report" >&2
    failed=1
fi

if [ -n "$failed" ]; then echo '不通过' >&2; exit 1; fi
if [ -n "$skipped" ]; then echo "没有全部检查，缺：${skipped}"; exit 3; fi
echo '结构检查通过'
