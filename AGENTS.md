# AGENTS.md

Hard constraints for coding agents working on this repository. Content recipes live in [CONTENT.md](./CONTENT.md).

## Data-driven boundary

- `data/*.yml` is the only source of content and visible copy. Exactly eight
  files are expected (`site`, `sections`, `news`, `projects`, `publications`,
  `honors`, `competitions`, `education`); the validator rejects extra files,
  unknown keys, wrong types and missing fields.
- Never hard-code visible copy in templates or scripts. Every interface string
  lives in `data/site.yml` under `ui.en` / `ui.zh`; both maps must share one
  key set covering every `UI_KEYS` entry (`scripts/lib/data.mjs`), so a new
  string goes into both maps, `UI_KEYS` and the template together.
- `src/templates/` holds pure ESM render functions over validated data.
  Content changes touch only `data/*.yml` and, for images, `public/images/`.
- Text rules apply to every string field: raw HTML is rejected everywhere,
  and the only allowed pictographic character is a bare U+00A9 `©`, which may
  appear anywhere in any string. Other Extended_Pictographic characters,
  U+FE0F (including directly after `©`) and `↗` are rejected. Rich-text
  fields accept paired `**bold**` and inline `[text](url)` links only where
  the validator allows; structured `links` take `https://` URLs only.
  Project links may also be a strict `{ en, zh }` pair (only those two keys,
  both required and both https); publication links stay plain strings.
- Project `icon` is optional: when set it must be a string starting with
  `/images/icons/` that names an existing file under `public/images/icons/`
  (no `.`/`..` segments, query or hash; filename case must match the real
  directory entry exactly, with no trailing slash, empty segments or
  backslashes); `""` or `null` means unset. The icon
  renders as a 22x22 `.project-card__icon` before the title link text only
  when the title has a link (`links.homepage`, falling back to `links.repo`).
  Project buttons follow `buttonSpecs`: `homepage` is the primary arrow-right
  button (`ui.project_homepage` is `Project` / `项目主页`); `repo`, `docs`,
  `demo`, `npm`, `pypi` and `releases` are secondary external-link buttons.
  `links.source` is accepted only as stat-link metadata for
  `github_tag_prefix` and renders no button.
- `data/site.yml` `orgs` is a non-empty list of `{ id, name, url }` entries
  with an optional `role` (all strings; unique kebab-case `id`; unique
  kebab-case `role` when present; https root URL ending with `/`, no query or
  hash). A `role` of `publications` is required and picks the organisation
  behind the Publications "more" link through `orgForRole()`; `role` may be
  omitted, `null` or `""` for other entries. The Projects "more" link points
  at `profile.github` (`All on GitHub` / `在 GitHub 查看全部`) instead of an
  organisation. Hero and footer render every entry in list order labelled
  with `org.name`. The legacy single `org` field is rejected with an upgrade
  hint.
- Project version sources are optional and mutually exclusive: at most one of
  `npm_package`, `github_release` (`owner/repo`) or `github_tag_prefix`
  (`{ repo, prefix }` with exactly those two keys and a prefix ending in
  `/v`) may be declared; `""`/`null` means unset. `scripts/lib/stats.mjs`
  resolves the single source through `versionSource()`, formats npm lines
  with `formatStat()` (version + downloads) and GitHub versions with
  `formatVersionStat()` (version only). `scripts/fetch-stats.mjs` writes
  `.cache/stats.json` (gitignored; `STATS_CACHE_PATH` overrides it) and sends
  GitHub API headers (`Accept`, `User-Agent`, optional
  `Authorization: Bearer $GITHUB_TOKEN` for GitHub only). `scripts/build.mjs`
  only reads that cache through `publishedStats()`. `check` and `build` never
  access the network; a missing or malformed cache omits the stat line,
  `fetchedAt` never reaches the output, and the cache is never copied to
  `dist/`. Project summaries are uniform plain body text: `**bold**` and
  inline `[text](url)` links are rejected by validation and never parsed as
  rich text.
- The 404 document (`src/templates/not-found.mjs`) is separate: it inlines
  the synchronous vendor `theme-boot.js` script and loads only vendor
  `theme.js` as an external script (no `nav.js` or mobile menu), with the
  same five stylesheets in the homepage order (`tokens` → `base` →
  `card-row` → `card-grid` → `profile`);
  every `/assets/...` CSS/JS path is root-absolute and content-versioned
  (`?v=<hash>`). It carries `noindex`, no canonical/hreflang/OG metadata, is
  excluded from `sitemap.xml`, and its home buttons use
  `ui.en.not_found_home` and `ui.zh.not_found_home`.

## Commands

Requires Node.js 20 or newer and npm.

```bash
npm ci                       # install the single runtime dependency (js-yaml)
npm run check                # validate data/*.yml contracts
npm run build                # validate again, then render the site into dist/
node scripts/fetch-stats.mjs # refresh project metrics into .cache/stats.json
npm run sync-folio           # refresh vendor CSS/JS from the tag in folio.json
npm run sync-folio -- <tag>  # sync <tag> and write it back to folio.json
```

`npm run build` exits non-zero and leaves `dist/` untouched when validation or rendering fails. A successful build writes static HTML for `/`, `/zh/` and `/404.html`; `sitemap.xml`; `robots.txt`; content-hashed CSS/JS assets under `/assets/...` (built HTML references each with a content-derived `?v=<hash>`); and copied `public/` files, including `public/images/` in `dist/images/`. Repeated builds of unchanged sources are byte-identical; never edit `dist/` by hand.

`node scripts/fetch-stats.mjs` reads the top-level project list in `data/projects.yml`, collects every declared version source (`npm_package`, `github_release` or `github_tag_prefix`) plus npm download totals, and atomically updates `.cache/stats.json` (or `STATS_CACHE_PATH`). GitHub requests use `GITHUB_TOKEN` when present; it exits 0 on manifest, cache or network failures and keeps the previous cache. `.github/workflows/pages.yml` runs it as `Fetch project stats` before every build and on its daily `0 2 * * *` schedule, restoring `.cache/stats.json` with `actions/cache/restore@v4` beforehand and saving it with `actions/cache/save@v4` afterwards using the `project-stats-${{ runner.os }}-` key prefix. `check` and `build` stay offline and read only the cache.

`npm run sync-folio` needs network access to `raw.githubusercontent.com` (Node 20+ built-in `fetch`, no extra dependency). An omitted, empty or whitespace-only tag argument falls back to the tag in `folio.json`; a non-empty tag is validated strictly. It downloads every file mapped in `folio.json` into memory first; HTTP, empty-body or schema failures exit non-zero without modifying any local asset or `folio.json`.

## Folio Design

- All visual work follows `folio-design` v1.2.10 and keeps the shared visual language with the Ztqing4Sci and Ztqing4Agents organisation sites; do not invent new colours, type scales or components.
- Hard constraint: never edit `src/css/vendor/*` or `src/js/vendor/*` by
  hand. They are synced from `Ztqing4Agents/Skills` (repository, tag, asset
  base path and source → target map live in `folio.json`) with
  `npm run sync-folio`, which stamps each file with
  `/* Managed by folio-design (<tag>). Do not edit directly. */` on line 1.
  Base updates go through `npm run sync-folio -- <tag>` or the `folio-sync`
  workflow, never through a local patch; homepage-specific styling belongs in
  `src/css/profile.css`, never in `vendor/`.
- Layer roles: `src/css/vendor/tokens.css` is the single source of truth for
  colours, radii, typography and layout widths; `vendor/base.css` holds the
  reset, chrome, buttons, venue badges and tags, section headings, figure
  frames, back-to-top, bilingual 404, the mobile menu (`<= 760px`) and base
  print rules;
  `vendor/card-row.css` the horizontal paper card; `vendor/card-grid.css` the
  project card grid, including the v1.2.8 `.project-card__meta` row with the
  kind tag on the left and `.project-card__stat` on the right (used only when
  the local project stats cache has data for the project's version source), plus the v1.2.10
  `.project-card__icon` (1.375rem square, 6px radius, 1px border, cover) and
  `.project-card__title a:has(> .project-card__icon)` inline-flex rule that
  vertically centres the 22x22 brand icon before the title text.
  `src/css/profile.css` keeps only personal-homepage
  rules: hero avatar card, section rhythm, unified timeline, foldable News,
  their responsive rules and the matching print fine-tuning, plus one narrow
  override (`html[lang="zh-CN"] .paper-card__title` tracking) where the
  shared default would change this site's rendering.
- Stylesheets load in this order on both homepages and the 404:
  `tokens.css` → `base.css` → `card-row.css` → `card-grid.css` →
  `profile.css`. Consume CSS variables; literal colours live only in
  `vendor/tokens.css`, the `@media print` blocks, the white `.figure-frame`
  sheet in `vendor/base.css`, and the white `.paper-card__media` container in
  `vendor/card-row.css`. `profile.css` defines no literal colour outside its
  `@media print` block.
- Font weights are limited to `400`, `500`, `600`, `700`; transitions use `var(--motion-fast)` and respect `prefers-reduced-motion`.
- No external fonts, icon libraries, CDNs or analytics; icons and the favicon
  are inline SVG. The header brand mark is the vendor's inverted solid
  `.brand-mark` seal holding `brandMarkSvg()` (shared geometry plus the
  `.brand-mark__dot` accent), and `FAVICON_DATA_URI` in
  `src/templates/icons.mjs` mirrors the same `Z.` tile for the browser tab,
  auto-inverting with `prefers-color-scheme` (ink tile in Light, paper tile in
  Dark) from the shared geometry constants. Keep `<meta name="theme-color">`
  before the synchronous theme boot script (`src/js/vendor/theme-boot.js`,
  inlined into each document) and before every stylesheet. Theme preference
  is stored under
  `localStorage['folio.theme']` (cycle `system` → `light` → `dark` →
  `system`, default `system`); the boot script and vendor `src/js/vendor/theme.js`
  parse it alike. The toggle keeps `[data-theme-toggle]`, `[data-theme-icon]`
  and `data-label-system|light|dark`; the back-to-top button uses
  `data-to-top`; the mobile menu button uses `[data-nav-toggle]` with
  `data-nav-icon="open|close"`, `aria-controls="mobile-nav"` and
  `data-label-open|close`; language links use `[data-lang-toggle]` with
  `data-target-base`. Language is URL state only: `/` and `/zh/` never
  redirect, and the language script never stores a language preference.
- The vendor `base.css` enables native same-site cross-document View
  Transitions with opacity-only transitions and a reduced-motion fallback;
  `theme.js` softens only user-clicked palette changes when supported, while
  `language.js` uses a one-time `sessionStorage['folio.langScroll']` entry to
  restore scroll position when switching without a hash. `renderHead` appends
  a `<script type="speculationrules">` as the last `<head>` element on both
  homepages only: a moderate same-origin page prefetch that excludes `/assets/*`,
  `/images/*`, `/*.pdf` and `[download]`. Keep that conservative policy out of
  the 404 document.
- At `760px` and below the inline `.primary-nav` is hidden and `renderHeader`
  shows the `.nav-toggle` (`☰`) button plus the `#mobile-nav.mobile-nav` panel
  reusing the same section links; the panel is a direct child of
  `.site-header` after `.header-inner`, starts `hidden`, and is driven by
  vendor `nav.js` (`defer`): link click, outside click, `Escape` (focus back
  to the button) and widening past `760px` close it. The button shows
  `nav_open` / `nav_close` from `ui.en` / `ui.zh`; the panel reuses
  `ui.primary_nav_label`. Without JavaScript both controls stay hidden via
  the inline `<noscript>` style.
- Vendor `to-top.js` measures how much of `.site-footer` is visible and writes
  `--to-top-lift` on each `[data-to-top]` control, so `base.css` docks the
  button above the footer instead of reserving footer padding; it re-measures
  on scroll, resize and pageshow.

## Asset Cache Busting

- Every CSS/JS reference in built HTML carries `?v=<hash>`: `scripts/build.mjs`
  reads each file in `FIXED_ASSETS` before rendering, takes the first 8 hex
  digits of the SHA-256 of its UTF-8 content, and hands the map to `assetUrl()`
  in `src/templates/chrome.mjs`. A missing or malformed version throws instead
  of emitting an unversioned URL.
- `FIXED_ASSETS` has ten built entries: the five stylesheets (`vendor/`
  tokens, base, card-row, card-grid plus `profile.css`) and five scripts
  (`vendor/` theme, nav, to-top, language plus `news.js`), each written to
  `dist/assets/{css,js}/` under the same file name. The vendor `theme-boot.js`
  is inlined into the HTML instead of emitted: `build.mjs` reads it from
  `src/js/vendor/theme-boot.js` and refuses blank content or a closing
  `</script>` tag.
- Versions depend on content only (no timestamps or randomness): unchanged
  builds stay byte-identical, a changed stylesheet or script gets a new URL,
  and `public/images/*` URLs are not versioned. Adding or renaming a CSS/JS
  asset means updating `FIXED_ASSETS` and every template reference; never
  write a bare `/assets/...` URL.

## Protected Files and Git Workflow

- Do not modify `LICENSE`, `.github/FUNDING.yml`, `dist/` or `node_modules/`.
  Do not add runtime dependencies beyond the pinned `js-yaml`; upgrading the
  lockfile is a deliberate migration. `.github/workflows/pages.yml` is the
  only Pages deployment workflow: it runs on push, manual dispatch and the
  daily `0 2 * * *` schedule, restoring and saving the project stats cache around
  the fetch before the build;
  `.cache/` is an ignored local stats cache and never a committed artifact.
  `.github/workflows/folio-sync.yml` only
  syncs `folio-design` on dispatch, runs `npm run check && npm run build` and
  opens (never merges) a pull request on `chore/sync-folio-design`.
- Check `git status --short --branch` before editing and never revert or overwrite unrelated user changes.
- Leave changes unstaged unless the user asks otherwise. Agents do not commit
  or push on their own. When a commit is requested, use
  `<type>: <imperative summary>` in English with `add`, `update`, `fix`,
  `docs`, `style`, `build`, `chore` or `remove`, e.g. `add: ICASSP 2027 publication`.
