# Tongqing Zhu — Homepage

A bilingual personal academic homepage built with Jekyll and published with
GitHub Pages. The English homepage is served at `/`, the Chinese one at `/zh/`.

This README is the maintenance guide. For the per-file data contracts and the
content update recipes see [CONTENT.md](./CONTENT.md); guidance for AI coding
agents lives in [AGENTS.md](./AGENTS.md). A Chinese edition of this guide is
in [docs/README-zh.md](./docs/README-zh.md).

## Run locally

Requirements: Ruby (version pinned in `.ruby-version`, currently 3.4) and
Bundler.

```bash
bundle install          # once per checkout
bash run_server.sh      # pins a UTF-8 locale, then jekyll liveserve (live reload)
```

The site is served at <http://127.0.0.1:4000> and reloads automatically while
you edit. `run_server.sh` pins `LANG`/`LC_ALL` to UTF-8 on purpose: without a
UTF-8 locale the SCSS build aborts with `Invalid US-ASCII character`.

For a one-off build instead (the same command the CI workflow runs):

```bash
LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 bundle exec jekyll build
```

Output lands in `_site/`, which is generated — never edit it directly.

## Deploy

Pushes to `main` trigger `.github/workflows/jekyll.yml`, which builds the site
with GitHub Pages and publishes it at <https://ztqing.github.io>. There is no
manual deploy step; the workflow runs the same UTF-8 build as above.

## Add or update content

**All editable content lives in `_data/*.yml`; the templates only render it.**
News, publications, honors, competitions, education, the profile block and the
About text are all data files — adding an entry never requires touching a
template. The field contracts and the six update recipes are in
[CONTENT.md](./CONTENT.md).

After any edit, run both checks and commit only when they pass:

```bash
bash scripts/check-data   # validates the _data contracts (exit 0 = OK)
bash scripts/verify.sh    # builds HEAD vs the working tree and diffs _site
```

For a content-only change, `verify.sh` should report differences only in `/`,
`/zh/`, `feed.xml` and `sitemap.xml`, and every difference must be explainable
by the edit itself.

Commit messages follow `<type>: <imperative summary>` with the types listed in
[AGENTS.md](./AGENTS.md) (`add`, `update`, `fix`, `docs`, `style`, `build`,
`chore`, `remove`), e.g. `add: ICASSP 2026 publication`.

## Repository layout

| Path | Role |
| --- | --- |
| `_data/` | The only place content should be edited; one YAML per concern (contracts in CONTENT.md). |
| `_pages/about.md`, `_pages/about-zh.md` | Page shells: front matter plus the section include list. |
| `_includes/sections/`, `_includes/render/` | Section partials and the shared renderers they call. |
| `_includes/icon.html` | Inline SVG icons rendered from `_data/icons.yml`. |
| `_sass/`, `assets/css/main.scss` | Theme styles; site-specific rules live at the end of `main.scss`. |
| `assets/js/` | `masthead.js` (greedy navigation) and `language-switch.js` (no-reload EN/中文 switching). |
| `scripts/` | `check-data` (data contract checker) and `verify.sh` (render diff). |
| `images/` | Avatar, favicons, publication figures. |
| `docs/` | Maintenance documentation (Chinese edition of this guide). |

## Acknowledges

This site started from [AcadHomepage](https://github.com/RayeRen/acad-homepage.github.io)
and inherits from the Jekyll projects it builds on:

- [mmistakes/minimal-mistakes](https://github.com/mmistakes/minimal-mistakes) — distributed under the MIT License.
- [academicpages/academicpages.github.io](https://github.com/academicpages/academicpages.github.io) — distributed under the MIT License.
- Font Awesome — distributed under the terms of the SIL OFL 1.1 and MIT License. The 11 icons it provided were replaced by inline SVG paths extracted from the original fonts in the October 2026 refactor; the attribution is kept here.
- academicons — same treatment, same reason.

The upstream MIT license text is retained in [LICENSE](./LICENSE).
