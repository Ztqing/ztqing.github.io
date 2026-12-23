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
```

`npm run build` exits non-zero without touching `dist/` when validation or
rendering fails. A successful build writes static HTML for `/`, `/zh/` and
`/404.html`; `sitemap.xml`; `robots.txt`; content-hashed CSS/JS assets under
`/assets/...` (built HTML references each with a content-derived `?v=<hash>`);
and the files copied from `public/` to `dist/`, including `public/images/` in
`dist/images/`. Repeated builds of unchanged sources are byte-identical.

Preview the built site locally by serving `dist/` as the site root:

```bash
python3 -m http.server 8000 --directory dist
# then open http://127.0.0.1:8000/, /zh/ or /404.html
```

The preview server is a convenience only; the site itself has no Python
dependency.

## Repository Layout

| Path | Responsibility |
| --- | --- |
| `data/` | All editable content: eight YAML files (`site`, `sections`, `news`, `projects`, `publications`, `honors`, `competitions`, `education`). |
| `public/images/` | Avatar, publication figures, app icons and `site.webmanifest`; copied byte-for-byte to `dist/images/`. |
| `src/templates/` | Pure ESM render functions: HTML escaping and rich text, inline SVG icons, shared document chrome, section renderers, the page and the standalone `404.html`. |
| `src/css/`, `src/js/` | Local Folio tokens, base and layout styles; native scripts for the theme toggle, language links, foldable news and back-to-top. |
| `scripts/` | `check-data.mjs` (validation CLI), `build.mjs` (static build) and `lib/data.mjs` (shared loader, contracts and visibility rules). |
| `.github/workflows/pages.yml` | Node 22 CI build and GitHub Pages deployment. |
| `dist/`, `node_modules/` | Generated and ignored. Never edit `dist/` by hand. |

## Design

The visual system follows `folio-design` v1.1.1: Light / Dark / System themes,
neutral semantic tokens, restrained colour and motion, and one 960px column
shared by the sticky header, main content and footer. `src/css/tokens.css` is
the single source of truth for the tokens; `base.css` and `profile.css` build
the local layout on top of it. `dist/404.html` is a standalone bilingual page
with `noindex` and root-absolute assets.

## Deploy

Pushing to `main` or manually running `.github/workflows/pages.yml` installs
dependencies on Node 22, runs the check and build, then uploads `dist/` and
deploys it to GitHub Pages. In the repository settings, **Settings → Pages →
Build and deployment → Source** must be **GitHub Actions**.

## Content and Contributing

Edit content only in `data/*.yml` (plus `public/images/` for figures and the
avatar), and run `npm run check && npm run build` after every change. YAML
templates for the common updates live in [CONTENT.md](./CONTENT.md); hard
constraints for coding agents live in [AGENTS.md](./AGENTS.md).
