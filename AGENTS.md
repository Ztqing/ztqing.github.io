# AGENTS.md

Guidance for AI coding agents working in this repository.

## Project Overview

This repository hosts a personal academic homepage based on AcadHomepage and Jekyll. It is intended to be published with GitHub Pages from the `main` branch.

Primary content and configuration live in:

- `_data/sections.yml`: homepage sections in render order, each with its anchor `id` and English/Chinese title. It is the single source of truth for the anchors.
- `_data/news.yml`, `_data/publications.yml`, `_data/honors.yml`, `_data/competitions.yml`, `_data/education.yml`: homepage content. List entries carry both languages as `text_en` / `text_zh`.
- `_data/navigation.yml`: section ids listed per language for the top navigation. Labels and anchor urls are resolved from `sections.yml`.
- `_data/authors.yml`, `_data/i18n.yml`, `_data/about.yml`, `_data/icons.yml`: the author profile (bilingual), masthead/email wording, the About section body, and the inline SVG icon library. Field contracts for every `_data` file are listed in `CONTENT.md`.
- `_includes/sections/`: one partial per section; the file name matches the section id.
- `_includes/render/`: shared renderers used by those partials (`heading.html`, `timeline.html`, `publication-card.html`).
- `_pages/about.md`, `_pages/about-zh.md`: page shells that only set front matter and include the section partials.
- `_config.yml`: site metadata, plugins, Jekyll settings, and excluded paths. The author profile moved to `_data/authors.yml`.
- `images/`: site images and publication figures.
- `_sass/`, `assets/`, `_includes/`, `_layouts/`: theme, styles, scripts, and templates.

Generated output and local-only files should not be edited directly.

## Common Commands

Install dependencies:

```bash
bundle install
```

Ruby is pinned in `.ruby-version` (currently 3.4), and Bundler by the `BUNDLED WITH` section at the
end of `Gemfile.lock` (currently 4.0.15). If Bundler is missing, install that version:

```bash
gem install bundler:4.0.15
```

Build the site:

```bash
bundle exec jekyll build
```

Run the local live-reload server:

```bash
bash run_server.sh
```

The local site normally serves at:

```text
http://127.0.0.1:4000
```

`run_server.sh` preloads `scripts/hawkins-liveserve-charset.rb` (via `RUBYOPT`),
which patches a hawkins 2.0.5 / Jekyll 3.10 incompatibility: without it every
`jekyll liveserve` request fails with `undefined method 'key?' for nil`
(hawkins never passes `:MimeTypesCharset` in its `webrick_opts`). The patch is
local-only — GitHub Pages builds in safe mode and never loads it.

Note for agents: the `github-pages` gem forces `safe: true` and a random
`plugins_dir` on every local `bundle exec jekyll` run, so `_plugins/*.rb` never
load in this project — do not rely on them. Local-only Ruby patches belong in
`scripts/` and are preloaded by `run_server.sh`.

## Editing Guidelines

- Keep content edits focused and minimal.
- Prefer editing `_data/*.yml` for homepage content updates; `_pages/about.md` and `_pages/about-zh.md` only carry front matter and the section include list.
- Preserve the existing reverse-chronological order in sections such as News, Honors, and Competitions.
- Match existing English phrasing, Markdown style, emoji usage, date format, and spacing.
- Use dates in `YYYY.MM` format for dated list entries unless the surrounding section uses a different format.
- Keep publication entries consistent with the existing HTML + Markdown structure.
- Add publication images under `images/publications/` and reference them with relative paths already used by the page.
- Do not edit files under `_site/`; it is generated output.
- Do not commit local system files such as `.DS_Store`.
- Add any new root-level Markdown file to the `exclude` list in `_config.yml`. Root-level Markdown is rendered as a real page by `jekyll-optional-front-matter`, so an unlisted file would be published as a public URL and added to the sitemap.
- Do not make broad theme or layout changes unless the task explicitly asks for them.

## Content Update SOP

Routine homepage updates (news, publications, honors, competitions, education,
profile links, About text) only ever touch files in `_data/`. See `CONTENT.md`
for the per-file field contracts and the six update recipes.

After any content edit, run both checks and commit only when they pass:

```bash
bash scripts/check-data   # validates the _data contracts; non-zero exit = failure
bash scripts/verify.sh    # builds HEAD vs the working tree and diffs the two _site copies
```

`check-data` must exit 0. For a content-only change, `verify.sh` should show
differences only in `/`, `/zh/`, `feed.xml` and `sitemap.xml`, and each
difference must be explainable by the edit itself.

## Validation

For Markdown-only content changes, run:

```bash
git diff --check
```

For site or template changes, also run:

```bash
LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 bundle exec jekyll build
```

The locale matters: without a UTF-8 locale the SCSS converter aborts with `Invalid US-ASCII character`.

To confirm a refactor changed no rendered output, build before and after and diff the two `_site` copies.

When a visual/layout change is made, run the local server and inspect the relevant page in a browser.

## Git Workflow

- Check the worktree before making changes:

```bash
git status --short --branch
```

- Do not revert or overwrite user changes unless explicitly requested.
- Commit only the files related to the current task.
- Push only when the user asks for it.

### Agent Memory and Worktrees

Project memory lives in `.workbuddy/memory/` (gitignored, never committed). It is
scoped to the working directory, so every git worktree starts with its own empty
copy. To keep one shared memory across checkouts:

- The main checkout (`/Users/zhutongqing/Workspace/Web/github-page/ztqing.github.io`)
  holds the only real `.workbuddy/memory/` directory.
- After creating a new worktree, link it to the main checkout once:

```bash
ln -s /Users/zhutongqing/Workspace/Web/github-page/ztqing.github.io/.workbuddy/memory .workbuddy/memory
```

- Agents: write memory under the current checkout's `.workbuddy/memory/` as usual —
  the symlink makes every checkout read and write the same files.

### Commit Message Guidelines

Use concise English commit messages that describe the user-visible change. Match the lightweight GitHub style common in Jekyll and academic homepage repositories.

Preferred format:

```text
<type>: <imperative summary>
```

Use these types:

- `add`: new homepage content, publication entries, awards, links, or images.
- `update`: revisions to existing content, metadata, wording, or links.
- `fix`: corrections for typos, broken links, formatting bugs, or wrong facts.
- `docs`: README, AGENTS, or other documentation-only changes.
- `style`: CSS, layout, spacing, or visual refinements.
- `build`: Jekyll, GitHub Pages, dependencies, or workflow changes.
- `chore`: maintenance that is not directly visible on the site.
- `remove`: deleting obsolete, placeholder, or local-only content.

Subject rules:

- Use imperative mood after the type, for example `fix: correct award title`.
- Keep the subject short: aim for 50 characters, hard limit 72.
- Use lowercase after the colon unless the word is a proper noun.
- Do not end the subject with a period.
- Avoid vague messages such as `update`, `misc`, `changes`, or `wip`.
- Avoid repeating the type as the first word, such as `add: add paper link`.
- Use a body only when the reason or context is not obvious from the diff.

Good examples for this repository:

```text
add: ICASSP 2026 publication link
update: homepage news wording
fix: competition award title
docs: clarify agent commit guidance
style: tighten publication spacing
build: update GitHub Pages workflow
chore: ignore local agent files
remove: placeholder Scholar link
```

## Repository Notes

- `_config.yml` excludes several development and source files from the generated site.
- `.github/workflows/` may affect GitHub Pages deployment; edit with care.
- This site uses GitHub Pages-compatible Jekyll plugins through the `github-pages` gem.
