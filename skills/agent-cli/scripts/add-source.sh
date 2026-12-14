#!/usr/bin/env bash
# Register an official Git source and prepare only its distributable reference files.
set -euo pipefail

agent_cli_fail() { printf 'Error: %s\n' "$*" >&2; exit 1; }

if [[ $# -lt 4 || $1 == --help ]]; then
    printf '%s\n' 'Usage: bash skills/agent-cli/scripts/add-source.sh agents|hosts ID HTTPS_GIT_URL [--scope-dir DIR] DOC_PATH [DOC_PATH ...]'
    [[ ${1:-} == --help ]] && exit 0
    exit 2
fi
category=$1
source_id=$2
repository=$3
shift 3
scope=
if [[ ${1:-} == --scope-dir ]]; then
    [[ $# -ge 3 && -n $2 && $2 != /* && $2 != -* && $2 != *\\* && /$2/ != */../* && /$2/ != */./* && ! $2 =~ [[:cntrl:]] ]] || agent_cli_fail 'Expected a relative upstream documentation directory and at least one root'
    scope=${2%/}; shift 2
fi
[[ $category == agents || $category == hosts ]] || agent_cli_fail 'Choose agents or hosts'
[[ $source_id =~ ^[a-z0-9][a-z0-9-]*$ ]] || agent_cli_fail 'Use a lowercase source ID'
[[ $repository =~ ^https://[a-zA-Z0-9.-]+(:[0-9]+)?/[a-zA-Z0-9_./-]+$ ]] || agent_cli_fail 'Use a public HTTPS Git URL without credentials'
for path in "$@"; do
    [[ -n $path && $path != /* && $path != -* && $path != *\\* && /$path/ != */../* && /$path/ != */./* && ! $path =~ [[:cntrl:]] ]] || agent_cli_fail "Invalid upstream path: $path"
done

cd "$(dirname "${BASH_SOURCE[0]}")/../../.."
[[ -f scripts/update_upstreams.sh && -d skills/agent-cli && $(git rev-parse --show-prefix) == '' ]] || agent_cli_fail 'Run this from the xjb_coding source checkout'
source scripts/update_upstreams.sh
repository_id=$(repository_key "$repository")
git diff --quiet -- .gitmodules || agent_cli_fail 'Unstaged edits to .gitmodules would be included; preserve them before adding this source'
module=vendor/$source_id
target=skills/agent-cli/references/upstream/$category/$source_id
key=submodule.$module
agent_cli_configure_source() {
    local manifest=$1
    shift
    git config -f "$manifest" "$key.references" "$target"
    git config -f "$manifest" "$key.update" none
    git config -f "$manifest" "$key.shallow" true
    [[ -z $scope ]] || git config -f "$manifest" "$key.referenceScope" "$scope"
    for path in "$@"; do git config -f "$manifest" --add "$key.referenceRoot" "$path"; done
}

agent_cli_check_destination() {
    local manifest directory first url
    no_symlink "$target"; no_symlink "$module"
    [[ ! -e $target && ! -e $module ]] || agent_cli_fail "Reference or checkout already exists for $source_id"
    while IFS= read -r manifest; do
        directory=${manifest%/SOURCE.tsv}
        first=$(awk -F '\t' '$1=="file" {print $2; exit}' "$manifest")
        if [[ ${directory##*/} == "$source_id" || ( -n $first && -f $directory/$source_id/$first ) || $(repository_key "$(meta "$manifest" repository)") == "$repository_id" ]]; then
            agent_cli_fail "Reference ID or official repository already belongs to $manifest"
        fi
    done < <(find skills -type f -name SOURCE.tsv)
    while IFS= read -r url; do
        [[ $(repository_key "${url#* }") != "$repository_id" ]] || agent_cli_fail "Official repository is already registered: $repository"
    done < <(git config -f .gitmodules --get-regexp '^submodule[.].*[.]url$' || true)
}

registered=$(git config -f .gitmodules --get "$key.url" || true)
if [[ -n $registered ]]; then
    [[ $(repository_key "$registered") == "$repository_id" && $(git config -f .gitmodules --get "$key.path") == "$module" ]] || agent_cli_fail "Source ID already in use: $source_id"
    [[ $(git config -f .gitmodules --get "$key.references" || true) == "$target" && $(git config -f .gitmodules --get "$key.referenceScope" || true) == "$scope" ]] || agent_cli_fail "Existing reference path or scope differs for $source_id"
    [[ $(git config -f .gitmodules --get-all "$key.referenceRoot" || true) == "$(printf '%s\n' "$@")" ]] || agent_cli_fail "Existing document roots differ for $source_id"
    if [[ ! -e $target ]]; then
        pin=$(git rev-parse --verify ":$module") || agent_cli_fail "Missing registered gitlink: $module"
        exec bash scripts/update_upstreams.sh --only "$source_id" --ref "$source_id" "$pin"
    fi
    exec bash scripts/update_upstreams.sh --only "$source_id"
fi
agent_cli_check_destination

# Verify the upstream and all its links before registering anything in the user's checkout.
mkdir -p tmp/upstreams
stage=$(mktemp -d "$PWD/tmp/upstreams/add-$source_id.XXXXXX")
mkdir -p "$stage/scripts" "$stage/vendor"
cp scripts/update_upstreams.sh scripts/upstream_text.awk "$stage/scripts/"
git -C "$stage" init --quiet
if [[ -e .gitmodules ]]; then
    git ls-files --error-unmatch -- .gitmodules >/dev/null || agent_cli_fail 'Existing .gitmodules is untracked'
    cp .gitmodules "$stage/.gitmodules"
    git -C "$stage" add -- .gitmodules
fi
base_tree=$(git -C "$stage" write-tree)
git clone --depth 1 --filter=blob:none --sparse -- "$repository" "$stage/$module"
git config -f "$stage/.gitmodules" "$key.path" "$module"
git config -f "$stage/.gitmodules" "$key.url" "$repository"
agent_cli_configure_source "$stage/.gitmodules" "$@"
commit=$(git -C "$stage/$module" rev-parse HEAD)
git -C "$stage" update-index --add --cacheinfo "160000,$commit,$module"
bash "$stage/scripts/update_upstreams.sh" --only "$source_id"
git -C "$stage" add -- .gitmodules "$module"
git -C "$stage" diff --cached --binary --submodule=short --src-prefix=a/ --dst-prefix=b/ "$base_tree" -- .gitmodules "$module" > "$stage/register.patch"

lock=tmp/upstreams/update.lock.d
mkdir "$lock" 2>/dev/null || agent_cli_fail 'Another upstream update is in progress'
trap 'rmdir "$lock"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
agent_cli_check_destination
git diff --quiet -- .gitmodules || agent_cli_fail '.gitmodules changed during preparation'
# Stage the manifest and gitlink under Git's index lock before installing either directory.
# Once registered, the regular updater can reconstruct both from a clean checkout.
git apply --index -- "$stage/register.patch"
mkdir -p vendor "$(dirname "$target")"
if [[ -d $module ]]; then rmdir "$module"; fi
mv "$stage/$module" "$module"
git submodule init -- "$module"
mv "$stage/$target" "$target"
