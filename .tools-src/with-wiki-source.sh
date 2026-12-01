#!/usr/bin/env bash
set -euo pipefail

source_dir=$(cd "$1" && pwd -P)
mkdir -p "$2"
scratch=$(cd "$2" && pwd -P)
output_dir=$3
program=$4
script=$5
shift 5

stage=$(mktemp -d "$scratch/wiki-source.XXXXXX")
trap 'rm -rf "$stage"' EXIT

# The pinned wiki engine copies visible source entries. Filter the build
# workspace before invoking it, including when the output is nested inside it.
excludes=(--exclude='.*' --exclude='/build.nosync/')
if [[ -d "$output_dir" ]]; then
    output_dir=$(cd "$output_dir" && pwd -P)
    if [[ "$output_dir" == "$source_dir/"* ]]; then
        excludes+=(--exclude="/${output_dir#"$source_dir/"}/")
    fi
fi
rsync -a "${excludes[@]}" "$source_dir/" "$stage/"
TMPDIR="$scratch" "$program" "$script" "$stage" "$@"
