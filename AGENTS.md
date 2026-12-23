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
- The 404 document (`src/templates/not-found.mjs`) is separate: it inlines
  the synchronous `theme-boot.js` script and loads only `theme.js` as an
  external script; every `/assets/...` CSS/JS path is root-absolute and
  content-versioned (`?v=<hash>`). It carries `noindex`, no
  canonical/hreflang/OG metadata, is excluded from `sitemap.xml`, and its
  home buttons use `ui.en.not_found_home` and `ui.zh.not_found_home`.

## Commands

Requires Node.js 20 or newer and npm.

```bash
npm ci              # install the single runtime dependency (js-yaml)
npm run check       # validate data/*.yml contracts
npm run build       # validate again, then render the site into dist/
```

`npm run build` exits non-zero and leaves `dist/` untouched when validation or rendering fails. A successful build writes static HTML for `/`, `/zh/` and `/404.html`; `sitemap.xml`; `robots.txt`; content-hashed CSS/JS assets under `/assets/...` (built HTML references each with a content-derived `?v=<hash>`); and copied `public/` files, including `public/images/` in `dist/images/`. Repeated builds of unchanged sources are byte-identical; never edit `dist/` by hand.

## Folio Design

- All visual work follows `folio-design` v1.1.1 and keeps the shared visual language with the Ztqing4Sci organisation site; do not invent new colours, type scales or components.
- `src/css/tokens.css` is the single source of truth for colours, radii,
  typography and layout widths. `base.css` is the local Folio base layer;
  `profile.css` adds the personal-homepage layout, component, responsive, print
  and 404-page rules. Consume CSS variables; in the stylesheets, literal colours
  live only in `src/css/tokens.css`, the `@media print` block, the white
  `.figure-frame` sheet in `src/css/base.css`, and the full-column white
  `.paper-card__media` container in `src/css/profile.css`.
- Font weights are limited to `400`, `500`, `600`, `700`; transitions use `var(--motion-fast)` and respect `prefers-reduced-motion`.
- No external fonts, icon libraries, CDNs or analytics; icons and the favicon
  are inline SVG. Keep `<meta name="theme-color">` before the synchronous theme
  boot script and before every stylesheet, and keep the boot script and
  `src/js/theme.js` parsing alike. Language is URL state only: `/` and `/zh/`
  never redirect, and the language script never touches storage.

## Asset Cache Busting

- Every CSS/JS reference in built HTML carries `?v=<hash>`: `scripts/build.mjs`
  reads each file in `FIXED_ASSETS` before rendering, takes the first 8 hex
  digits of the SHA-256 of its UTF-8 content, and hands the map to `assetUrl()`
  in `src/templates/chrome.mjs`. A missing or malformed version throws instead
  of emitting an unversioned URL.
- Versions depend on content only (no timestamps or randomness): unchanged
  builds stay byte-identical, a changed stylesheet or script gets a new URL,
  and `public/images/*` URLs are not versioned. Adding or renaming a CSS/JS
  asset means updating `FIXED_ASSETS` and every template reference; never
  write a bare `/assets/...` URL.

## Protected Files and Git Workflow

- Do not modify `LICENSE`, `.github/FUNDING.yml`, `dist/` or `node_modules/`.
  Do not add runtime dependencies beyond the pinned `js-yaml`; upgrading the
  lockfile is a deliberate migration. `.github/workflows/pages.yml` is the
  only Pages workflow.
- Check `git status --short --branch` before editing and never revert or overwrite unrelated user changes.
- Leave changes unstaged unless the user asks otherwise. Agents do not commit
  or push on their own. When a commit is requested, use
  `<type>: <imperative summary>` in English with `add`, `update`, `fix`,
  `docs`, `style`, `build`, `chore` or `remove`, e.g. `add: ICASSP 2027 publication`.
