
release_cleanup() {
    release_retry release_latest
    [[ $alias_sha == "$sha" && $keep -ge 2 ]]
    release_retry release_read gh api --paginate "$repo/releases?per_page=100" |
        jq -rs --arg v "$version" --argjson names "$names" --argjson keep "$keep" '
          [ .[][] | select((.draft or .prerelease)|not) |
            select(.tag_name|test("^v[0-9]+[.][0-9]+[.][0-9]+$")) |
            .tag_name as $tag | select(([.assets[] | select(.size>0 and .state=="uploaded") | .name]|sort)
              == ($names|map(split($v)|join($tag))|sort)) ]
          | sort_by(.tag_name[1:]|split(".")|map(tonumber)) | reverse
          | if .[0].tag_name!=$v then error("unexpected latest") else .[] | [.tag_name,.id] | @tsv end' > "$RUNNER_TEMP/old.tsv"
    remaining=$keep
    while read -r old id; do
        old_sha=$(awk -v ref="refs/tags/$old" '$2==ref {print $1}' <<< "$refs")
        [[ -n $old_sha ]] || { echo "缺少正式标签 $old" >&2; exit 1; }
        git merge-base --is-ancestor "$old_sha" "$sha"
        if ((remaining > 0)); then remaining=$((remaining - 1)); continue; fi
        [[ $(git ls-remote --refs origin "refs/tags/$old" | cut -f1) == "$old_sha" ]]
        gh api -X DELETE "$repo/releases/$id" --silent
        git push --force-with-lease="refs/tags/$old:$old_sha" origin ":refs/tags/$old"
    done < "$RUNNER_TEMP/old.tsv"
}
