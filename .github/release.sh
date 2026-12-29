#!/usr/bin/env bash
set -euo pipefail

plugin_release_target() {
    version=$(jq -er '"v" + .version' agents.public.json)
    [[ "$version" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || exit 1
    test -s "changelog/$version.md"
    sha=$GITHUB_SHA
    if [[ $(git log -1 --format=%s) == "同步 Orca 插件目录至 $version" ]]; then
      test "$(git diff --name-only HEAD^ HEAD)" = orca-catalog.json
      sha=$(git rev-parse HEAD^)
    fi
    [[ $(git log -1 --format=%s "$sha") =~ ^(Prepare\ release|Release:--:)" ${version}_"[0-9]{4}(-[0-9]{2}){2}_[0-9]{2}(:[0-9]{2}){2}_UTC$ ]] || exit 1
    git diff --diff-filter=A --name-only "$sha^" "$sha" -- "changelog/$version.md" | grep -Fx "changelog/$version.md"
    prior=$(git show "$sha^:agents.public.json" | jq -er '"v" + .version')
    [[ "$prior" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ && "$prior" != "$version" ]] || exit 1
    test "$(printf '%s\n' "$prior" "$version" | sort -V | head -n 1)" = "$prior"
    echo "version=$version" >> "$GITHUB_OUTPUT"
    echo "sha=$sha" >> "$GITHUB_OUTPUT"
    if git show-ref --verify --quiet "refs/tags/$version"; then
      test "$(git rev-parse "refs/tags/$version")" = "$sha"
      published=$(gh api "repos/$GITHUB_REPOSITORY/releases/latest")
      jq -e --arg v "$version" '.tag_name == $v and (.draft or .prerelease | not)' <<< "$published" >/dev/null
      echo 'published=true' >> "$GITHUB_OUTPUT"
    fi
}

plugin_release_verify() {
    for wait in 0 3 10 20; do
      sleep "$wait"
      archive=$(mktemp -d "$RUNNER_TEMP/plugin.XXXXXXXX")
      if gh api "repos/$GITHUB_REPOSITORY/tarball/$SHA" |
        tar -xz --strip-components=1 -C "$archive" &&
        git --work-tree="$archive" diff --quiet --ignore-submodules=all "$SHA" --; then exit 0; fi
    done
    echo "无法下载与发布提交一致的插件包" >&2
    exit 1
}

plugin_release_publish() {
    git fetch --quiet --no-tags origin main
    git merge-base --is-ancestor "$GITHUB_SHA" FETCH_HEAD
    test "$(git show FETCH_HEAD:agents.public.json | jq -er '"v" + .version')" = "$VERSION"
    refs=$(git ls-remote --refs origin 'refs/tags/v*' refs/tags/latest)
    previous=$(awk '$2=="refs/tags/latest" {print $1}' <<< "$refs")
    existing=$(awk -v ref="refs/tags/$VERSION" '$2==ref {print $1}' <<< "$refs")
    highest=$(awk '$2 ~ /^refs\/tags\/v[0-9]+\.[0-9]+\.[0-9]+$/ {print substr($2,11)}' <<< "$refs" | sort -V | tail -n 1)
    if [[ "$PUBLISHED" == true ]]; then
      [[ "$existing" == "$SHA" && "$highest" == "$VERSION" ]] || exit 1
    else
      [[ -z "$existing" && "$(printf '%s\n' "$highest" "$VERSION" | sort -V | tail -n 1)" == "$VERSION" ]] || exit 1
      gh release create "$VERSION" --target "$SHA" --latest --title "$VERSION" --notes-file "changelog/$VERSION.md"
    fi
    for wait in 0 3 10 20; do
      sleep "$wait"
      if [[ $(gh api "repos/$GITHUB_REPOSITORY/releases/latest" --jq .tag_name) == "$VERSION" &&
            $(git ls-remote --refs origin "refs/tags/$VERSION" | cut -f1) == "$SHA" ]]; then
        if [[ $(git ls-remote --refs origin refs/tags/latest | cut -f1) == "$SHA" ]]; then exit 0; fi
        if git push --no-follow-tags --force-with-lease="refs/tags/latest:$previous" origin "$SHA:refs/tags/latest" &&
          [[ $(git ls-remote --refs origin refs/tags/latest | cut -f1) == "$SHA" ]]; then exit 0; fi
      fi
    done
    echo "未确认 GitHub Latest、$VERSION 和 latest 一致，请核对远端。" >&2
    exit 1
}

plugin_release_cleanup() {
    cd "$RUNNER_TEMP"
    repo="repos/$GITHUB_REPOSITORY"
    gh api --paginate "$repo/releases?per_page=100" > releases.json
    gh api --paginate "$repo/tags?per_page=100" > tags.json
    jq -nr --slurpfile releases releases.json --slurpfile tags tags.json \
      --arg current "$VERSION" --arg sha "$SHA" '
      def version: select(test("^v[0-9]+[.][0-9]+[.][0-9]+$")) | ltrimstr("v") | split(".") | map(tonumber);
      INDEX($tags[][]; .name) as $refs |
      ([$releases[][] | select((.draft or .prerelease) | not) | select(.tag_name | version)]
        | sort_by(.tag_name | version) | reverse) as $published |
      if $refs.latest.commit.sha != $sha or $refs[$current].commit.sha != $sha or $published[0].tag_name != $current
        then error("Current release or tag not ready")
      elif $published[1] == null then empty
      elif $refs[$published[1].tag_name] == null then error("Previous release tag missing")
      else $published[2:][] | "releases/\(.id)", "git/refs/tags/\(.tag_name)"
      end' > cleanup.txt
    while IFS= read -r target; do
      echo "Removing $target"
      gh api --method DELETE "$repo/$target"
    done < cleanup.txt
}

case "$1" in
    target|verify|publish|cleanup) "plugin_release_$1" ;;
    *) exit 2 ;;
esac
