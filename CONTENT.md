# CONTENT.md — Homepage Content Maintenance Guide

This repository publishes a single-page bilingual homepage (English at `/`,
Chinese at `/zh/`). **All editable content lives in `_data/*.yml`; templates
only render data.** After any content edit, run:

```bash
bash scripts/check-data   # validates the data contracts below (exit 0 = OK)
bash scripts/verify.sh    # builds HEAD vs working tree and diffs _site
```

For build commands, locale requirements and commit rules see `AGENTS.md`.

## Directory responsibilities

| Path | Role |
| --- | --- |
| `_data/` | **The only place content should be edited.** One YAML file per concern (see contracts below). |
| `_pages/about.md`, `_pages/about-zh.md` | Page shells: front matter only (permalinks, lang, navigation) plus the section include list. Body copy does not live here. |
| `_includes/sections/` | One partial per section id from `sections.yml`; each only calls a shared renderer. |
| `_includes/render/` | Shared renderers (`heading`, `timeline`, `publication-card`). |
| `_includes/icon.html` | Renders inline SVG icons from `_data/icons.yml` (`{% include icon.html name="github" %}`; add `fw=true` for fixed-width alignment). |
| `_sass/`, `assets/css/main.scss` | Theme styles. Site-specific rules live at the end of `main.scss`. |
| `assets/js/` | `masthead.js` (greedy navigation) and `language-switch.js` (no-reload EN/中文 switching). |
| `images/` | Avatar, favicons, publication figures (`images/publications/`). |
| `scripts/` | `check-data` (data contract checker) and `verify.sh` (render diff). |
| `docs/` | Maintenance documentation (this file's Chinese companion lives here). |

## General conventions

| Rule | Convention |
| --- | --- |
| G-1 Bilingual pairing | Every `xxx_en` field must have an `xxx_zh` twin and vice versa. The checker enforces this. |
| G-2 Date format | `YYYY.MM`; ranges as `YYYY.MM - YYYY.MM` or `YYYY.MM - Now` (Chinese: `YYYY.MM - 至今`). |
| G-3 Ordering | Newest first. Insert new entries at the **top** of the list. |
| G-4 Ids | kebab-case, `<type>-<year>-<slug>` (e.g. `honor-2026-national-scholarship`), globally unique. |
| G-5 Emoji | Reuse the emoji already used by the matching section (🏆 honors, 🎉 publications, 🏅 competitions, 🔥 news). |
| G-6 Markdown escaping | Inside YAML strings, escape table separators as `\|` and asterisks as `\*` where they are literal. |
| G-7 One change per commit | Keep content commits to a single kind of change so `verify.sh` output stays reviewable. |

## Data file contracts

### `sections.yml` — section registry

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Anchor id; must match `_includes/sections/<id>.html`. |
| `emoji` | no | Shown before the section title. |
| `title_en` / `title_zh` | yes | Section headings. |

List order is the render order on the page.

### `navigation.yml` — top navigation

Maps each language (`main`, `zh`) to an ordered list of section ids. Labels
and anchor URLs are resolved from `sections.yml`.

### `i18n.yml` — interface wording

Grouped by `page.lang` (`en`, `'zh-CN'`). Holds the masthead aria-labels,
language switcher and email label. Never put these strings in page front
matter again.

### `authors.yml` — the single author source

Both pages set `author: tongqing_zh`; the template picks `*_zh` fields on the
Chinese page and `*_en` fields on the English one. Required: `name_en`,
`name_zh`, `avatar`, `bio_en`, `bio_zh`, `location_en`, `location_zh`,
`email`, `github`. Optional (rendered only when filled): `googlescholar`,
`dblp`, `orcid`, `pubmed`, `researchgate`, `impactstory`, `uri` — adding a
URL makes the matching profile icon appear with no template change.

### `about.yml` — About section body

`text_en` / `text_zh`. Markdown is allowed (e.g. `**bold**`).

### `news.yml` — news timeline (newest first)

| Field | Required | Notes |
| --- | --- | --- |
| `date` | yes | `YYYY.MM` |
| `text_en` / `text_zh` | yes | One sentence. |
| `emoji` | no | Defaults to the section's emoji when omitted. |
| `type` | no | `honor` \| `publication` \| `competition` \| `project` \| `other` |
| `ref` | no | Id of the matching entry in `publications.yml` / `honors.yml` / `competitions.yml`; must resolve. |

### `publications.yml` — paper cards (newest first)

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Referenced by `news.ref`. |
| `badge` | yes | Corner label, e.g. `ICASSP 2026`. |
| `title` | yes | Untranslated paper title. |
| `authors_en` / `authors_zh` | yes | Markdown; bold your own name. |
| `venue_en` / `venue_zh` | yes | May contain Markdown links, separated by `\|`. |
| `summary_en` / `summary_zh` | yes | One sentence. |
| `image` | no | Path under `images/`; omit for a text-only card. |
| `image_width` / `image_height` | with image | Prevents layout shift. |
| `image_alt_en` / `image_alt_zh` | with image | Alt text. |

### `honors.yml` / `competitions.yml` — awards and contests (newest first)

Required: `date`, `id`, `text_en`, `text_zh`.

### `education.yml` — education history (newest first)

Required: `date`, `text_en`, `text_zh`. Add `date_zh` only when the Chinese
wording differs (e.g. `2024.09 - 至今`).

### `icons.yml` — inline SVG icon library

Each entry has `width`, `height`, `path` (viewBox geometry + SVG path data).
Consumed by `_includes/icon.html`; adding an entry needs no template change.

## Update SOPs

1. **Add a news item** — prepend an entry to `_data/news.yml` (date, `text_en`,
   `text_zh`, emoji/type, and `ref` if the event is also listed elsewhere).
2. **Add a publication** — prepend an entry to `_data/publications.yml`, drop
   the figure into `images/publications/`, and reference it with a relative
   path. Optionally add a matching `news.yml` entry with `ref`.
3. **Add an honor / competition** — prepend to `_data/honors.yml` or
   `_data/competitions.yml` with a unique `id`; reference it from `news.yml`
   via `ref` when announced.
4. **Update education** — edit `_data/education.yml` (keep newest first).
5. **Update profile or About text** — edit `_data/authors.yml` (name, bio,
   location, links) or `_data/about.yml`. Both languages, always.
6. **Add a profile link** (e.g. Google Scholar) — fill the matching URL field
   in `_data/authors.yml`; the icon and link appear automatically.

After any of the above:

```bash
bash scripts/check-data   # must exit 0
bash scripts/verify.sh    # diff should only touch /, /zh/, feed.xml, sitemap.xml
```

Then commit with a message such as `add: ICASSP 2026 publication` (see
`AGENTS.md` for the commit conventions).
