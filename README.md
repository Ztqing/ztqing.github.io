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
# then open http://127.0.0.1:8000/ (English) or /zh/ (Chinese)
```

The preview server is a convenience only; the site itself has no Python
dependency. No web fonts, icon libraries, CDNs, analytics or external scripts
are requested.

## What gets built

A default build writes 18 files:

| Output | Purpose |
| --- | --- |
| `index.html`, `zh/index.html` | Complete English and Chinese pages rendered by the same templates. |
| `assets/css/{tokens,base,profile}.css` | Design tokens, the shared Ztqing4Sci base layer, and personal-homepage layout. |
| `assets/js/{theme,language,news}.js` | Deferred progressive enhancements (theme cycle, language preference, foldable news). |
| `images/…` | Every file from `public/images/` copied byte-for-byte (avatar, publication figure, icon fallbacks, web manifest). |
| `sitemap.xml`, `robots.txt` | Both language routes with `hreflang` alternates; robots points at the sitemap. |

The inline Zero-FOUC theme boot script (`src/js/theme-boot.js`) is embedded in
each document's `<head>`; it is not emitted as a separate file.

## Repository layout

| Path | Role |
| --- | --- |
| `data/` | The only place content is edited: eight YAML files (`site`, `sections`, `news`, `projects`, `publications`, `honors`, `competitions`, `education`). |
| `public/images/` | Static images and the web manifest; copied as-is into `dist/images/`. |
| `src/templates/` | Pure ESM render modules: escaping/rich text, inline SVG icons and favicon, head/header/footer chrome, section renderers, full page. |
| `src/css/` | `tokens.css` and `base.css` shared with the Ztqing4Sci organisation site, plus `profile.css` for personal-homepage layout. |
| `src/js/` | Native browser scripts and the inline theme boot snippet. |
| `scripts/build.mjs` | Validate, compute visible sections, render both pages and assets in memory, then replace `dist/`. |
| `scripts/check-data.mjs`, `scripts/lib/data.mjs` | Data contract CLI and the shared loader/validator/visibility rules used by both commands. |
| `.github/workflows/pages.yml` | Node 22 build and GitHub Pages deployment. |
| `AGENTS.md`, `CONTENT.md`, `docs/README-zh.md` | Agent guidance, data contracts and update recipes, Chinese maintenance guide. |

`dist/` and `node_modules/` are generated and ignored by git.

## Design

The visual system strictly follows the global `folio-design` skill for a
personal homepage (880px single column) and is pixel-aligned with the
Ztqing4Sci organisation site:

- **Shared foundation.** Light/Dark semantic tokens, typography, radii, the
  150ms eased motion, the sticky 1080px header, the two ghost header controls,
  buttons, tags, the paper-card shell, the white research-figure frame and the
  footer come from the same CSS used by Ztqing4Sci. `src/css/base.css` is a
  byte-for-byte copy of its `shared/base.css`; `tokens.css` only adds
  `--page-width: 880px`.
- **Sticky header.** Brand name and inline section anchors on the left (only
  enabled, non-empty sections; anchors collapse below 960px), a single
  language link (`中文` / `EN`) and a single three-state theme button on the
  right. Anchor targets keep `scroll-margin-top: 5rem`.
- **Hero.** Name, affiliation and location, intro, Email / GitHub /
  Ztqing4Sci links on the left; a 120×120 avatar with a 14px radius and 1px
  border on the right (stacked and centred on small screens).
- **News.** Monospace tabular date column beside one-line entries, first five
  visible by default with a Show all / Show less toggle; without JavaScript
  all entries stay visible and the toggle stays hidden.
- **Projects.** Two-column card grid (one column on mobile) rendered only when
  `data/projects.yml` is non-empty and enabled. It ships empty and hidden.
- **Publications.** Horizontal cards with the figure on the left and text on
  the right (stacked on mobile). A figure sits on a pure white sheet with a
  14px mat that dims as a whole in Dark mode. The image and title link to the
  project page; a venue capsule, neutral rank tag, bold author name and pill
  buttons (ink Project button, outlined Paper / Code) follow the shared paper
  styles.
- **Honors, Competitions, Education.** One timeline component with the same
  fixed-width monospace date column.
- **Theme.** System → Light → Dark cycles on one button, persisted in
  `localStorage['ztqing.theme']` and applied by a synchronous head script
  before any CSS, so there is no flash of the wrong theme. The address-bar
  `theme-color` follows the resolved theme.
- **Language.** Two static routes; the single language link keeps the current
  `#hash` and remembers the chosen language in `localStorage['ztqing.lang']`.
  A visitor with a stored Chinese preference who opens the root `/` is
  redirected to `/zh/` with the hash preserved; `/zh/` never redirects back,
  so there is no loop. Without JavaScript the link simply opens the other
  language's home page.
- **Footer, favicon, print.** Minimal footer with copyright, Ztqing4Sci,
  GitHub and Back to top. The inline SVG favicon is identical to the
  organisation site. Print styles force white paper and black ink in either
  theme, hide controls and unfold every news item.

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
non-https links, misplaced `**bold**` markers, raw HTML and Emoji all fail
with the file, field path and reason.

## Acknowledgements

The design language comes from the `folio-design` skill and the shared visual
layer of the [Ztqing4Sci organisation site](https://ztqing4sci.github.io/)
(tokens, base styles, three-state theme pattern and paper action metrics),
which this homepage reuses so the two sites stay visually consistent.

For history: earlier revisions of this homepage were generated by a Jekyll
theme derived from [AcadHomepage](https://github.com/RayeRen/acad-homepage.github.io),
[minimal-mistakes](https://github.com/mmistakes/minimal-mistakes) and
[academicpages](https://github.com/academicpages/academicpages.github.io).
That Ruby-based stack and its templates have been removed. The upstream MIT
license text is retained in [LICENSE](./LICENSE).
