#!/usr/bin/env bash
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/update_upstreams.sh"
mkdir -p "$CACHE"
WORK=$(mktemp -d "$CACHE/text-tests.XXXXXX")
passed=0
expect_fail() {
    if ("$@") > "$WORK/expected-error.log" 2>&1; then fail "Expected failure: $*"; fi
    (( passed += 1 ))
}
# Prove the maintenance path never falls back to these runtimes.
mkdir -p "$WORK/blocked-bin"
for tool in gh jq python python3 node; do
    printf '#!/bin/sh\necho "Unexpected runtime" >&2\nexit 90\n' > "$WORK/blocked-bin/$tool"
    chmod +x "$WORK/blocked-bin/$tool"
done
export PATH="$WORK/blocked-bin:$PATH"

# GitHub chooses the release. Only a successful empty release list permits HEAD.
upstream_test_latest_tag() (
    local latest_status=$1 list=$2 release_data=$3
    curl() {
        local output
        while [[ $# -gt 1 ]]; do
            if [[ $1 == -o ]]; then output=$2; fi
            shift
        done
        case "$1" in
            https://api.github.com/repos/example/source/releases/latest)
                if [[ $latest_status == retry && ! -e "$WORK/retried" ]]; then touch "$WORK/retried"; return 52; fi
                printf '%s\n' "$release_data" > "$output"
                if [[ $latest_status == retry ]]; then echo 200; else echo "$latest_status"; fi ;;
            'https://api.github.com/repos/example/source/releases?per_page=1')
                if [[ $list == error ]]; then echo 403; return; fi
                if [[ $list == retry ]]; then
                    if [[ ! -e "$WORK/list-retried" ]]; then touch "$WORK/list-retried"; return 52; fi
                    list='[]'
                fi
                printf '%s\n' "$list" > "$output"
                echo 200 ;;
            *) exit 90 ;;
        esac
    }
    upstream_github_latest_tag example/source "$WORK/release-lookup.err"
)
[[ $(upstream_test_latest_tag 200 error '{"id":1,"tag_name":"channel/v3.3.5+build.2"}') == 'channel/v3.3.5+build.2' ]] || fail 'GitHub tag changed'
empty_release_tag=$(upstream_test_latest_tag 404 '[ ]' '{}')
[[ -z "$empty_release_tag" ]] || fail 'Expected an empty release list'
expect_fail upstream_test_latest_tag 404 '[{}]' '{}'
expect_fail upstream_test_latest_tag 404 error '{}'
expect_fail upstream_test_latest_tag 404 '' '{}'
expect_fail upstream_test_latest_tag 403 '[]' '{}'
expect_fail upstream_test_latest_tag 429 '[]' '{}'
expect_fail upstream_test_latest_tag 200 error '{"tag_name":null}'
expect_fail upstream_test_latest_tag 200 error '{"tag_name":"v1..bad"}'
[[ $(upstream_test_latest_tag retry error $'{\n  "tag_name": "r187"\n}') == r187 ]] || fail 'Failed retry of Latest'
count_result=$(upstream_test_latest_tag 404 retry '{}')
[[ -z "$count_result" && -f "$WORK/list-retried" ]] || fail 'Failed retry of release list'
(( passed += 4 ))

printf '%s\n' '[B](sub/b.md) **https://docs.comfy.org/cloud/mcp**' '[ref]: <hello%%20%%E4%%B8%%AD%%E6%%96%%87.md>' '<img src="asset.png">' > "$WORK/links.md"
text_tool links "$WORK/links.md" | sort > "$WORK/links"
printf '%s\n' asset.png 'hello%%20%%E4%%B8%%AD%%E6%%96%%87.md' https://docs.comfy.org/cloud/mcp sub/b.md | sort > "$WORK/expected-links"
cmp "$WORK/links" "$WORK/expected-links"
(( passed += 1 ))
printf '100644\ta.md\n100644\tsub/b.md\n100644\thello 中文.md\n' > "$WORK/tree"
printf '%s\n' sub/b.md 'hello%20%E4%B8%AD%E6%96%87.md' gone.md '%2e%2e/secret.md' https://example.com/a.md > "$WORK/links"
LAYOUT=tree SOURCE_PATH=a.md LEVEL=0 DEPTH=1 text_tool resolve "$WORK/tree" "$WORK/links" > "$WORK/refs"
printf '%s\n' gone.js > "$WORK/unscoped-link"
LAYOUT=tree SOURCE_PATH=a.md LEVEL=0 DEPTH=1 text_tool resolve "$WORK/tree" "$WORK/unscoped-link" > "$WORK/unscoped-ref"
grep -Fq $'gone.js\tmissing\t-' "$WORK/unscoped-ref"
awk -F '\t' '$3=="sub/b.md" && $5=="bundled" {a=1} $4=="hello 中文.md" && $5=="bundled" {b=1} $3=="gone.md" && $5=="missing" {c=1} $5=="outside_scope" {d=1} $5=="external" {e=1} END {exit !(a&&b&&c&&d&&e)}' "$WORK/refs"
printf '../a.md\n' > "$WORK/links"
LAYOUT=tree SOURCE_PATH=sub/b.md LEVEL=1 DEPTH=1 text_tool resolve "$WORK/tree" "$WORK/links" > "$WORK/refs"
grep -q $'a.md\tdepth_limit\t-' "$WORK/refs"
printf 'a.md\nsub/b.md\n' > "$WORK/seen"
LAYOUT=tree text_tool finalize "$WORK/seen" "$WORK/refs" > "$WORK/final"
grep -q $'a.md\tbundled\t-' "$WORK/final"
(( passed += 1 ))

# Preserve flat documentation link mappings without binding the resolver to a repository name.
printf '100644\tdocs/pages/a.html.md\n100644\tdocs/pages/b.html.md\n' > "$WORK/flat-tree"
printf '%s\n' b.html https://docs.example.invalid/docs/pages/b.html http://docs.example.invalid/docs/pages/b.html https://docs.example.invalid/manual/ > "$WORK/flat-links"
REFERENCE_PREFIX=docs/pages/ URL_PREFIX=https://docs.example.invalid/ HTML_SUFFIX=.md SOURCE_PATH=docs/pages/a.html.md LEVEL=0 DEPTH=1 text_tool resolve "$WORK/flat-tree" "$WORK/flat-links" > "$WORK/flat-refs"
[[ $(awk -F '\t' '$5=="bundled" {n++} END {print n}' "$WORK/flat-refs") == 3 ]]
grep -q $'manual/\t-\texternal' "$WORK/flat-refs"
(( passed += 1 ))

# The official page index includes unlinked pages, with the Markdown blob ID.
(
    export REFERENCE_PREFIX=docs/pages/ HTML_SUFFIX=.md
    blob=1234567890abcdef1234567890abcdef12345678
    printf '100644\t%s\t%s\n' docs/pages/a.html "$blob" docs/pages/a.html.md "$blob" \
        docs/pages/Unlinked.html "$blob" docs/pages/Unlinked.html.md "$blob" \
        other/skip.html "$blob" > "$WORK/pages"
    text_tool pages "$WORK/pages" > "$WORK/page-index"
    [[ $(wc -l < "$WORK/page-index") == 2 ]]
    grep -Fxq $'page\tdocs/pages/Unlinked.html.md\t'"$blob" "$WORK/page-index"
    sed '/Unlinked/d' "$WORK/pages" > "$WORK/fewer-pages"
    [[ $(text_tool pages "$WORK/fewer-pages" | wc -l) == 1 ]]
    printf '100644\tdocs/pages/Missing.html\t%s\n' "$blob" >> "$WORK/pages"
    expect_fail text_tool pages "$WORK/pages"
    expect_fail text_tool pages "$WORK/flat-tree"
    expect_fail text_tool pages /dev/null
)
(( passed += 1 ))

# A placeholder written inside backticks is not a link. A real parent link still resolves.
printf '%s\n' 'for a single-theme `![…](…)` image' '[placeholder](...)' > "$WORK/placeholder.md"
text_tool links "$WORK/placeholder.md" > "$WORK/placeholder-links"
test ! -s "$WORK/placeholder-links"
printf '%s\n' '../a.md' '.' '..' '…' > "$WORK/dot-links"
LAYOUT=tree SOURCE_PATH=sub/b.md LEVEL=0 DEPTH=1 text_tool resolve "$WORK/tree" "$WORK/dot-links" > "$WORK/dot-refs"
test "$(wc -l < "$WORK/dot-refs" | tr -d ' ')" = 1
grep -q $'../a.md\ta.md\tbundled\t-' "$WORK/dot-refs"
(( passed += 1 ))

# Discovery must handle a manifest larger than the pipe buffer without SIGPIPE.
# Only LICENSE exists; snapshot validation must report the missing data.
LARGE_ROOT="$WORK/large-discovery"
LARGE_SNAPSHOT="$LARGE_ROOT/skills/example/references/large-discovery"
mkdir -p "$LARGE_ROOT/scripts" "$LARGE_SNAPSHOT"
cp "$SCRIPT_DIR/update_upstreams.sh" "$SCRIPT_DIR/upstream_text.awk" "$LARGE_ROOT/scripts/"
printf 'MIT License\n' > "$LARGE_SNAPSHOT/LICENSE"
awk -v digest="$(sha "$LARGE_SNAPSHOT/LICENSE")" 'BEGIN {
    print "meta\trepository\thttps://example.invalid/official.git"
    print "meta\tcommit\t0000000000000000000000000000000000000000"
    print "meta\treference_depth\t1"
    print "meta\tlicense\tMIT"
    print "root\tLICENSE"
    print "file\tLICENSE\t" digest "\tLICENSE"
    for (part=0; part<32; part++) prefix=prefix "long-manifest-path/"
    for (entry=1; entry<512; entry++) {
        name=prefix "module-" entry ".mjs"
        print "file\t" name "\t" digest "\t" name
    }
}' > "$LARGE_SNAPSHOT/SOURCE.tsv"
LAYOUT=tree manifest_json fixture "$LARGE_SNAPSHOT/SOURCE.tsv" "$LARGE_SNAPSHOT/SOURCE.json"
expect_fail bash "$LARGE_ROOT/scripts/update_upstreams.sh" --check
cp "$WORK/expected-error.log" "$WORK/large-discovery-check.log"
grep -Fq 'Missing or locally modified file:' "$WORK/large-discovery-check.log"

bundle_paths() { CONTENT="$WORK/fixture/files"; MANIFEST="$WORK/fixture/SOURCE.tsv"; }
bundle_paths fixture
mkdir -p "$CONTENT"
printf 'original\n' > "$CONTENT/a.md"
make_manifest() {
    local path=$1 name=$2 data=$3
    { printf 'meta\trepository\thttps://example.com/official\nmeta\tcommit\t0000000000000000000000000000000000000000\nmeta\treference_depth\t1\n'; printf 'file\t%s\t%s\t%s\nroot\t%s\n' "$name" "$(sha "$data")" "$name" "$name"; } | sort > "$path"
    manifest_json fixture "$path" "${path%.tsv}.json"
}
make_manifest "$MANIFEST" a.md "$CONTENT/a.md"
check_snapshot "$MANIFEST" "$CONTENT" fixture
printf 'human change\n' >> "$CONTENT/a.md"
expect_fail check_snapshot "$MANIFEST" "$CONTENT" fixture
grep -q 'human change' "$CONTENT/a.md"
printf 'original\n' > "$CONTENT/a.md"
printf 'keep\n' > "$CONTENT/human.md"
expect_fail check_snapshot "$MANIFEST" "$CONTENT" fixture
rm "$CONTENT/human.md"
ln -s a.md "$CONTENT/link.md"
expect_fail check_snapshot "$MANIFEST" "$CONTENT" fixture
rm "$CONTENT/link.md"
printf ' ' >> "${MANIFEST%.tsv}.json"
expect_fail check_snapshot "$MANIFEST" "$CONTENT" fixture
manifest_json fixture "$MANIFEST" "${MANIFEST%.tsv}.json"
backup_bundle fixture
mkdir -p "$WORK/candidate/fixture/files"
printf 'new\n' > "$WORK/candidate/fixture/files/b.md"
make_manifest "$WORK/candidate/fixture/SOURCE.tsv" b.md "$WORK/candidate/fixture/files/b.md"
printf ' ' >> "$MANIFEST"
expect_fail preflight_bundle fixture
cp "$WORK/before/fixture/SOURCE.tsv" "$MANIFEST"
apply_bundle fixture
[[ ! -e "$CONTENT/a.md" && -f "$CONTENT/b.md" ]]
check_snapshot "$MANIFEST" "$CONTENT" fixture
(( passed += 1 ))
# Invalid records and traversal cannot become filesystem operations.
printf 'file\t../escape\t123\t../escape\n' > "$WORK/invalid.tsv"
expect_fail text_tool validate "$WORK/invalid.tsv"
# JSON output preserves quotes/backslashes; no parser is used by maintenance.
printf 'meta\tscope\tquote " and backslash \\\n' > "$WORK/escape.tsv"
manifest_json fixture "$WORK/escape.tsv" "$WORK/escape.json"
grep -Fq 'quote \" and backslash \\' "$WORK/escape.json"
(( passed += 1 ))


# Each fixture is an independent repository. Its clones need the same line endings.
upstream_test_init_repository() {
    git -C "$1" init --quiet
    printf '%s\n' '* text=auto eol=lf' '*.bin -text !eol' > "$1/.gitattributes"
    git -C "$1" add -- .gitattributes
}

# A new reference snapshot must work without changing updater source code.
FIXTURE_ROOT="$WORK/discovery"
UPSTREAM_REPO="$WORK/official-source.git"
mkdir -p "$FIXTURE_ROOT/scripts" "$UPSTREAM_REPO/commands"
cp "$SCRIPT_DIR/update_upstreams.sh" "$SCRIPT_DIR/upstream_text.awk" "$FIXTURE_ROOT/scripts/"
upstream_test_init_repository "$UPSTREAM_REPO"
printf 'MIT License\n' > "$UPSTREAM_REPO/LICENSE"
printf '[command](commands/old.md)\n' > "$UPSTREAM_REPO/README.md"
printf 'old command\n' > "$UPSTREAM_REPO/commands/old.md"
upstream_test_roots=(LICENSE README.md commands/old.md)
git -C "$UPSTREAM_REPO" add -- "${upstream_test_roots[@]}"
git -C "$UPSTREAM_REPO" -c user.name=Fixture -c user.email=fixture@example.invalid commit --quiet -m initial
OLD_COMMIT=$(git -C "$UPSTREAM_REPO" rev-parse HEAD)
for id in new-reference another-reference; do
    SNAPSHOT="$FIXTURE_ROOT/skills/example/references/$id"
    mkdir -p "$SNAPSHOT"
    git -C "$UPSTREAM_REPO" archive HEAD -- "${upstream_test_roots[@]}" | tar -x -C "$SNAPSHOT"
    {
        printf 'meta\trepository\t%s\nmeta\tcommit\t%s\nmeta\treference_depth\t1\n' "$UPSTREAM_REPO" "$OLD_COMMIT"
        for name in "${upstream_test_roots[@]}"; do
            printf 'root\t%s\nfile\t%s\t%s\t%s\n' "$name" "$name" "$(sha "$SNAPSHOT/$name")" "$name"
        done
    } | sort > "$SNAPSHOT/SOURCE.tsv"
    LAYOUT=tree manifest_json fixture "$SNAPSHOT/SOURCE.tsv" "$SNAPSHOT/SOURCE.json"
done
git -C "$UPSTREAM_REPO" mv commands/old.md commands/new.md
printf '[command](commands/new.md)\n' > "$UPSTREAM_REPO/README.md"
git -C "$UPSTREAM_REPO" add -- README.md commands/new.md
git -C "$UPSTREAM_REPO" -c user.name=Fixture -c user.email=fixture@example.invalid commit --quiet -m update
NEW_COMMIT=$(git -C "$UPSTREAM_REPO" rev-parse HEAD)
bash "$FIXTURE_ROOT/scripts/update_upstreams.sh" --dry-run > "$WORK/discovery-dry-run.log" 2>&1
[[ $(meta "$SNAPSHOT/SOURCE.tsv" commit) == "$OLD_COMMIT" ]]
bash "$FIXTURE_ROOT/scripts/update_upstreams.sh" --only new-reference > "$WORK/discovery-only.log" 2>&1
[[ $(meta "$FIXTURE_ROOT/skills/example/references/new-reference/SOURCE.tsv" commit) == "$NEW_COMMIT" ]]
[[ $(meta "$FIXTURE_ROOT/skills/example/references/another-reference/SOURCE.tsv" commit) == "$OLD_COMMIT" ]]
other_manifest="$FIXTURE_ROOT/skills/example/references/another-reference/SOURCE.tsv"
cp "$other_manifest" "$WORK/other-reference.tsv"
printf 'in-progress edit\n' >> "$other_manifest"
bash "$FIXTURE_ROOT/scripts/update_upstreams.sh" --check --only new-reference > "$WORK/unrelated-edit.log" 2>&1
expect_fail bash "$FIXTURE_ROOT/scripts/update_upstreams.sh" --check
mv "$WORK/other-reference.tsv" "$other_manifest"
expect_fail bash "$FIXTURE_ROOT/scripts/update_upstreams.sh" --check --only unknown-source
bash "$FIXTURE_ROOT/scripts/update_upstreams.sh" > "$WORK/discovery-update.log" 2>&1
for id in new-reference another-reference; do
    SNAPSHOT="$FIXTURE_ROOT/skills/example/references/$id"
    [[ $(meta "$SNAPSHOT/SOURCE.tsv" commit) == "$NEW_COMMIT" ]]
    [[ ! -f "$SNAPSHOT/commands/old.md" && -f "$SNAPSHOT/commands/new.md" ]]
    cmp "$SNAPSHOT/README.md" "$UPSTREAM_REPO/README.md"
done
bash "$FIXTURE_ROOT/scripts/update_upstreams.sh" --check > "$WORK/discovery-check.log" 2>&1
(( passed += 1 ))
# An edited snapshot is rejected before replacement, and the lock is released.
printf 'human edit\n' >> "$SNAPSHOT/README.md"
expect_fail bash "$FIXTURE_ROOT/scripts/update_upstreams.sh"
grep -q 'human edit' "$SNAPSHOT/README.md"
[[ ! -d "$FIXTURE_ROOT/tmp/upstreams/update.lock.d" ]]
# Unregistered submodules cannot silently fall outside the update loop.
printf '[submodule "unregistered"]\n\tpath = vendor/unregistered\n\turl = https://example.invalid/official.git\n' > "$FIXTURE_ROOT/.gitmodules"
expect_fail bash "$FIXTURE_ROOT/scripts/update_upstreams.sh" --check


# Exercise the submodule path and keep its numeric tag policy after a no-tags fetch.
SUBMODULE_ROOT="$WORK/submodule-discovery"
mkdir -p "$SUBMODULE_ROOT/scripts" "$SUBMODULE_ROOT/skills/example/references"
cp "$SCRIPT_DIR/update_upstreams.sh" "$SCRIPT_DIR/upstream_text.awk" "$SUBMODULE_ROOT/scripts/"
cp -R "$FIXTURE_ROOT/skills/example/references/new-reference" "$SUBMODULE_ROOT/skills/example/references/"
SNAPSHOT="$SUBMODULE_ROOT/skills/example/references/new-reference"
printf 'meta\trevision\t1\n' >> "$SNAPSHOT/SOURCE.tsv"
sort "$SNAPSHOT/SOURCE.tsv" -o "$SNAPSHOT/SOURCE.tsv"
LAYOUT=tree manifest_json fixture "$SNAPSHOT/SOURCE.tsv" "$SNAPSHOT/SOURCE.json"
git -C "$UPSTREAM_REPO" tag r1 "$NEW_COMMIT"
upstream_test_init_repository "$SUBMODULE_ROOT"
# Local repository aliases must match the snapshot's original repository path.
git -C "$SUBMODULE_ROOT" -c protocol.file.allow=always submodule add --quiet "$UPSTREAM_REPO/." vendor/official
git -C "$SUBMODULE_ROOT" add -- scripts skills .gitmodules vendor/official
git -C "$SUBMODULE_ROOT" -c user.name=Fixture -c user.email=fixture@example.invalid commit --quiet -m reference
printf 'newer command\n' > "$UPSTREAM_REPO/commands/new.md"
git -C "$UPSTREAM_REPO" add -- commands/new.md
git -C "$UPSTREAM_REPO" -c user.name=Fixture -c user.email=fixture@example.invalid commit --quiet -m newer
LATEST_COMMIT=$(git -C "$UPSTREAM_REPO" rev-parse HEAD)
git -C "$UPSTREAM_REPO" tag r2
GIT_ALLOW_PROTOCOL=file bash "$SUBMODULE_ROOT/scripts/update_upstreams.sh" --dry-run > "$WORK/submodule-dry-run.log" 2>&1
[[ $(git -C "$SUBMODULE_ROOT/vendor/official" rev-parse HEAD) == "$NEW_COMMIT" ]]
GIT_ALLOW_PROTOCOL=file bash "$SUBMODULE_ROOT/scripts/update_upstreams.sh" > "$WORK/submodule-update.log" 2>&1
[[ $(git -C "$SUBMODULE_ROOT/vendor/official" rev-parse HEAD) == "$LATEST_COMMIT" ]]
[[ $(meta "$SNAPSHOT/SOURCE.tsv" revision) == 2 ]]
cmp "$SNAPSHOT/commands/new.md" "$UPSTREAM_REPO/commands/new.md"
GIT_ALLOW_PROTOCOL=file bash "$SUBMODULE_ROOT/scripts/update_upstreams.sh" --dry-run > "$WORK/submodule-repeat.log" 2>&1
grep -q 'Fetch new-reference refs/tags/r2' "$WORK/submodule-repeat.log"
bash "$SUBMODULE_ROOT/scripts/update_upstreams.sh" --check > "$WORK/submodule-check.log" 2>&1
(( passed += 1 ))

# A script that fetches references on demand follows the gitlink. Missing paths stop the update before any change.
PIN_ROOT="$WORK/pinned-script"
PIN="$PIN_ROOT/skills/example/scripts/docs.sh"
mkdir -p "$PIN_ROOT/scripts" "$(dirname "$PIN")"
cp "$SCRIPT_DIR/update_upstreams.sh" "$SCRIPT_DIR/upstream_text.awk" "$PIN_ROOT/scripts/"
upstream_test_init_repository "$PIN_ROOT"
git -C "$PIN_ROOT" -c protocol.file.allow=always submodule add --quiet "$UPSTREAM_REPO" vendor/official
git -C "$PIN_ROOT/vendor/official" checkout --quiet --detach "$NEW_COMMIT"
git -C "$PIN_ROOT" config -f .gitmodules submodule.vendor/official.pinFile skills/example/scripts/docs.sh
printf "#!/bin/sh\nref=%s\ncase \$1 in\n    a) files='README.md commands/new.md' ;;\n    b) files='LICENSE' ;;\nesac\n" "$NEW_COMMIT" > "$PIN"
git -C "$PIN_ROOT" add -- scripts skills .gitmodules vendor/official
bash "$PIN_ROOT/scripts/update_upstreams.sh" --check > "$WORK/pin-check.log" 2>&1
sed "s/$NEW_COMMIT/$LATEST_COMMIT/" "$PIN" > "$WORK/pin-expected"
cp "$PIN" "$WORK/pin-original"
cp "$WORK/pin-expected" "$PIN"
expect_fail bash "$PIN_ROOT/scripts/update_upstreams.sh" --check
sed 's/LICENSE/missing.md/' "$WORK/pin-original" > "$PIN"
expect_fail env GIT_ALLOW_PROTOCOL=file bash "$PIN_ROOT/scripts/update_upstreams.sh"
grep -q 'Path missing in .*: missing.md' "$WORK/expected-error.log"
[[ $(git -C "$PIN_ROOT/vendor/official" rev-parse HEAD) == "$NEW_COMMIT" ]]
grep -Fxq "ref=$NEW_COMMIT" "$PIN"
cp "$WORK/pin-original" "$PIN"
GIT_ALLOW_PROTOCOL=file bash "$PIN_ROOT/scripts/update_upstreams.sh" > "$WORK/pin-update.log" 2>&1
[[ $(git -C "$PIN_ROOT/vendor/official" rev-parse HEAD) == "$LATEST_COMMIT" ]]
cmp "$PIN" "$WORK/pin-expected"
(( passed += 1 ))

# Finder metadata is local. Normal additions and already tracked files still need manifest entries.
printf '.DS_Store\n' > "$SUBMODULE_ROOT/.gitignore"
touch "$SNAPSHOT/.DS_Store" "$SNAPSHOT/commands/.DS_Store"
bash "$SUBMODULE_ROOT/scripts/update_upstreams.sh" --check > "$WORK/ignored-metadata.log" 2>&1
touch "$SNAPSHOT/extra.md"
expect_fail bash "$SUBMODULE_ROOT/scripts/update_upstreams.sh" --check
rm "$SNAPSHOT/extra.md"
git -C "$SUBMODULE_ROOT" add -f -- skills/example/references/new-reference/.DS_Store
expect_fail bash "$SUBMODULE_ROOT/scripts/update_upstreams.sh" --check
(( passed += 1 ))

# First import generates manifests from existing submodule metadata.
BOOTSTRAP_ROOT="$WORK/bootstrap"
mkdir -p "$BOOTSTRAP_ROOT/scripts" "$BOOTSTRAP_ROOT/skills"
cp "$SCRIPT_DIR/update_upstreams.sh" "$SCRIPT_DIR/upstream_text.awk" "$BOOTSTRAP_ROOT/scripts/"
upstream_test_init_repository "$BOOTSTRAP_ROOT"
git -C "$BOOTSTRAP_ROOT" -c protocol.file.allow=always submodule add --quiet "$UPSTREAM_REPO" vendor/official
git -C "$BOOTSTRAP_ROOT" config -f .gitmodules submodule.vendor/official.references skills/example/references/automatic
git -C "$BOOTSTRAP_ROOT" config -f .gitmodules submodule.vendor/official.update none
printf '/vendor/*\n' > "$BOOTSTRAP_ROOT/.gitignore"
git -C "$BOOTSTRAP_ROOT" add -- .gitmodules .gitignore scripts
git -C "$BOOTSTRAP_ROOT" -c user.name=Fixture -c user.email=fixture@example.invalid commit --quiet -m source
# A host may clone recursively. Only the maintainer opts into the upstream checkout.
GIT_ALLOW_PROTOCOL=file git -c core.autocrlf=true clone --quiet --recurse-submodules "$BOOTSTRAP_ROOT" "$WORK/installed" 2>"$WORK/recursive.log"
cmp "$BOOTSTRAP_ROOT/scripts/update_upstreams.sh" "$WORK/installed/scripts/update_upstreams.sh"
[[ ! -e "$WORK/installed/vendor/official/.git" ]]
git -C "$WORK/installed" check-ignore -q vendor/download.log
GIT_ALLOW_PROTOCOL=file bash "$WORK/installed/scripts/update_upstreams.sh" --dry-run --only automatic > "$WORK/maintainer.log" 2>&1
[[ -e "$WORK/installed/vendor/official/.git" ]]
(( passed += 1 ))
GIT_ALLOW_PROTOCOL=file bash "$BOOTSTRAP_ROOT/scripts/update_upstreams.sh" --dry-run > "$WORK/bootstrap-dry-run.log" 2>&1
[[ ! -e "$BOOTSTRAP_ROOT/skills/example/references/automatic" ]]
GIT_ALLOW_PROTOCOL=file bash "$BOOTSTRAP_ROOT/scripts/update_upstreams.sh" > "$WORK/bootstrap-update.log" 2>&1
SNAPSHOT="$BOOTSTRAP_ROOT/skills/example/references/automatic"
[[ -f "$SNAPSHOT/SOURCE.tsv" && -f "$SNAPSHOT/SOURCE.json" ]]
[[ $(meta "$SNAPSHOT/SOURCE.tsv" commit) == "$LATEST_COMMIT" ]]
cmp "$SNAPSHOT/commands/new.md" "$UPSTREAM_REPO/commands/new.md"
bash "$BOOTSTRAP_ROOT/scripts/update_upstreams.sh" --check > "$WORK/bootstrap-check.log" 2>&1
(( passed += 1 ))

# A new agent's one-command source registration uses only Git/Bash and the same release collector.
AGENT_ROOT="$WORK/new-agent"
AGENT_UPSTREAM="$WORK/agent-source"
AGENT_URL=https://example.invalid/official-agent.git
mkdir -p "$AGENT_ROOT/scripts" "$AGENT_ROOT/skills/agent-cli/scripts" "$AGENT_UPSTREAM/docs/guide"
cp "$SCRIPT_DIR/update_upstreams.sh" "$SCRIPT_DIR/upstream_text.awk" "$AGENT_ROOT/scripts/"
cp "$SCRIPT_DIR/../skills/agent-cli/scripts/add-source.sh" "$AGENT_ROOT/skills/agent-cli/scripts/"
upstream_test_init_repository "$AGENT_ROOT"
upstream_test_init_repository "$AGENT_UPSTREAM"
printf 'MIT License\n' > "$AGENT_UPSTREAM/LICENSE"
printf '[guide](guide) [private](../internal/private.md)\n' > "$AGENT_UPSTREAM/docs/cli.md"
printf 'Use the local agent.\n' > "$AGENT_UPSTREAM/docs/guide/index.md"
printf 'Extra API reference.\n' > "$AGENT_UPSTREAM/docs/extra.md"
git -C "$AGENT_UPSTREAM" add -- LICENSE docs
git -C "$AGENT_UPSTREAM" -c user.name=Fixture -c user.email=fixture@example.invalid commit --quiet -m guide
agent_cli_fixture_add() {
    GIT_ALLOW_PROTOCOL=file GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0="url.file://$AGENT_UPSTREAM.insteadOf" GIT_CONFIG_VALUE_0="$AGENT_URL" \
        bash "$AGENT_ROOT/skills/agent-cli/scripts/add-source.sh" agents fixture-agent "$AGENT_URL" --scope-dir docs docs/cli.md
}
AGENT_SNAPSHOT="$AGENT_ROOT/skills/agent-cli/references/upstream/agents/fixture-agent"
touch "$AGENT_ROOT/.git/index.lock"
expect_fail agent_cli_fixture_add
grep -Fq 'index.lock' "$WORK/expected-error.log"
[[ ! -e "$AGENT_ROOT/vendor/fixture-agent" && ! -e "$AGENT_SNAPSHOT" && ! -e "$AGENT_ROOT/.gitmodules" ]]
[[ ! -e "$AGENT_ROOT/tmp/upstreams/update.lock.d" ]]
rm "$AGENT_ROOT/.git/index.lock"
(( passed += 1 ))
printf '# preserve staged configuration\n' > "$AGENT_ROOT/.gitmodules"
git -C "$AGENT_ROOT" add -- .gitmodules
agent_cli_fixture_add > "$WORK/agent-add.log" 2>&1
grep -Fxq '# preserve staged configuration' "$AGENT_ROOT/.gitmodules"
AGENT_PIN=$(meta "$AGENT_SNAPSHOT/SOURCE.tsv" commit)
[[ -f "$AGENT_SNAPSHOT/docs/guide/index.md" && $(meta "$AGENT_SNAPSHOT/SOURCE.tsv" reference_scope) == docs ]]
grep -Fq $'\t../internal/private.md\tinternal/private.md\toutside_scope\t-' "$AGENT_SNAPSHOT/SOURCE.tsv"
[[ $(git -C "$AGENT_ROOT" ls-files --stage -- vendor/fixture-agent) == "160000 $AGENT_PIN "* ]]
[[ $(git -C "$AGENT_ROOT" config -f .gitmodules submodule.vendor/fixture-agent.update) == none ]]
# The pinned tree includes unlinked pages. Only requested references ship.
git -C "$AGENT_ROOT/vendor/fixture-agent" show "$AGENT_PIN:docs/extra.md" | cmp - "$AGENT_UPSTREAM/docs/extra.md"
[[ ! -e "$AGENT_SNAPSHOT/docs/extra.md" ]]
mv "$AGENT_ROOT/vendor/fixture-agent" "$WORK/validated-agent-checkout"
mv "$AGENT_SNAPSHOT" "$WORK/validated-agent-reference"
printf 'New CLI help.\n' >> "$AGENT_UPSTREAM/docs/cli.md"
git -C "$AGENT_UPSTREAM" add -- docs/cli.md
git -C "$AGENT_UPSTREAM" -c user.name=Fixture -c user.email=fixture@example.invalid commit --quiet -m guide-update
AGENT_NEXT_PIN=$(git -C "$AGENT_UPSTREAM" rev-parse HEAD)
agent_cli_fixture_add > "$WORK/agent-resume.log" 2>&1
[[ $(git -C "$AGENT_ROOT/vendor/fixture-agent" rev-parse HEAD) == "$AGENT_PIN" ]]
cmp "$AGENT_SNAPSHOT/SOURCE.tsv" "$WORK/validated-agent-reference/SOURCE.tsv"
(( passed += 1 ))
GIT_ALLOW_PROTOCOL=file bash "$AGENT_ROOT/scripts/update_upstreams.sh" --check > "$WORK/agent-offline.log" 2>&1
AGENT_OFFLINE="$WORK/installed-agent-skill"
mkdir -p "$AGENT_OFFLINE/scripts" "$AGENT_OFFLINE/skills"
cp "$SCRIPT_DIR/update_upstreams.sh" "$SCRIPT_DIR/upstream_text.awk" "$AGENT_OFFLINE/scripts/"
cp -R "$AGENT_ROOT/skills/agent-cli" "$AGENT_OFFLINE/skills/"
GIT_ALLOW_PROTOCOL=offline bash "$AGENT_OFFLINE/scripts/update_upstreams.sh" --check > "$WORK/agent-standalone.log" 2>&1
GIT_TRACE="$WORK/agent-repeat.trace" agent_cli_fixture_add > "$WORK/agent-repeat.log" 2>&1
grep -Fq 'fetch --no-tags --depth=1 -- origin HEAD' "$WORK/agent-repeat.trace"
[[ $(meta "$AGENT_SNAPSHOT/SOURCE.tsv" commit) == "$AGENT_NEXT_PIN" && "$AGENT_NEXT_PIN" != "$AGENT_PIN" ]]
AGENT_PIN=$AGENT_NEXT_PIN
[[ ! -e "$AGENT_SNAPSHOT/docs/extra.md" ]]
expect_fail bash "$AGENT_ROOT/skills/agent-cli/scripts/add-source.sh" hosts duplicate-agent "${AGENT_URL%.git}/" docs/cli.md
grep -Fq 'Reference ID or official repository already belongs to' "$WORK/expected-error.log"
[[ ! -e "$AGENT_ROOT/vendor/duplicate-agent" ]]
printf '[broken](missing)\n' > "$AGENT_UPSTREAM/docs/cli.md"
git -C "$AGENT_UPSTREAM" add -- docs/cli.md
git -C "$AGENT_UPSTREAM" -c user.name=Fixture -c user.email=fixture@example.invalid commit --quiet -m broken-link
expect_fail agent_cli_fixture_add
grep -Fq 'Missing upstream reference: docs/cli.md -> missing' "$WORK/expected-error.log"
[[ $(meta "$AGENT_SNAPSHOT/SOURCE.tsv" commit) == "$AGENT_PIN" && $(git -C "$AGENT_ROOT/vendor/fixture-agent" rev-parse HEAD) == "$AGENT_PIN" ]]
BAD_URL=https://example.invalid/broken-agent.git
BEFORE_MODULES=$(sha "$AGENT_ROOT/.gitmodules")
expect_fail env GIT_ALLOW_PROTOCOL=file GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0="url.file://$AGENT_UPSTREAM.insteadOf" GIT_CONFIG_VALUE_0="$BAD_URL" \
    bash "$AGENT_ROOT/skills/agent-cli/scripts/add-source.sh" hosts broken-agent "$BAD_URL" --scope-dir docs docs/cli.md
[[ $(sha "$AGENT_ROOT/.gitmodules") == "$BEFORE_MODULES" && ! -e "$AGENT_ROOT/vendor/broken-agent" && ! -e "$AGENT_ROOT/skills/agent-cli/references/upstream/hosts/broken-agent" ]]
(( passed += 1 ))


# Runtime packages keep directory roots so future imports/assets are included.
PACKAGE_ROOT="$WORK/runtime-package"
mkdir -p "$PACKAGE_ROOT/scripts" "$UPSTREAM_REPO/package/bin"
cp "$SCRIPT_DIR/update_upstreams.sh" "$SCRIPT_DIR/upstream_text.awk" "$PACKAGE_ROOT/scripts/"
for ((index=0; index<130; index++)); do
    printf 'export default %s;\n' "$index" > "$UPSTREAM_REPO/package/bin/module-$index.mjs"
done
git -C "$UPSTREAM_REPO" -c core.autocrlf=true -c core.safecrlf=true add -- package
git -C "$UPSTREAM_REPO" -c user.name=Fixture -c user.email=fixture@example.invalid commit --quiet -m package
upstream_test_init_repository "$PACKAGE_ROOT"
git -C "$PACKAGE_ROOT" -c protocol.file.allow=always submodule add --quiet "$UPSTREAM_REPO" vendor/official
git -C "$PACKAGE_ROOT" config -f .gitmodules submodule.vendor/official.references skills/example/references/runtime
git -C "$PACKAGE_ROOT" config -f .gitmodules --add submodule.vendor/official.referenceRoot package
GIT_ALLOW_PROTOCOL=file bash "$PACKAGE_ROOT/scripts/update_upstreams.sh" > "$WORK/package-import.log" 2>&1
SNAPSHOT="$PACKAGE_ROOT/skills/example/references/runtime"
[[ $(file_names "$SNAPSHOT/SOURCE.tsv" | wc -l | tr -d ' ') == 131 ]]
grep -Fxq $'root\tpackage' "$SNAPSHOT/SOURCE.tsv"
# Continue as a cached source, as a distributed Skill does without a submodule.
rm "$PACKAGE_ROOT/.gitmodules"
git -C "$UPSTREAM_REPO" rm --quiet package/bin/module-0.mjs
# Text-like bytes make unintended normalization observable in the existing cmp.
printf 'new runtime asset\r\n' > "$UPSTREAM_REPO/package/new.bin"
git -C "$UPSTREAM_REPO" -c core.autocrlf=true -c core.safecrlf=true add -- package/new.bin
git -C "$UPSTREAM_REPO" -c user.name=Fixture -c user.email=fixture@example.invalid commit --quiet -m asset
bash "$PACKAGE_ROOT/scripts/update_upstreams.sh" > "$WORK/package-update.log" 2>&1
[[ ! -e "$SNAPSHOT/package/bin/module-0.mjs" && -f "$SNAPSHOT/package/new.bin" ]]
cmp "$SNAPSHOT/package/new.bin" "$UPSTREAM_REPO/package/new.bin"
bash "$PACKAGE_ROOT/scripts/update_upstreams.sh" --check > "$WORK/package-check.log" 2>&1
(( passed += 1 ))
PACKAGE_BEFORE=$(sha "$SNAPSHOT/SOURCE.tsv")
git -C "$UPSTREAM_REPO" rm -rq package
git -C "$UPSTREAM_REPO" -c user.name=Fixture -c user.email=fixture@example.invalid commit --quiet -m removed-package
expect_fail bash "$PACKAGE_ROOT/scripts/update_upstreams.sh"
[[ $(sha "$SNAPSHOT/SOURCE.tsv") == "$PACKAGE_BEFORE" && -f "$SNAPSHOT/package/new.bin" ]]


FAILURE_SNAPSHOT="$FIXTURE_ROOT/skills/example/references/zzz-failure"
cp -R "$FIXTURE_ROOT/skills/example/references/new-reference" "$FAILURE_SNAPSHOT"
awk -F '\t' -v OFS='\t' -v repo="$WORK/nonexistent.git" '{if($1=="meta" && $2=="repository") $3=repo; print}' "$FAILURE_SNAPSHOT/SOURCE.tsv" > "$WORK/unreachable.tsv"
cp "$WORK/unreachable.tsv" "$FAILURE_SNAPSHOT/SOURCE.tsv"
LAYOUT=tree manifest_json fixture "$FAILURE_SNAPSHOT/SOURCE.tsv" "$FAILURE_SNAPSHOT/SOURCE.json"
rm "$FIXTURE_ROOT/.gitmodules"
cp "$FIXTURE_ROOT/skills/example/references/new-reference/README.md" "$FIXTURE_ROOT/skills/example/references/another-reference/README.md"
BEFORE_FAILURE=$(sha "$FIXTURE_ROOT/skills/example/references/new-reference/SOURCE.tsv")
expect_fail bash "$FIXTURE_ROOT/scripts/update_upstreams.sh"
[[ $(sha "$FIXTURE_ROOT/skills/example/references/new-reference/SOURCE.tsv") == "$BEFORE_FAILURE" ]]
[[ ! -d "$FIXTURE_ROOT/tmp/upstreams/update.lock.d" ]]


# Exercise the actual release entry point. Failed source updates cannot bump the version.
RELEASE_ARGS="$WORK/release-args"
mkdir -p "$RELEASE_ARGS/scripts"
cp "$SCRIPT_DIR/../git_tag.sh" "$SCRIPT_DIR/../agents.public.json" "$RELEASE_ARGS/"
cat > "$RELEASE_ARGS/scripts/update_upstreams.sh" <<'ARGS'
printf '%s\n' "$#" "$@" > received
exit 25
ARGS
git -C "$RELEASE_ARGS" init -q -b main
git init -q --bare -b main "$WORK/release-origin.git"
git -C "$RELEASE_ARGS" remote add origin "$WORK/release-origin.git"
printf 'received\nexpected\n' > "$RELEASE_ARGS/.gitignore"
git -C "$RELEASE_ARGS" add -- .gitignore scripts git_tag.sh agents.public.json
git -C "$RELEASE_ARGS" -c user.name=Fixture -c user.email=fixture@example.invalid commit --quiet -m fixture
run_release_args() { (cd "$RELEASE_ARGS" && bash git_tag.sh "$@"); }
expect_fail run_release_args
[[ $(cat "$RELEASE_ARGS/received") == 0 ]]
expect_fail run_release_args --ref archify abc123 --ref drawio def456
printf '%s\n' 6 --ref archify abc123 --ref drawio def456 > "$RELEASE_ARGS/expected"
cmp "$RELEASE_ARGS/received" "$RELEASE_ARGS/expected"
rm "$RELEASE_ARGS/received"
expect_fail run_release_args --ref archify abc123 --dry-run
[[ ! -e "$RELEASE_ARGS/received" ]]
cmp "$SCRIPT_DIR/../agents.public.json" "$RELEASE_ARGS/agents.public.json"

# Once bumped, a failed build leaves the new version intact and cannot commit or tag it.
printf '  "version": "0.0.999"\n' > "$RELEASE_ARGS/agents.public.json"
printf 'exit 0\n' > "$RELEASE_ARGS/scripts/update_upstreams.sh"
printf 'exit 0\n' > "$RELEASE_ARGS/scripts/sync_public_infos.sh"
printf 'exit 31\n' > "$RELEASE_ARGS/build.sh"
git -C "$RELEASE_ARGS" add -- agents.public.json scripts build.sh
git -C "$RELEASE_ARGS" -c user.name=Fixture -c user.email=fixture@example.invalid commit --quiet -m build
before_build=$(git -C "$RELEASE_ARGS" rev-parse HEAD)
expect_fail run_release_args auto
grep -Fq '"version": "0.1.0"' "$RELEASE_ARGS/agents.public.json"
[[ $(git -C "$RELEASE_ARGS" rev-parse HEAD) == "$before_build" && -z $(git -C "$RELEASE_ARGS" tag) ]]

# Absent desktop tools must leave the catalog untouched. Explicit configuration must work.
cp "$SCRIPT_DIR/update_orca_catalog.sh" "$RELEASE_ARGS/scripts/"
cp "$SCRIPT_DIR/../orca-catalog.json" "$RELEASE_ARGS/"
if ! command -v orca >/dev/null && ! command -v orca-ide >/dev/null; then
    ORCA_CLI_COMMAND= bash "$RELEASE_ARGS/scripts/update_orca_catalog.sh" --check
    ORCA_CLI_COMMAND= bash "$RELEASE_ARGS/scripts/update_orca_catalog.sh"
    cmp "$SCRIPT_DIR/../orca-catalog.json" "$RELEASE_ARGS/orca-catalog.json"
    (( passed += 1 ))
fi
expect_fail env ORCA_CLI_COMMAND="$WORK/missing-orca" bash "$RELEASE_ARGS/scripts/update_orca_catalog.sh" --check
expect_fail bash "$RELEASE_ARGS/scripts/update_orca_catalog.sh" --unknown
printf '%s Shell checks passed. Evidence: %s\n' "$passed" "$WORK"
