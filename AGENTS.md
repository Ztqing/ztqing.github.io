# AGENTS.md

Guidance for AI coding agents working in this repository.

## Project Overview

This repository hosts Tongqing Zhu's bilingual personal academic homepage,
served at <https://ztqing.github.io>. It is a pure Node static site: `data/*.yml`
holds every piece of content, plain ESM modules in `src/templates/` render
complete English (`/`) and Chinese (`/zh/`) HTML documents plus a bilingual
404 document, and `scripts/build.mjs` writes the deployable site to `dist/`.

## Design System (strict)

The UI follows the Folio Design v1.1 values for a personal homepage: one
960px column shared by the sticky header, main content and footer. This
repository keeps its own local copy of the Folio tokens and base layer and
shares the visual language with the Ztqing4Sci organisation site
(`../ztqing4sci.github.io`); the two stylesheets are no longer byte-for-byte
identical, so change this site's copy directly rather than re-copying it.

- `src/css/tokens.css` (headed "Folio Design Tokens") is the single source of
  truth for Light/Dark semantic colours, radii, typography, layout widths and
  `--motion-fast: 150ms ease`. Both `--layout-width` and `--page-width` are
  `960px`; `--paper-width` stays `840px`.
- `src/css/base.css` is the local Folio base layer: reset, sticky header,
  brand, ghost language/theme buttons, `.btn`, `.venue-tag`, `.paper-card`
  shell, `.figure-frame` (white research-figure sheet, Dark filter on the
  container) and footer. Every button uses `border-radius: var(--radius-sm)`
  (8px). The `.venue-tag` metrics are `font-size: 0.75rem`,
  `line-height: 1.4`, `padding: 0.2rem 0.6rem`.
- `src/css/profile.css` only adds the personal-homepage layout: 960px column,
  inline section anchors, hero, foldable news, project grid, horizontal
  publication card, unified timeline, `.to-top`, 404 styles, responsive rules
  and print styles. `.paper-venue` and `.tag` use the same `0.75rem / 1.4 /
  0.2rem 0.6rem` metrics as `.venue-tag`, so the venue badge and rank tag sit
  on one line box; badges stay pill-shaped (`--radius-pill`), buttons stay
  8px (never override `.paper-card__actions .btn` back to a pill). The hero
  avatar is 156×156 with a 16px radius on the left; `.hero-inner` keeps a
  `2.25rem` gap (`1.5rem` in the single-column ≤640px layout). Chinese
  (`html[lang="zh-CN"]`) large headings (`.hero-name`, `.section-title`,
  `.paper-card__title`, `.project-card__title`) use `letter-spacing: -0.01em`;
  the English page keeps its original tracking.
  `.lang-toggle` has `min-width: 2.25rem` and is centred, so the `中` / `EN`
  labels never change the header button width.
- Timeline geometry: `--timeline-date-width` defaults to `5.5rem` for
  `YYYY.MM` dates (News, Honors, Competitions); only Education's list carries
  `.timeline--range` and widens its own column to `10.5rem` for date ranges.
  At ≤600px every timeline item becomes a single column with the date above
  the full-width text, and `.news-toggle` drops back to `margin-left: 0;
  padding-left: 0`. Above 600px `.news-toggle` is offset by
  `calc(var(--timeline-date-width) + 1rem)` with zero left padding so its
  label aligns with the News text column.
- Card titles and timeline entries carry `scroll-margin-top: 5rem` in
  `profile.css` so anchor jumps clear the sticky header.

Rules that must keep holding:

- Font weights are only `400`, `500`, `600`, `700`; transitions are only
  `var(--motion-fast)` colour/border/background/opacity transitions and are
  disabled under `prefers-reduced-motion: reduce`.
- Semantic colours come from CSS variables. Literal colours are allowed only
  inside the token files and the print block (plus the `.figure-frame` white
  sheet in `base.css`).
- No Emoji anywhere in data or templates. No external fonts, icon libraries,
  CDNs or analytics; icons and the favicon are inline SVG. The brand favicon
  stays an inline data URI; there are no favicon PNG fallbacks in
  `public/images/`.
- Never hard-code visible copy in templates or scripts. Every visible string
  lives in `data/site.yml` (`ui.en` / `ui.zh`, 39 required keys). The
  academic-link and 404 keys are `hero_scholar`, `hero_orcid`, `hero_cv`,
  `not_found_title`, `not_found_message`; the nine extended-link button
  labels are `publication_arxiv`, `publication_pdf`, `publication_dataset`,
  `publication_slides`, `publication_video`, `project_homepage`,
  `project_releases`, `project_npm`, `project_pypi`. The language control's
  short visible label is `中` (`ui.en.language_switch_text`) / `EN`
  (`ui.zh.language_switch_text`); `language_switch_label` keeps the full
  "Switch to Chinese" / "切换到英文" text for `title` and `aria-label`.
  `theme.js` reads `data-label-system|light|dark` from its button and `news.js`
  reads `data-label-expand|collapse`; both scripts are language-agnostic. The
  `.to-top` button reuses `back_to_top`; the 404 language links reuse
  `language_switch_text` (so the 404 `/zh/` entry shows `中`).
- `<meta name="theme-color">` stays before the synchronous theme boot script,
  which stays before every stylesheet. The only storage key is
  `ztqing.theme`; the inline boot script and `src/js/theme.js` must parse the
  same way. Language is URL state only: `language.js` never reads or writes
  `ztqing.lang`, never redirects `/` to `/zh/`, and only keeps the current
  `#hash` on the switching link.
- The homepage templates render a `.to-top` button (initially `hidden`) after
  the footer and load `/assets/js/to-top.js`; it appears when
  `scrollY > 320`, scrolls back to the top without touching the hash or
  history, and jumps instantly under `prefers-reduced-motion: reduce`. The
  404 document (`dist/404.html`) comes from the separate
  `src/templates/not-found.mjs`: root-absolute assets, `noindex`, no
  canonical/hreflang/OG metadata, excluded from `sitemap.xml`, and it loads
  only `theme.js` (no language/news/to-top scripts).
- Every CSS/JS reference in the built HTML is cache-busted with
  `?v=<hash>`: `scripts/build.mjs` reads every file in `FIXED_ASSETS`
  before rendering and takes the first 8 hex digits of the SHA-256 of its
  UTF-8 content (no timestamps, so unchanged builds stay byte-identical).
  `renderHead()` and `renderNotFound()` receive the `assetVersions` map via
  `assetUrl()`; all seven references on the language pages and all four on
  the 404 (`tokens.css`, `base.css`, `profile.css`, `theme.js`) carry the
  query. A missing or malformed version throws instead of emitting an
  unversioned URL. `public/images/*` URLs are not versioned.

## Common Commands

Requirements: Node.js 20 or newer and npm. There is no Ruby, Python, bundler
or site-generator dependency in the build.

```bash
npm ci                            # install the single runtime dependency (js-yaml) from package-lock.json
node scripts/check-data.mjs       # validate data/*.yml contracts (also: npm run check)
node scripts/build.mjs            # validate, render both pages + 404 and write dist/ (also: npm run build)
```

- `scripts/build.mjs` validates data first and exits non-zero without touching
  `dist/` when validation or rendering fails.
- `dist/` contains exactly 18 deployable static files by default: three HTML
  documents (`index.html`, `zh/index.html`, `404.html`), three CSS files, four
  deferred JS files (`theme.js`, `language.js`, `news.js`, `to-top.js`), six
  files under `/images/*` (avatar, one publication figure, two app icons,
  apple-touch icon and `site.webmanifest`), plus `sitemap.xml` and
  `robots.txt`. It is deterministic: repeated builds produce identical bytes.
  Every CSS/JS URL inside the HTML documents is `…?v=<8-hex-sha256-prefix>`
  (for example `/assets/css/profile.css?v=970fc944`), derived from the file
  content, so a changed stylesheet or script gets a new URL and the stale
  cached copy can no longer be served. `sitemap.xml` lists only `/` and
  `/zh/`.
- Preview by pointing any static file server at `dist/` (for example
  `python3 -m http.server 8000 --directory dist`, used only as a local preview
  convenience) and opening `http://127.0.0.1:8000/`, `/zh/` or `/404.html`.

## Repository Layout

| Path | Responsibility |
| --- | --- |
| `data/site.yml` | Profile, Ztqing4Sci entry, SEO metadata and all bilingual UI copy. |
| `data/sections.yml` | Ordered registry of the seven sections with `enabled` switches and optional paired `nav_en` / `nav_zh` navigation labels (currently on `honors`: Honors / 荣誉). |
| `data/news.yml`, `projects.yml`, `publications.yml`, `honors.yml`, `competitions.yml`, `education.yml` | The six content lists. |
| `src/templates/` | Pure render functions: `html.mjs` (escaping, shared `parseRichText` / `hasLinkAttempt`, rich-text renderer), `icons.mjs` (inline SVG icons + favicon data URI), `chrome.mjs` (head with OG/Twitter image and versioned asset URLs, header with about-less nav and optional nav labels, footer, `renderThemeToggle`, `renderToTop`, `localizedOrgUrl`, `assetUrl`), `sections.mjs` (hero 156 avatar, news with neutral body and optional `.news-ref-link` icon, projects/publications with all whitelisted link buttons, author normalization, timelines with stable `entry-${id}` ids and `.timeline--range`), `page.mjs` (`SITE_ORIGIN`, full document), `not-found.mjs` (single-file bilingual 404 document with versioned assets). |
| `src/css/` | `tokens.css`, `base.css` (local Folio base layer; same visual language as Ztqing4Sci, not byte-identical) and `profile.css`. |
| `src/js/` | `theme-boot.js` (inlined in `<head>` only), and the deferred browser scripts `theme.js`, `language.js`, `news.js`, `to-top.js`. |
| `public/images/` | Avatar, publication figure, app icons and `site.webmanifest`; copied byte-for-byte to `dist/images/`. The 16×16/32×32 favicon PNGs have been removed. |
| `scripts/build.mjs`, `scripts/check-data.mjs`, `scripts/lib/data.mjs` | Build pipeline, validation CLI, and the shared loader/validator/visibility rules. |
| `.github/workflows/pages.yml` | Node 22 CI build and GitHub Pages deployment. |
| `dist/`, `node_modules/` | Generated and ignored. Never edit `dist/` by hand. |

## Content Editing

- Content changes only touch `data/*.yml` and, for figures or the avatar,
  `public/images/`. Field contracts and recipes live in [CONTENT.md](./CONTENT.md).
- The eight files in `data/` are the only data files; unknown files, unknown
  keys, wrong types and missing required fields fail validation.
- Keep both languages (`*_en` / `*_zh`, `authors_en` / `authors_zh`,
  `meta.en` / `meta.zh`, `ui.en` / `ui.zh`) filled in together.
- Text is plain text in every field. Rich-text fields (`profile.intro_*`,
  news/honors/competitions/education `text_*`, projects/publications
  `summary_*`) allow paired `**bold**` and inline links `[text](url)`. A link
  URL must be an `https://` or `http://` URL, a `mailto:` address or an
  in-page `#anchor` (no relative paths, `javascript:`, `data:` etc.; no
  whitespace, control characters, parentheses, quotes, angle brackets or
  backticks). Bold and links never nest; malformed link attempts are errors.
  Every character is escaped by
  the renderer; http(s) links open a new tab with
  `rel="noopener noreferrer"`, `mailto:` and `#anchor` links stay in the
  same tab. Raw HTML is rejected. Leading/trailing plain brackets such as
  `[Draft]` stay ordinary text outside link syntax.
- News text is never wrapped in a link: the sentence always keeps the neutral
  `var(--text-body)` colour and may freely use `**bold**` and inline
  `[text](url)` links whether or not the entry has a `ref`. `ref` is
  cross-file metadata used by validation; at render time it adds one quiet
  `.news-ref-link` icon anchor after the sentence only when the target is a
  publication with `links.project` / `links.paper` or a project with
  `links.repo` / `links.homepage`. The icon is the inline `external` SVG,
  `aria-label` / `title` are the target `title` / `name`, it opens the
  external URL in a new tab with `rel="noopener noreferrer"`, uses
  `var(--text-muted)` by default and `var(--text)` on hover. Honors,
  competitions and targets without those external links get no link and no
  icon. The icon is a sibling of the rich-text output, never nested inside
  another `<a>`.
- No Emoji or `↗` in data. The bare `©` in the copyright string is the only
  allowed pictographic character; arrows are emitted by templates.
- Quote every date (`"2026.10"`) so YAML keeps it as a string. Timeline lists
  (news, honors, competitions, education) are ordered newest first; insert new
  entries at the top.
- Ids are kebab-case and globally unique across `publications.yml`,
  `projects.yml`, `honors.yml` and `competitions.yml`; `news.ref` must
  resolve to one of those four lists. `proj-2026-autonomous-region` is an
  honors entry, not a project. Honors and competitions entries still render
  with `id="entry-${id}"` on their `<li class="timeline-item">` as stable
  deep-link anchors, but News no longer targets them. A ref to a publication
  uses `links.project` → `links.paper`, a ref to a project uses `links.repo`
  → `links.homepage`; those external links do not depend on section
  visibility. All other cases (honors, competitions, publications/projects
  without an external main link, unknown refs) render the news sentence with
  no extra link or icon — no internal anchor is generated for News, so there
  are no dangling `#…` links.
- Structured external links are complete `https://…` URLs in link maps.
  `publications.links` accepts 8 keys (`project`, `paper`, `code`, `arxiv`,
  `pdf`, `dataset`, `slides`, `video`) and renders every non-empty one as a
  button in that order: `project` is the primary button, the other seven are
  secondary buttons with the external-link icon. `projects.links` accepts 7
  keys (`repo`, `docs`, `demo`, `homepage`, `releases`, `npm`, `pypi`) and
  renders every non-empty one in that order: `repo` is the primary button,
  the other six are secondary buttons. A news ref's external link uses only
  `project` → `paper` (publications) and `repo` → `homepage` (projects). Site
  images are `/images/…` paths that must exist under `public/images/`.
- In `publications.yml`, `venue_full` remains a required field but is not
  rendered; the short `venue` badge carries the venue. Publication figures
  use `loading="lazy"` with explicit width/height. Author entries are shown
  exactly as written; the owner's entry is bolded when a normalized form
  (repeatedly strip trailing `*` / `†` and one trailing half- or full-width
  bracketed note) equals `profile.name_en` or `profile.name_zh`
  (case-sensitive, exact). `Tongqing Zhu* (supervisor)` matches, `Ping Hu*
  (supervisor)` does not.
- `profile.scholar`, `profile.orcid` and `profile.cv` are optional `https://`
  URLs; when set they render icon links in the hero after Email/GitHub and
  before Ztqing4Sci. `data/site.yml` ships them unset. `org` has only `name`
  and the fixed root `url` (`https://ztqing4sci.github.io/`); the Chinese
  hero, footer and the Publications "All on Ztqing4Sci" `.section-more` link
  all derive `https://ztqing4sci.github.io/zh/` on Chinese pages (English
  pages use the root URL).
- The 404 document's copy comes from `ui.en`/`ui.zh` keys
  `not_found_title` and `not_found_message`; its root and `/zh/` entry
  labels reuse `language_switch_text` (so `/zh/` shows `中`); the `.to-top`
  button reuses `back_to_top`.
- The primary navigation omits `about` (the brand links back to the top).
  `data/sections.yml` may give a section an optional `nav_en` / `nav_zh`
  pair to shorten its navigation label; the two keys must either both be
  omitted or both be non-empty strings, while section headings keep
  `title_en` / `title_zh`. Currently `honors` uses `Honors` / `荣誉`.
- Empty lists or `enabled: false` hide a section and its navigation anchor
  automatically; `about` (the hero) depends only on `enabled`. `projects.yml`
  ships as `[]` with a commented template and is hidden until an entry is
  added.
- After any content edit run both commands and make sure they exit 0:

  ```bash
  node scripts/check-data.mjs
  node scripts/build.mjs
  ```

- Warnings (for example an enabled section whose list is empty) do not fail
  the check; errors do and name the file, field path and reason.

## Boundaries and Git Workflow

- Do not edit `dist/` or `node_modules/`; they are generated and ignored.
- Do not modify `.github/FUNDING.yml` or `LICENSE`.
- Do not add runtime dependencies beyond `js-yaml`. The lockfile fixes
  `js-yaml@5.6.1`; upgrading it is a deliberate migration. Dependabot tracks
  only `github-actions`.
- Check `git status --short --branch` before editing and never revert or
  overwrite unrelated user changes.
- Leave changes unstaged unless the user asks for a commit; agents do not
  commit or push on their own. Keep content changes focused and reviewable.
- Commit messages follow `<type>: <imperative summary>` in English, using
  `add`, `update`, `fix`, `docs`, `style`, `build`, `chore` or `remove`, for
  example `add: ICASSP 2026 publication link` or `build: deploy with Node 22`.
  Do not end the subject with a period or repeat the type as the first word.

## Deployment

- Pushing to `main` (or running the workflow manually) triggers
  `.github/workflows/pages.yml`: Node 22, `npm ci`, `node scripts/check-data.mjs`,
  `node scripts/build.mjs`, `actions/configure-pages@v5`,
  `actions/upload-pages-artifact@v3` with `path: ./dist`, then
  `actions/deploy-pages@v4` in the `github-pages` environment.
- Required repository setting: **Settings → Pages → Build and deployment →
  Source** must be **GitHub Actions**. If it still points at a branch, the
  workflow will not publish the new site.
- The workflow has `contents: read`, `pages: write`, `id-token: write` and a
  `pages` concurrency group with `cancel-in-progress: false`. Only `dist/` is
  uploaded; source files are never published.
- `.github/workflows/pages.yml` is the only Pages workflow. Update Actions
  versions deliberately and keep upload/deploy versions compatible.

## Memory and Worktrees

Project memory lives in `.workbuddy/memory/` (gitignored, never committed).
The main checkout holds the only real memory directory; a new worktree links
to it with `ln -s <main-checkout>/.workbuddy/memory .workbuddy/memory`.
