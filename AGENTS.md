# AGENTS.md

Guidance for AI coding agents working in this repository.

## Project Overview

This repository hosts Tongqing Zhu's bilingual personal academic homepage,
served at <https://ztqing.github.io>. It is a pure Node static site: `data/*.yml`
holds every piece of content, plain ESM modules in `src/templates/` render
complete English (`/`) and Chinese (`/zh/`) HTML documents, and
`scripts/build.mjs` writes the deployable site to `dist/`.

## Design System (strict)

The UI strictly follows the global `folio-design` skill (personal homepage,
880px single column). Shared visual language is pixel-identical to the
Ztqing4Sci organisation site (`../ztqing4sci.github.io`):

- `src/css/tokens.css` is the organisation site's `shared/tokens.css` plus one
  extra layout token, `--page-width: 880px`. Light/Dark semantic colours,
  radii, typography and `--motion-fast: 150ms ease` come from there.
- `src/css/base.css` is a byte-for-byte copy of the organisation site's
  `shared/base.css`: reset, sticky header, brand, ghost language/theme
  buttons, `.btn`, `.venue-tag`, `.paper-card` shell, `.figure-frame`
  (white research-figure sheet, Dark filter on the container) and footer.
  Do not restyle these rules in `profile.css`; when the shared layer changes
  upstream, copy it again and keep `base.css` identical.
- `src/css/profile.css` only adds the personal-homepage layout: 880px column,
  inline section anchors, hero, foldable news, project grid, horizontal
  publication card, unified timeline, responsive rules and print styles.
- Paper action pills and the `.paper-venue` capsule reuse the metrics from the
  organisation site's `shared/paper.css`.

Rules that must keep holding:

- Font weights are only `400`, `500`, `600`, `700`; transitions are only
  `var(--motion-fast)` colour/border/background/opacity transitions and are
  disabled under `prefers-reduced-motion: reduce`.
- Semantic colours come from CSS variables. Literal colours are allowed only
  inside the token files and the print block (plus the shared `.figure-frame`
  white sheet in `base.css`).
- No Emoji anywhere in data or templates. No external fonts, icon libraries,
  CDNs or analytics; icons and the favicon are inline SVG.
- Never hard-code visible copy in templates or scripts. Every visible string
  lives in `data/site.yml` (`ui.en` / `ui.zh`, 25 required keys). `theme.js`
  reads `data-label-system|light|dark` from its button and `news.js` reads
  `data-label-expand|collapse`; both scripts are language-agnostic.
- `<meta name="theme-color">` stays before the synchronous theme boot script,
  which stays before every stylesheet. Storage keys are `ztqing.theme` and
  `ztqing.lang`; the inline boot script and `src/js/theme.js` must parse the
  same way.

## Common Commands

Requirements: Node.js 20 or newer and npm. There is no Ruby, Python, bundler
or site-generator dependency in the build.

```bash
npm ci                            # install the single runtime dependency (js-yaml) from package-lock.json
node scripts/check-data.mjs       # validate data/*.yml contracts (also: npm run check)
node scripts/build.mjs            # validate, render both pages and write dist/ (also: npm run build)
```

- `scripts/build.mjs` validates data first and exits non-zero without touching
  `dist/` when validation or rendering fails.
- `dist/` contains exactly the deployable static files (two HTML documents,
  three CSS files, three JS files, `/images/*`, `sitemap.xml`, `robots.txt` by
  default) and is deterministic: repeated builds produce identical bytes.
- Preview by pointing any static file server at `dist/` (for example
  `python3 -m http.server 8000 --directory dist`, used only as a local preview
  convenience) and opening `http://127.0.0.1:8000/` or `/zh/`.

## Repository Layout

| Path | Responsibility |
| --- | --- |
| `data/site.yml` | Profile, Ztqing4Sci entry, SEO metadata and all bilingual UI copy. |
| `data/sections.yml` | Ordered registry of the seven sections with `enabled` switches. |
| `data/news.yml`, `projects.yml`, `publications.yml`, `honors.yml`, `competitions.yml`, `education.yml` | The six content lists. |
| `src/templates/` | Pure render functions: `html.mjs` (escaping, rich text), `icons.mjs` (inline SVG + favicon), `chrome.mjs` (head, header, footer), `sections.mjs`, `page.mjs` (`SITE_ORIGIN`, full document). |
| `src/css/` | `tokens.css`, `base.css` (shared with Ztqing4Sci) and `profile.css`. |
| `src/js/` | `theme-boot.js` (inlined in `<head>` only), `theme.js`, `language.js`, `news.js` (deferred browser scripts). |
| `public/images/` | Avatar, publication figures, favicon fallbacks and `site.webmanifest`; copied byte-for-byte to `dist/images/`. |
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
- Text is plain text. The only inline markup is paired `**bold**`, allowed
  only in `profile.intro_*`, news/honors/competitions/education `text_*`,
  projects `summary_*` and publications `summary_*`. Raw HTML is rejected.
- No Emoji or `↗` in data. The bare `©` in the copyright string is the only
  allowed pictographic character; arrows are emitted by templates.
- Quote every date (`"2026.10"`) so YAML keeps it as a string. Timeline lists
  (news, honors, competitions, education) are ordered newest first; insert new
  entries at the top.
- Ids are kebab-case and unique across `publications.yml`, `honors.yml` and
  `competitions.yml`; `news.ref` must resolve to one of them.
- External links are complete `https://…` URLs stored in structured fields,
  never Markdown links inside prose. Site images are `/images/…` paths that
  must exist under `public/images/`.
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
