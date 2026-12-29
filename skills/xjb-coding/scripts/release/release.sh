#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source ./git_tag.sh
sdk=__SDK__
keep=__KEEP__
repo="repos/$GITHUB_REPOSITORY"
sha=$(git rev-parse HEAD)
version=$(release_version < "$config")
files=(
    __FILES__
)
[[ $GITHUB_REF == "refs/heads/$branch" && ${TARGET_SHA:-$GITHUB_SHA} == "$sha" ]] || exit 1

release_source() {
    base=$(git log --first-parent -1 --format=%H --diff-filter=A -- "changelog/$version.md")
    [[ -n $base && -s changelog/$version.md && $(git log -1 --format=%s "$base") =~ ^(Prepare\ release|Release:--:)" ${version}_"[0-9]{4}(-[0-9]{2}){2}_[0-9]{2}(:[0-9]{2}){2}_UTC$ ]] || exit 1
    prior=$(git show "$base^:$config" | release_version)
    release_newer "$prior" "$version"
    [[ $(git show "$base:$config" | release_version) == "$version" ]] || exit 1
    [[ $sdk == true || $base == "$sha" ]] || exit 1
}

release_draft() {
    local ids
    ids=$(gh api --paginate "$repo/releases?per_page=100" |
        jq -r --arg t "$draft" --arg s "$sha" '.[] | select(.draft and .tag_name==$t and .target_commitish==$s) | .id') || return 1
    if [[ -z $ids ]]; then
        ids=$(gh api -X POST "$repo/releases" -f tag_name="$draft" -f target_commitish="$sha" \
            -f name="$version" -F body=@"changelog/$version.md" -F draft=true --jq .id) || return 1
    fi
    [[ $ids =~ ^[0-9]+$ ]] && echo "$ids"
}

release_prepare() {
    if [[ $OPERATION == latest || $OPERATION == cleanup ]] ||
       { [[ $OPERATION == full ]] && git show-ref --verify --quiet "refs/tags/$version"; }; then
        sha=$(git rev-parse "refs/tags/$version")
        git merge-base --is-ancestor "$sha" HEAD
        [[ $(git show "$sha:$config" | release_version) == "$version" ]] || exit 1
    else
        if [[ $OPERATION == full ]]; then
            release_source
            release_retry git fetch --quiet --no-tags origin "$branch"
            head=$(git rev-parse FETCH_HEAD)
            git merge-base --is-ancestor "$sha" "$head"
            __PIN_STEP__
            draft="draft-$GITHUB_RUN_ID-$sha"
            id=$(release_retry release_draft)
            echo "draft=$id" >> "$GITHUB_OUTPUT"
        fi
        echo "build=true" >> "$GITHUB_OUTPUT"
    fi
    echo "sha=$sha" >> "$GITHUB_OUTPUT"
}

release_hash() {
    if command -v sha256sum >/dev/null; then sha256sum -b
    else shasum -a 256 -b; fi < "$1" | cut -d' ' -f1
}

release_upload() {
    local info id
    info=$(gh api "$repo/releases/$DRAFT_ID" | jq -b -ce --arg t "$draft" --arg s "$sha" --arg f "$file" '
        select(.draft and .tag_name==$t and .target_commitish==$s) | [.assets[] | select(.name==$f)]') || return 1
    if [[ $info != '[]' ]]; then
        id=$(jq -b -er '.[0].id' <<< "$info") || return 1
        if jq -b -e --arg h "$hash" '.[0] | .state=="uploaded" and .digest==("sha256:"+$h) and .label==(.name+" "+$h)' <<< "$info" >/dev/null; then
            echo "$id"
            return
        fi
        [[ $id =~ ^[0-9]+$ ]] || return 1
        gh api -X DELETE "$repo/releases/assets/$id" --silent || return 1
    fi
    gh api -X POST -H 'Content-Type: application/octet-stream' --input "$path" \
        "https://uploads.github.com/$repo/releases/$DRAFT_ID/assets?name=$file&label=$file%20$hash" --jq .id
}

release_download() {
    gh api -H 'Accept: application/octet-stream' "$repo/releases/assets/$1" > "$RUNNER_TEMP/$file" || return 1
    [[ $(release_hash "$RUNNER_TEMP/$file") == "$2" ]] || { echo "回读摘要不一致 $file" >&2; return 1; }
}

release_verify() {
    [[ $OPERATION == full || $OPERATION == verify ]] || exit 1
    for mode in __MODES__; do
        path="__PATTERN__"
        file=${path##*/}
        [[ -s $path ]] || exit 1
        (unset GH_TOKEN; __VERIFY__)
        if [[ $OPERATION == full ]]; then
            [[ $DRAFT_ID =~ ^[0-9]+$ ]] || exit 1
            hash=$(release_hash "$path")
            id=$(release_retry release_upload)
            [[ $id =~ ^[0-9]+$ ]] || exit 1
            release_retry release_download "$id" "$hash"
            cmp "$path" "$RUNNER_TEMP/$file"
        fi
    done
}

release_refs() {
    refs=$(git ls-remote --refs origin "refs/heads/$branch" refs/tags/latest 'refs/tags/v*') || return 1
    head=$(awk -v ref="refs/heads/$branch" '$2==ref {print $1}' <<< "$refs")
    alias_sha=$(awk '$2=="refs/tags/latest" {print $1}' <<< "$refs")
    tag=$(awk -v ref="refs/tags/$version" '$2==ref {print $1}' <<< "$refs")
    highest=$(awk '$2~/^refs\/tags\/v[0-9]+\.[0-9]+\.[0-9]+$/ {print substr($2,11)}' <<< "$refs" | sort -V | tail -1)
}

release_complete() {
    jq -e --arg v "$version" --arg s "$sha" --arg t "$1" --argjson names "$names" '
        .target_commitish==$s and (.prerelease|not) and
        (if .draft then .tag_name==$t else .tag_name==$v end) and
        ([.assets[].name]|sort)==($names|sort) and
        all(.assets[]; .state=="uploaded" and .size>0 and
            (.digest|test("^sha256:[0-9a-f]{64}$")) and .label==(.name+" "+(.digest|ltrimstr("sha256:"))))' >/dev/null
}

release_promote() {
    local info
    info=$(gh api "$repo/releases/$DRAFT_ID") || return 1
    release_complete "$draft" <<< "$info" || return 1
    if [[ $(jq -r .draft <<< "$info") == false ]]; then return 0; fi
    release_refs || return 1
    [[ $head == "$sha" && -z $tag && $alias_sha == "$previous" ]] || return 1
    [[ -z $highest ]] || release_newer "$highest" "$version" || return 1
    gh api -X PATCH "$repo/releases/$DRAFT_ID" -f tag_name="$version" -f target_commitish="$sha" \
        -F draft=false -f make_latest=true --silent
}

release_latest() {
    published=$(gh api "$repo/releases/latest") || return 1
    release_complete '' <<< "$published" || return 1
    release_refs || return 1
    [[ $tag == "$sha" && $highest == "$version" ]]
}

release_alias() {
    release_latest || return 1
    if [[ $alias_sha != "$sha" ]]; then
        [[ $alias_sha == "$previous" ]] || return 1
        git push --no-follow-tags --force-with-lease="refs/tags/latest:$previous" origin "$sha:refs/tags/latest" || return 1
    fi
    [[ $(git ls-remote --refs origin refs/tags/latest | cut -f1) == "$sha" ]]
}

release_publish() {
    release_retry release_refs
    previous=$alias_sha
    if [[ -n $previous ]]; then git merge-base --is-ancestor "$previous" "$sha"; fi
    [[ $head == "$sha" || -z ${DRAFT_ID:-} || $tag == "$sha" ]] || { echo '发布分支已更新' >&2; exit 1; }
    if [[ -n ${DRAFT_ID:-} ]]; then
        [[ $OPERATION == full && $DRAFT_ID =~ ^[0-9]+$ ]] || exit 1
        release_retry release_promote
    else
        release_retry release_latest
        manifest=$(jq -er '.assets[] | [.name,.id,(.digest|ltrimstr("sha256:"))] | @tsv' <<< "$published")
        while read -r file id hash; do
            release_retry release_download "$id" "$hash"
        done <<< "$manifest"
    fi
    release_retry release_alias
}

__CLEANUP_FUNCTION__
release_cleanup() {
    release_retry release_latest
    [[ $alias_sha == "$sha" ]] || exit 1
    jq -e '.draft == false and .prerelease == false' <<< "$published" >/dev/null
    release_retry release_read gh api --paginate "$repo/releases?per_page=100" > "$RUNNER_TEMP/releases.json"
    if (( keep > 0 )); then release_rotate; fi

    local row fields id tag target old run source info current
    jq -cS --arg v "$version" '
      def version: select(test("^v[0-9]+[.][0-9]+[.][0-9]+$")) | ltrimstr("v") | split(".") | map(tonumber);
      .[] | select(.draft == true and .prerelease == false and .published_at == null and
        .author.login == "github-actions[bot]" and all(.assets[]; .uploader.login == "github-actions[bot]") and
        ((.tag_name // "") | test("^draft-[1-9][0-9]*-[0-9a-f]{40}$")) and
        ((.target_commitish // "") | test("^[0-9a-f]{40}$")) and
        ((.name // "") | version) <= ($v | version))' "$RUNNER_TEMP/releases.json" > "$RUNNER_TEMP/drafts.jsonl"
    while IFS= read -r row; do
        fields=$(jq -r '[.id,.tag_name,.target_commitish,.name] | @tsv' <<< "$row")
        IFS=$'\t' read -r id tag target old <<< "$fields"
        [[ $id =~ ^[1-9][0-9]*$ ]] || continue
        git merge-base --is-ancestor "$target" "$sha" || continue
        [[ $(git show "$target:$config" | release_version) == "$old" ]] || continue
        git show "$target:changelog/$old.md" > "$RUNNER_TEMP/notes.md" || continue
        jq -e --rawfile notes "$RUNNER_TEMP/notes.md" '.body == $notes' <<< "$row" >/dev/null || continue
        run=${tag#draft-}
        run=${run%%-*}
        [[ $tag == "draft-$run-$target" && $run != "$GITHUB_RUN_ID" ]] || continue
        if ! info=$(release_retry release_read gh api "$repo/actions/runs/$run"); then
            echo "::warning::Cannot verify workflow for draft $id"
            continue
        fi
        jq -e --arg repo "$GITHUB_REPOSITORY" --arg run "$run" --arg branch "$branch" '
          (.id | tostring) == $run and .repository.full_name == $repo and .head_repository.full_name == $repo and
          .path == ".github/workflows/release.yml" and .head_branch == $branch and
          (.event == "push" or .event == "workflow_dispatch") and .status == "completed" and
          (.conclusion == "failure" or .conclusion == "timed_out" or .conclusion == "cancelled") and
          (.head_sha | test("^[0-9a-f]{40}$"))' <<< "$info" >/dev/null || continue
        source=$(jq -r .head_sha <<< "$info")
        if [[ $source != "$target" ]]; then
            [[ $sdk == true && $(git show "$source:$config" | release_version) == "$old" ]] || continue
            git merge-base --is-ancestor "$source" "$target" || continue
        fi
        current=$(release_retry release_read gh api "$repo/releases/$id" | jq -cS .)
        [[ $current == "$row" ]] || continue
        gh api -X DELETE "$repo/releases/$id" --silent
        echo "Removed superseded draft $old (run $run, release $id)"
    done < "$RUNNER_TEMP/drafts.jsonl"
}

draft="draft-$GITHUB_RUN_ID-$sha"
case "$1:$OPERATION" in
    source:full)
        if git show-ref --verify --quiet "refs/tags/$version"; then echo skip=true >> "$GITHUB_OUTPUT"
        else release_source; echo "base=$base" >> "$GITHUB_OUTPUT"; fi ;;
    source:prebuild) echo "base=$sha" >> "$GITHUB_OUTPUT" ;;
    prepare:*) release_prepare ;;
    verify:full|verify:verify) release_verify ;;
    publish:full|publish:latest|cleanup:full|cleanup:cleanup)
        names=$(printf '%s\n' "${files[@]}" | jq -Rsc 'split("\n")[:-1]')
        "release_$1" ;;
    *) exit 2 ;;
esac
