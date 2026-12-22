# Tongqing Zhu — Homepage

A bilingual personal academic homepage for Tongqing Zhu, built as a pure Node
static site and published with GitHub Pages. The English page is served at `/`
and the Chinese page at `/zh/`. Every piece of content lives in `data/*.yml`;
the build renders complete static HTML, so the pages are fully readable without
JavaScript.

- Maintenance guide for content editors: [CONTENT.md](./CONTENT.md)
- Guidance for AI coding agents: [AGENTS.md](./AGENTS.md)
- Chinese edition of this guide: [docs/README-zh.md](./docs/README-zh.md)

## Quick start

Requirements: Node.js 20 or newer and npm. The only runtime dependency is
`js-yaml`, pinned by `package-lock.json`.

```bash
npm ci                            # install dependencies from the lockfile
node scripts/check-data.mjs       # validate data/*.yml (npm run check)
node scripts/build.mjs            # render the site into dist/ (npm run build)
```

`node scripts/build.mjs` validates the data again before rendering. On any
validation or render error it exits non-zero and leaves the previous `dist/`
untouched; repeated builds of the same input produce byte-identical files.

To preview, serve `dist/` as the site root with any static file server. For
example:

```bash
python3 -m http.server 8000 --directory dist
# then open http://127.0.0.1:8000/ (English), /zh/ (Chinese) or /404.html
```

The preview server is a convenience only; the site itself has no Python
dependency. No web fonts, icon libraries, CDNs, analytics or external scripts
are requested.

## What gets built

A default build writes 18 files:

| Output | Purpose |
| --- | --- |
| `index.html`, `zh/index.html`, `404.html` | Complete English and Chinese pages rendered by the same templates, plus a single-file bilingual 404 document (`noindex`, root-absolute assets, works under any missing path). |
| `assets/css/{tokens,base,profile}.css` | Folio design tokens, the local Folio base layer, and personal-homepage layout including the 404 styles. |
| `assets/js/{theme,language,news,to-top}.js` | Deferred progressive enhancements (theme cycle, language hash sync, foldable news, back-to-top button). |
| `images/…` | Every file from `public/images/` copied byte-for-byte (avatar, publication figure, app icons, web manifest). |
| `sitemap.xml`, `robots.txt` | Both language routes with `hreflang` alternates (the 404 is not listed); robots points at the sitemap. |

The inline Zero-FOUC theme boot script (`src/js/theme-boot.js`) is embedded in
each document's `<head>`; it is not emitted as a separate file. The 404
document loads only `theme.js`; the other scripts are referenced only by the
two language pages. The build still writes 18 files in total: two old favicon
PNGs were removed while `404.html` and `to-top.js` were added.

Every CSS/JS URL in the generated HTML is cache-busted with `?v=<hash>`:
`scripts/build.mjs` hashes each file in `FIXED_ASSETS` with SHA-256 (UTF-8)
and keeps the first 8 hex digits, so all seven stylesheet/script references
on the language pages and the four on the 404 page (`tokens.css`, `base.css`,
`profile.css`, `theme.js`) change whenever their content changes. There is
no timestamp or randomness, so repeating a build on unchanged sources still
produces byte-identical output.

## Repository layout

| Path | Role |
| --- | --- |
| `data/` | The only place content is edited: eight YAML files (`site`, `sections`, `news`, `projects`, `publications`, `honors`, `competitions`, `education`). |
| `public/images/` | Static images and the web manifest; copied as-is into `dist/images/`. |
| `src/templates/` | Pure ESM render modules: escaping and the shared rich-text parser/renderer, inline SVG icons and favicon data URI, head/header/footer chrome (`renderThemeToggle`, `renderToTop`, `localizedOrgUrl`, `assetUrl` for versioned CSS/JS URLs), section renderers (neutral News text with the optional `.news-ref-link` icon, all whitelisted link buttons, `.timeline--range` for Education), the full page and the separate 404 document (`not-found.mjs`, also versioned). |
| `src/css/` | `tokens.css` and `base.css` (the local Folio base layer) plus `profile.css` for personal-homepage layout, the back-to-top button and 404 styles. The CSS shares the Folio visual language with the Ztqing4Sci site but is no longer a byte-for-byte copy of it. |
| `src/js/` | Native browser scripts (`theme`, `language`, `news`, `to-top`) and the inline theme boot snippet. |
| `scripts/build.mjs` | Validate, compute visible sections, render both pages, the 404 document and assets in memory, then replace `dist/`. |
| `scripts/check-data.mjs`, `scripts/lib/data.mjs` | Data contract CLI and the shared loader/validator/visibility rules used by both commands. |
| `.github/workflows/pages.yml` | Node 22 build and GitHub Pages deployment. |
| `AGENTS.md`, `CONTENT.md`, `docs/README-zh.md` | Agent guidance, data contracts and update recipes, Chinese maintenance guide. |

`dist/` and `node_modules/` are generated and ignored by git.

## Design

The visual system follows the Folio Design v1.1 values for a personal
homepage: one 960px column shared by the sticky header, main content and
footer, with a local copy of the Folio tokens and base layer that shares the
visual language of the Ztqing4Sci organisation site:

- **Foundation.** Light/Dark semantic tokens, typography, radii, the 150ms
  eased motion, the two ghost header controls, the paper-card shell, the
  white research-figure frame and the footer live in `src/css/base.css`.
  `tokens.css` is headed "Folio Design Tokens" and sets both
  `--layout-width` and `--page-width` to `960px`. The stylesheets are
  maintained locally in this repository (`base.css` is no longer a
  byte-for-byte copy of the organisation site's `shared/base.css`).
- **Buttons and badges.** Every clickable button (`.btn`, `.news-toggle`,
  `.theme-toggle`, `.lang-toggle`, `.to-top`) uses the 8px `--radius-sm`
  radius; the old pill override on paper action buttons is gone. The three
  venue badges (`.paper-venue`, `.venue-tag`, `.tag`) share the metrics
  `0.75rem / line-height 1.4 / padding 0.2rem 0.6rem` with pill radii, so
  `ICASSP 2026` and `CCF-B` sit on the same line box and baseline.
- **Sticky header.** Brand name and inline section anchors on the left (only
  enabled, non-empty sections except `about` — the brand is the way back to
  the top; anchors collapse below 960px), a single language link (`中` / `EN`)
  and a single three-state theme button on the right. The language control
  keeps the full hint in `title` / `aria-label` and uses `min-width: 2.25rem`
  with centred text so switching never shifts the header buttons. Sections
  may override their navigation label with paired `nav_en` / `nav_zh`
  (`honors` shows `Honors` / `荣誉`); headings keep `title_en` / `title_zh`.
  Section targets keep `scroll-margin-top: 5rem`; card titles and timeline
  entries carry the same offset.
- **Hero.** Name, affiliation and location, intro, and quick links in the
  fixed order Email / GitHub / optional Google Scholar / ORCID / CV /
  Ztqing4Sci on the right of a 156×156 avatar (`fetchpriority="high"`) with a
  16px radius and 1px border; `.hero-inner` uses a `2.25rem` gap, and at
  640px and below the avatar stacks above the full-width, centred text
  (`1.5rem` gap). The three academic links render only when the corresponding
  `profile.scholar` / `orcid` / `cv` value is set. Chinese large headings use
  `letter-spacing: -0.01em`.
- **News.** Monospace tabular date column beside one-line entries, first five
  visible by default with a Show all / Show less toggle; without JavaScript
  all entries stay visible and the toggle stays hidden. News sentences are
  never wrapped in a link: the body always keeps the neutral
  `var(--text-body)` colour and may use `**bold**` plus inline `[text](url)`
  links whether or not the entry has a `ref` (`ref` remains cross-file
  validation metadata). When a `ref` points at a publication with
  `links.project` / `links.paper` or a project with `links.repo` /
  `links.homepage`, one quiet external-link icon is appended after the
  sentence: `var(--text-muted)` by default, `var(--text)` on hover, opening
  the external page in a new tab with the target's `title` / `name` as its
  accessible name. Honors, competitions and targets without those links get
  no link and no icon. The toggle aligns with the News text column
  (`calc(var(--timeline-date-width) + 1rem)`, zero left padding) and returns
  to the container edge at ≤600px.
- **Projects.** Two-column card grid (one column on mobile) rendered only when
  `data/projects.yml` is non-empty and enabled. It ships empty and hidden.
  Project ids join the global id namespace of publications, honors and
  competitions. `links` accepts seven keys and every non-empty one renders a
  button in the order `repo` (primary, ink) → `docs` → `demo` → `homepage` →
  `releases` → `npm` → `pypi` (secondary, outlined, with the external-link
  icon), labelled by the matching `project_*` UI keys.
- **Publications.** Horizontal cards with the figure on the left and text on
  the right (stacked on mobile). A figure sits on a pure white sheet with a
  14px mat that dims as a whole in Dark mode and loads with `loading="lazy"`.
  The image and title link to `links.project`, falling back to `links.paper`.
  The "All on Ztqing4Sci" row-end link follows the page language like the
  hero and footer (`https://ztqing4sci.github.io/` on `/`,
  `…/zh/` on `/zh/`).
  The short venue badge and rank tag are baseline-aligned; the full
  `venue_full` value stays required in data but is not rendered. The owner's
  author entry is bolded when its normalized name (trailing `*`/`†` and
  bracketed notes stripped) matches `profile.name_en` or `profile.name_zh`.
  Every non-empty `links` key renders a button in the order `project`
  (primary, ink, arrow) → `paper` → `code` → `arxiv` → `pdf` → `dataset` →
  `slides` → `video` (secondary, outlined, external-link icon), labelled by
  the matching `publication_*` UI keys; all keep the 8px radius.
- **Honors, Competitions, Education.** One timeline component with the same
  monospace date column above 600px. Its default width is `5.5rem` (sized
  for `YYYY.MM` in News, Honors and Competitions); only Education's list
  carries `.timeline--range`, widening its own column to `10.5rem` for date
  ranges such as `2019.09 - 2023.06`. At 600px and below each entry becomes
  a single column with the date above full-width text. Honors and
  competitions items carry `id="entry-${id}"` as stable deep-link anchors
  (the `entry-` prefix avoids collisions with section ids); News no longer
  links to them.
- **Theme.** System → Light → Dark cycles on one button, persisted in
  `localStorage['ztqing.theme']` and applied by a synchronous head script
  before any CSS, so there is no flash of the wrong theme. The address-bar
  `theme-color` follows the resolved theme.
- **Language.** Two static routes and the URL is the only state: `/` is
  always English, `/zh/` is always Chinese, and nothing is redirected. The
  single language link keeps the current `#hash`; the script never reads or
  writes language storage. Without JavaScript the link simply opens the other
  language's home page. The language link reads `中` on `/` and `EN` on
  `/zh/`. The Chinese hero, footer and Publications "All on Ztqing4Sci"
  organisation links all point at `https://ztqing4sci.github.io/zh/`.
- **Back to top and 404.** `to-top.js` reveals the hidden `.to-top` button
  after `scrollY > 320`, scrolls smoothly (instantly under reduced motion)
  and never touches the hash or history; the footer reserves space for it
  below 1088px and print hides it. `dist/404.html` is a bilingual Folio
  page with root `/` and `/zh/` entry buttons, working theme toggle,
  `noindex`, no canonical/hreflang/Open Graph tags, and is excluded from the
  sitemap; it loads only `theme.js`, and its stylesheet/script URLs carry
  the same `?v=<hash>` versions as the language pages (the `/zh/` entry is
  labelled `中`).
- **SEO, footer, favicon, print.** `og:image` and `twitter:image` point at
  the absolute avatar URL (`https://ztqing.github.io/images/avatar.jpg`)
  with `twitter:card=summary`. The footer holds copyright, Ztqing4Sci,
  GitHub and Back to top. The favicon is an inline SVG data URI; the unused
  16×16/32×32 PNGs were removed. Print styles force white paper and black ink
  in either theme, hide controls (including `.to-top`) and unfold every news
  item.

## Deploy

Pushes to `main` (and manual dispatches) run
[`.github/workflows/pages.yml`](./.github/workflows/pages.yml):

1. Check out the repository and install Node.js 22 with npm caching.
2. `npm ci`, then `node scripts/check-data.mjs`, then `node scripts/build.mjs`.
3. Configure Pages and upload `./dist` with `actions/upload-pages-artifact@v3`.
4. Deploy with `actions/deploy-pages@v4` to the `github-pages` environment.

The workflow requests `contents: read`, `pages: write` and `id-token: write`,
and uses the `pages` concurrency group with `cancel-in-progress: false` so an
in-progress production deployment is never cancelled.

**One-time repository setting:** in GitHub, open **Settings → Pages → Build
and deployment → Source** and choose **GitHub Actions**. If the source is
still set to a branch, the workflow will not publish the site. The site goes
live at <https://ztqing.github.io> after the first successful workflow run on
`main`.

## Content maintenance

All editable content is in `data/*.yml`: profile and UI copy in `site.yml`,
the section registry and switches in `sections.yml`, and one file per content
list. Adding a publication, news item, project, honor, competition or
education entry never requires touching a template. See
[CONTENT.md](./CONTENT.md) for the field contracts and step-by-step recipes.
After any edit run:

```bash
node scripts/check-data.mjs
node scripts/build.mjs
```

The validator is strict: unknown keys, missing translations, unquoted dates,
non-https structured links, misplaced `**bold**` markers, malformed, nested
or non-whitelisted inline links (`http(s)`, `mailto:` and `#anchor` only),
raw HTML and Emoji all fail with the file, field path and reason. News text
may use inline links with or without `ref`. Exactly 39 bilingual UI keys are
required in `data/site.yml`; in `data/sections.yml`, optional `nav_en` /
`nav_zh` labels must be given as a pair (currently `honors`: `Honors` /
`荣誉`).

## Acknowledgements

The design language comes from the `folio-design` skill and takes its cues
from the visual layer of the [Ztqing4Sci organisation site](https://ztqing4sci.github.io/)
(tokens, base styles, three-state theme pattern and paper card styling).
This homepage keeps its own local copy of those styles, tuned to the Folio
v1.1 values described above.

For history: earlier revisions of this homepage were generated by a Jekyll
theme derived from [AcadHomepage](https://github.com/RayeRen/acad-homepage.github.io),
[minimal-mistakes](https://github.com/mmistakes/minimal-mistakes) and
[academicpages](https://github.com/academicpages/academicpages.github.io).
That Ruby-based stack and its templates have been removed. The upstream MIT
license text is retained in [LICENSE](./LICENSE).
