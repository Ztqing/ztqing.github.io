#!/usr/bin/env bash
# Renders the site before and after the current working-tree changes and
# diffs the two builds, so a refactor can prove it changed nothing (or only
# what it claims).
#
# The "before" build comes from a pristine export of HEAD (git archive), so
# uncommitted work is never stashed or otherwise disturbed.
#
# Usage:
#   bash scripts/verify.sh
#
# Expectation:
#   * pure refactor  -> diff shows only expected files (main.css, assets/js)
#   * content change -> only /, /zh/, feed.xml, sitemap.xml differ, and every
#                       difference is explainable

set -euo pipefail
cd "$(dirname "$0")/.."
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8

BEFORE=/tmp/_site_before
AFTER=/tmp/_site_after
rm -rf "$BEFORE" "$AFTER"

# Baseline: build from a clean export of HEAD in a scratch directory.
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git archive HEAD | tar -x -C "$tmp"
(cd "$tmp" && bundle exec jekyll build -d "$BEFORE" >/dev/null 2>&1)

# Current: build the working tree as-is.
bundle exec jekyll build -d "$AFTER" >/dev/null 2>&1

echo "== diff =="
diff -r "$BEFORE" "$AFTER" || true

echo "== size =="
du -sh "$BEFORE" "$AFTER"
ls -l "$BEFORE/assets/css/main.css" "$AFTER/assets/css/main.css" 2>/dev/null || true
