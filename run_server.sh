#!/usr/bin/env bash
# Jekyll/Sass reads source files using Ruby's default external encoding.
# When no UTF-8 locale is set (common in non-interactive shells), Ruby falls
# back to US-ASCII and the SCSS build aborts with
#   Invalid US-ASCII character "\xE2"
# on files that contain non-ASCII characters. Pin a UTF-8 locale here.
export LANG="${LANG:-en_US.UTF-8}"
export LC_ALL="${LC_ALL:-en_US.UTF-8}"

# hawkins 2.0.5's liveserve answers every request with a 500 under Jekyll 3.10
# (missing :MimeTypesCharset in its webrick_opts). Preload the monkey-patch in
# scripts/ before the jekyll CLI starts. See that file for the full analysis;
# it does not run under `jekyll build` and GitHub Pages ignores it.
ROOT="$(cd "$(dirname "$0")" && pwd)"
export RUBYOPT="-r${ROOT}/scripts/hawkins-liveserve-charset.rb${RUBYOPT:+ ${RUBYOPT}}"

bundle exec jekyll liveserve
