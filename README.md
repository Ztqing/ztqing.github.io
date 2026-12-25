# Tongqing Zhu — Homepage

A bilingual personal academic homepage for Tongqing Zhu, published with GitHub
Pages at <https://ztqing.github.io>. The English page is served at `/` and the
Chinese page at `/zh/`.

The site is a pure Node static build: every piece of content lives in
`data/*.yml`, plain ESM modules render complete static HTML (including a
bilingual 404 page), and both pages remain readable without JavaScript.

- Content editing guide: [CONTENT.md](./CONTENT.md)
- Rules for coding agents: [AGENTS.md](./AGENTS.md)

## Quick Start

Requirements: Node.js 20 or newer and npm. The only runtime dependency is
`js-yaml`, pinned by `package-lock.json`.

```bash
npm ci                 # install dependencies from the lockfile
npm run check          # validate data/*.yml
npm run build          # validate again, then write the site to dist/
node scripts/fetch-stats.mjs  # refresh project metrics into .cache/stats.json
npm run sync-folio     # refresh the vendored folio-design assets from folio.json
```

`npm run build` exits non-zero without touching `dist/` when validation or
rendering fails. A successful build writes static HTML for `/`, `/zh/` and
`/404.html`; `sitemap.xml`; `robots.txt`; content-hashed CSS/JS assets under
`/assets/...` (built HTML references each with a content-derived `?v=<hash>`);
and the files copied from `public/` to `dist/`, including `public/images/` in
`dist/images/`. Repeated builds of unchanged sources are byte-identical.

Project cards can show npm version and download counts, or a dynamic GitHub
release / prefixed-tag version, from the local `.cache/stats.json` written by
`node scripts/fetch-stats.mjs` (override the path with `STATS_CACHE_PATH`).
GitHub API requests use `GITHUB_TOKEN` when present. `npm run check` and
`npm run build` never access the network: a missing, unreadable or malformed
cache simply omits the stat line, `fetchedAt` timestamps never reach the
output, and the cache is neither committed nor copied to `dist/`.

Preview the built site locally by serving `dist/` as the site root:

```bash
python3 -m http.server 8000 --directory dist
# then open http://127.0.0.1:8000/, /zh/ or /404.html
```

The preview server is a convenience only; the site itself has no Python
dependency.

The shared `folio-design` stylesheets and scripts under `src/css/vendor/` and
`src/js/vendor/` are never edited locally. `npm run sync-folio` downloads the
files mapped in `folio.json` from `Ztqing4Agents/Skills` at the pinned tag;
`npm run sync-folio -- <tag>` syncs a new tag and writes it back to
`folio.json`; omitting the tag or passing an empty one falls back to the tag
already recorded there. Nothing is written unless every download succeeds.

## Repository Layout

| Path | Responsibility |
| --- | --- |
| `data/` | All editable content: eight YAML files (`site`, `sections`, `news`, `projects`, `publications`, `honors`, `competitions`, `education`). |
| `public/images/` | Avatar, publication figures, project brand icons under `images/icons/`, app icons and `site.webmanifest`; copied byte-for-byte to `dist/images/`. |
| `src/templates/` | Pure ESM render functions: HTML escaping and rich text, inline SVG icons, shared document chrome, section renderers, the page and the standalone `404.html`. |
| `src/css/`, `src/js/` | `vendor/` holds the synced Folio stylesheets (tokens, base, card-row, card-grid) and scripts (theme-boot, theme, nav, to-top, language), managed by `npm run sync-folio`; `profile.css` keeps the homepage-only hero, timeline, foldable-news and print rules, and `news.js` drives the News toggle. |
| `folio.json` | Pinned `folio-design` source repository, tag, asset base path and the nine source → target mappings. |
| `scripts/` | `check-data.mjs` (validation CLI), `build.mjs` (static build), `fetch-stats.mjs` (multi-source project metrics fetch into the local cache), `sync-folio.mjs` (managed base sync), `lib/data.mjs` (shared loader, contracts and visibility rules) and `lib/stats.mjs` (shared multi-source stats policy). |
| `.github/workflows/` | `pages.yml` builds on Node 22 and deploys GitHub Pages on push, manual dispatch and a daily schedule (02:00 UTC), restoring and saving the project stats cache around the `Fetch project stats` step before the build; `folio-sync.yml` syncs `folio-design` on `repository_dispatch` / manual dispatch, runs the check and build, and opens a pull request on `chore/sync-folio-design` (it never merges or deploys). |
| `.cache/` | Local-only project stats cache written by `scripts/fetch-stats.mjs` and read by the build; gitignored and never copied to `dist/`. |
| `dist/`, `node_modules/` | Generated and ignored. Never edit `dist/` by hand. |

## Design

The visual system follows `folio-design` v1.2.10: Light / Dark / System themes,
neutral semantic tokens, restrained colour and motion, and one 960px column
shared by the sticky header, main content and footer. The shared base is
vendored under `src/css/vendor/` from the `Ztqing4Agents/Skills` skill at the
tag pinned in `folio.json`: `tokens.css` is the single source of truth for
the tokens, while `base.css`, `card-row.css` and `card-grid.css` provide the
reset, chrome, paper cards and project grid; `profile.css` adds only the
homepage's hero, timeline and foldable-news rules plus print tuning. Theme
preference is stored under `folio.theme`. Project cards use the
`.project-card__meta` row with the kind tag on the left and the optional
version stat on the right: npm cards show version and downloads, while
`github_release` / `github_tag_prefix` cards show a dynamic GitHub version
(`formatVersionStat`). Project summaries are uniform plain-text body copy
with no bold emphasis. A project title links to its homepage (falling back
to the repository) and, when `icon` is set, shows the 22x22
`.project-card__icon` before the title text. The homepage is the primary
arrow-right button (`Project` / `项目主页`); the remaining project links are
secondary external-link buttons. The Projects "more" link is `All on GitHub`
/ `在 GitHub 查看全部` and points at `profile.github`; the Publications "more"
link still follows the `publications` org role. The header brand mark is the
vendor's inverted solid seal with an inline geometric `Z.` SVG, mirrored by a
browser favicon that auto-inverts between its ink and paper palettes with
`prefers-color-scheme`. The vendor CSS enables native cross-document View
Transitions and names the header and back-to-top control; the vendor scripts
also soften theme changes when supported and restore one-time scroll position
on language switches. At 760px and below the inline section anchors collapse into a
`☰` mobile menu: the vendor `nav.js` opens and closes the dropdown panel
(button toggle, link click, outside click, `Escape`, or widening past 760px),
and the vendor `to-top.js` docks the back-to-top button above the footer as it
enters the viewport. Both homepages declare a moderate same-origin page
prefetch policy that excludes assets, images, PDFs and download links;
unsupported browsers ignore it. `dist/404.html` is a standalone bilingual page
with `noindex` and root-absolute assets, loading the same stylesheets and only
the theme controller script (no `nav.js` or mobile menu), and omitting the
homepage prefetch policy.

## Deploy

Pushing to `main`, manually running `.github/workflows/pages.yml` or its daily
02:00 UTC schedule installs dependencies on Node 22, runs the data check,
restores `.cache/stats.json` from the `project-stats-` Actions cache prefix,
runs `Fetch project stats` with `GITHUB_TOKEN`, saves the cache again, builds
the site, then uploads `dist/` and deploys it to GitHub Pages. The fetcher
exits 0 even when npm or GitHub is unreachable, so the build falls back to
omitting the stats.
In the repository settings, **Settings → Pages → Build and deployment →
Source** must be **GitHub Actions**.

## Content and Contributing

Edit content only in `data/*.yml` (plus `public/images/` for figures and the
avatar), and run `npm run check && npm run build` after every change. YAML
templates for the common updates live in [CONTENT.md](./CONTENT.md); hard
constraints for coding agents live in [AGENTS.md](./AGENTS.md).
