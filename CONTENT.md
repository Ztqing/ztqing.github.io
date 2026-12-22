# CONTENT.md — Content Maintenance Guide

Every editable piece of content lives in `data/*.yml`; the templates in
`src/templates/` only render that data. A content update therefore never
requires editing HTML, CSS or JavaScript. After any edit, run:

```bash
node scripts/check-data.mjs       # strict contract validation; exit 0 = OK
node scripts/build.mjs            # validates again, then rebuilds dist/
```

Both commands must exit 0. `build.mjs` never touches `dist/` when validation
fails. For build details, deployment and agent rules see `AGENTS.md`.

## Directory responsibilities

| Path | Role |
| --- | --- |
| `data/` | The only place content is edited. Exactly eight YAML files, one per concern (contracts below). |
| `public/images/` | Avatar, publication figures (`publications/`), favicon fallbacks and `site.webmanifest`. Copied byte-for-byte to `dist/images/`. |
| `src/templates/` | Pure ESM render functions for the document, sections, icons and escaping. No content. |
| `src/css/`, `src/js/` | Shared design layer plus personal-homepage layout and progressive enhancements. No content. |
| `scripts/` | `check-data.mjs` (validation CLI), `build.mjs` (static build) and `lib/data.mjs` (shared rules). |
| `dist/` | Generated output. Never edit by hand. |

## General conventions

| Rule | Convention |
| --- | --- |
| Encoding and files | UTF-8, LF. `data/` must contain exactly `site.yml`, `sections.yml`, `news.yml`, `projects.yml`, `publications.yml`, `honors.yml`, `competitions.yml` and `education.yml`. Extra data files fail validation. |
| Top-level types | `site.yml` is a mapping; the other seven files are lists. An empty list is written `[]`; an empty file is an error. |
| Bilingual pairing | Every `*_en` field needs its `*_zh` twin and vice versa. `authors_en` / `authors_zh` must be arrays of equal length; `meta.en` / `meta.zh` and `ui.en` / `ui.zh` must both exist. `ui.en` and `ui.zh` must carry the same keys, including all 25 required UI keys. |
| Text shape | Plain text only. Raw HTML is rejected. The only inline markup is paired `**bold**`, allowed only in rich-text fields: `profile.intro_*`, news/honors/competitions/education `text_*`, projects `summary_*` and publications `summary_*`. A single `*` (for example `Ping Hu*`) is ordinary text. |
| No Emoji | No Emoji or pictographic symbols in any value. The bare `©` in the copyright line is the only allowed pictographic character. Do not write `↗` in data; arrows are emitted by templates. |
| Dates | Always quote dates (`"2026.10"`) so YAML keeps them as strings. News, honors and competitions use `YYYY.MM`. Education uses `YYYY.MM` or a range `YYYY.MM - YYYY.MM`, `YYYY.MM - Now`, or (for `date_zh`) `YYYY.MM - 至今`. |
| Ordering | Lists render in file order; nothing is auto-sorted. Timeline lists (news, honors, competitions, education) must be ordered newest first by their start year-month (ties allowed). |
| Ids | Kebab-case (`^[a-z0-9]+(?:-[a-z0-9]+)*$`). `publications`, `honors` and `competitions` share one global id namespace. Project ids are unique within `projects.yml`. `news.ref` must resolve to an id in publications, honors or competitions. |
| Links | External URLs are complete `https://…` strings in structured fields — never Markdown links inside prose. Site images are `/images/…` paths that must exist under `public/images/`. |
| Optional values | For optional link keys, `""`, `null` and omission all mean "not set" and render nothing. Required fields must be present, correctly typed and non-empty. |
| Strictness | Unknown keys, wrong types, missing required fields, unpaired translations, misplaced `**`, raw HTML, Emoji and non-https links are errors. Errors name the file, field path and reason. |

## Data file contracts

### `data/site.yml` — profile, organisation, SEO and UI copy

Top-level keys: `profile`, `org`, `meta`, `ui` (all required, no others).

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `profile.name_en` / `name_zh` | string | yes | Displayed name in the brand and hero h1. `name_en` is also the exact value that marks the site owner's author entry bold in publications. |
| `profile.avatar` | string | yes | `/images/…` path; the file must exist in `public/images/`. Rendered at 120×120 with a 14px radius. |
| `profile.affiliation_en` / `affiliation_zh` | string | yes | First half of the hero positioning line. |
| `profile.location_en` / `location_zh` | string | yes | Second half of the hero positioning line (`affiliation · location`). |
| `profile.intro_en` / `intro_zh` | string | yes | Hero intro; rich text (`**bold**` allowed). |
| `profile.email` | string | yes | Plain email address without `mailto:`; the template builds the link. |
| `profile.github` | string | yes | Full `https://` URL used by the hero and footer GitHub links. |
| `org.name` | string | yes | Organisation brand shown in the hero and footer links (currently `Ztqing4Sci`). |
| `org.url` | string | yes | Fixed `https://ztqing4sci.github.io/`; shared by the hero, the Publications row-end link and the footer. |
| `meta.en.title` / `.description`, `meta.zh.title` / `.description` | string | yes | `<title>`, meta description, Open Graph and Twitter card text for each language. |
| `ui.en`, `ui.zh` | map | yes | Every visible interface string. Must contain the 25 keys below, all non-empty; extra keys are allowed only when present in both languages. |

The 25 required `ui` keys:

`skip_link`, `primary_nav_label`, `hero_links_label`, `hero_email`,
`hero_github`, `hero_org`, `language_switch_label`, `language_switch_text`,
`theme_system`, `theme_light`, `theme_dark`, `news_expand`, `news_collapse`,
`publications_more`, `publication_project`, `publication_paper`,
`publication_code`, `project_repo`, `project_docs`, `project_demo`,
`footer_nav_label`, `footer_org`, `footer_github`, `back_to_top`, `copyright`.

- `theme_system`, `theme_light` and `theme_dark` are the theme button's
  `title` / `aria-label` for the three states; the script reads them from the
  button, so language switching needs no script change.
- `language_switch_text` is the visible label of the language link and names
  the target language: `ui.en.language_switch_text` is `中文` and
  `ui.zh.language_switch_text` is `EN`.
- `news_expand` / `news_collapse` are the News toggle labels in the collapsed
  and expanded states.
- `copyright` contains the fixed year and the bare `©`.

### `data/sections.yml` — section registry

Exactly seven items, in this fixed order:

`about → news → projects → publications → honors → competitions → education`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | One of the seven ids above, in that order. `id` is the section's anchor and matches the data file for content sections. |
| `enabled` | boolean | yes | Literal `true` or `false`. |
| `title_en` / `title_zh` | string | yes | Section heading and navigation label. `about`'s title is used only in the primary navigation; the hero itself has no `h2`. |

Visibility rules:

- `about` is the hero section (`#about`, the page's only `h1`). It renders
  whenever `enabled: true`; turning it off leaves the page without an `h1`
  and emits a warning.
- Every other section renders only when `enabled: true` **and** its data list
  is non-empty.
- A hidden section produces no HTML at all (no heading, rule, empty container
  or anchor) and no primary-navigation link. The same computed list drives the
  header anchors, section order and the Publications "All on Ztqing4Sci" row.
- An enabled section with an empty list triggers a warning (not an error) and
  is hidden automatically. `projects.yml` is the default example: `[]` → the
  Projects section and its `#projects` anchor are absent.

### `data/news.yml` — news timeline

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `date` | string | yes | Quoted `YYYY.MM`. Entries must be ordered newest first. |
| `text_en` / `text_zh` | string | yes | One-sentence entry; rich text (`**bold**` allowed). |
| `type` | string | no | Weak metadata: `honor`, `publication`, `competition`, `project` or `other`. Not rendered as colour or icon. |
| `ref` | string | no | Canonical id in `publications.yml`, `honors.yml` or `competitions.yml`; must resolve. |

News items are separate statements from the canonical lists: the same event
may appear in both, linked through `ref`. An entry with no matching canonical
id elsewhere (for example a paper that is announced in News but not listed in
Publications) simply omits `ref`. `emoji` is no longer a valid key.

### `data/projects.yml` — open-source projects (empty by default)

The file ships as `[]` followed by a fully commented template. `[]` is valid
and hides the section and its navigation anchor. To add a project, copy the
commented template entry, uncomment it, delete the `[]` line and fill it in.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Kebab-case, unique within the file. Used in the card's `aria-labelledby` id. |
| `name` | string | yes | Project name, not translated. Rendered as the card `h3`. |
| `kind` | string | yes | Short single-line monospace category label (`Tool`, `Plugin`, `Skill`, `Benchmark`, …); not translated. |
| `summary_en` / `summary_zh` | string | yes | One or two sentences; rich text (`**bold**` allowed). |
| `tags` | string[] | no | Default `[]`. Non-empty, unique strings. Shown as neutral monospace tags; `[]` hides the tag row. |
| `links` | map | no | Default `{}`. Allowed keys: `repo`, `docs`, `demo`. Each value is an `https://` URL, or `""` / `null` / omitted for "not set". |

Rendering: desktop two-column grid, single column at ≤640px. Buttons appear in
`repo → docs → demo` order only for links that are set: `repo` is the ink
primary button, `docs` and `demo` are outlined secondary buttons. All open in
a new tab with `rel="noopener noreferrer"`. With no links the card is
text-only; no empty action row is emitted. The whole card is not a link.

### `data/publications.yml` — selected publications

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Kebab-case; globally unique across publications, honors and competitions; referenced by `news.ref`. |
| `venue` | string | yes | Short venue badge (for example `ICASSP 2026`), shown as the accented `.paper-venue` capsule. |
| `venue_full` | string | yes | Full venue name with year. Untranslated; rendered below the authors. No rank, links or separators inside it. |
| `rank` | string | no | Optional venue rank (for example `CCF-B`), shown as a neutral `.venue-tag`; empty or omitted hides the tag. |
| `title` | string | yes | Full paper title, untranslated, written in normal Title Case (no CSS uppercasing). |
| `authors_en` / `authors_zh` | string[] | yes | Ordered plain-text author lists of equal length. Each item is escaped and joined by `", "` (English) or `"，"` (Chinese). An item exactly equal to `profile.name_en` is wrapped in `<strong>` automatically. No Markdown emphasis inside items. |
| `links` | map | yes | The key must exist and may be `{}`. Allowed keys: `project`, `paper`, `code`; values are `https://` URLs or empty/unset. |
| `summary_en` / `summary_zh` | string | yes | One-sentence summary; rich text (`**bold**` allowed). |
| `image` | string | no | Site-root path `/images/…` that must exist under `public/images/`. Omit for a text-only card. |
| `image_width` / `image_height` | positive integer | with image | Real pixel dimensions, written as `<img width height>` to prevent layout shift. |
| `image_alt_en` / `image_alt_zh` | string | with image | Alt text per language. |

- Legacy keys `badge`, `venue_en` and `venue_zh` are rejected; venue,
  full venue, rank and links are separate structured fields now.
- With an `image`, the card is horizontal on desktop (figure left, text
  right) and stacked on mobile. The image sits inside `.figure-frame` on a
  pure white sheet with 14px of padding; in Dark mode the whole sheet,
  padding included, dims via `filter: brightness(0.92) contrast(1.02)`.
- The figure and the title link to `links.project`, falling back to
  `links.paper` when no project link is set, and are plain text when both are
  empty. All publication buttons open in a new tab.
- Buttons follow `Project → Paper → Code`, only for links that are set:
  `Project` is the ink pill with an arrow; `Paper` and `Code` are outlined
  pills with the external-link icon.
- Only actual journal/conference papers belong here. An announcement whose
  paper is not listed (for example an ADMA acceptance) stays in `news.yml`
  only.

### `data/honors.yml` and `data/competitions.yml` — honors and contests

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Kebab-case; globally unique across publications, honors and competitions. |
| `date` | string | yes | Quoted `YYYY.MM`; newest first. |
| `text_en` / `text_zh` | string | yes | Plain statement of the honor or result; rich text (`**bold**` allowed). |

### `data/education.yml` — education history

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `date` | string | yes | Quoted; the English/shared reading: `YYYY.MM`, `YYYY.MM - YYYY.MM` or `YYYY.MM - Now`. Newest first. |
| `date_zh` | string | no | Only when the Chinese reading differs (for example `2024.09 - 至今`); must also use the education date format. The Chinese page falls back to `date` when it is absent. |
| `text_en` / `text_zh` | string | yes | Degree, institution and location; rich text (`**bold**` allowed, used for `**学术性硕士研究生**`). |

Education entries have no `id`. All four timeline sections (News, Honors,
Competitions, Education) share one renderer and the same fixed 10rem
(160px) monospace date column, wide enough for a 17-character range such as
`2019.09 - 2023.06` without wrapping.

## Validation rules

`scripts/check-data.mjs` runs every check and reports all errors it finds:

| Rule | What is checked |
| --- | --- |
| R0 Files | `data/` contains exactly the eight agreed YAML files; nothing extra, nothing missing. |
| R1 Parse | Every file is valid YAML (errors include the line number and reason), is non-empty, and has the right top-level type. |
| R2 Shape | Required fields present and non-empty; correct types; unknown keys rejected (including retired `emoji`, `badge`, `venue_en`, `venue_zh`). `enabled` must be a boolean. |
| R3 Bilingual | `*_en` / `*_zh` pairs complete; author arrays equal length; `meta.en/zh` and `ui.en/zh` both present; `ui.en` and `ui.zh` have identical key sets containing all 25 required keys. |
| R4 Dates | Date formats per file; timeline files sorted newest first by start year-month. Unquoted dates parse as numbers and are reported. |
| R5 Sections | Exactly seven fixed ids in the required order, boolean `enabled`, non-empty bilingual titles, no `emoji`. |
| R6 Glyphs | No Emoji or pictographic symbols in any string value; a bare `©` is allowed, `↗` and variation selectors are not. |
| R7 Ids and refs | Kebab-case ids; global uniqueness across publications/honors/competitions; project ids unique; `news.ref` resolves; `news.type` in its enum. |
| R8 Images | `profile.avatar` and publication `image` exist under `public/images/`; an image requires positive integer width/height and both alt texts; accessory fields without an image are rejected. |
| R9 URLs | `profile.github`, `org.url` and all non-empty link values are valid `https://` URLs; `org.url` equals `https://ztqing4sci.github.io/`; `profile.email` has email shape. |
| R10 Projects | `tags` is an array of non-empty unique strings; `kind` is a non-empty single line. |
| R11 Text markers | Raw HTML tags rejected in every string; `**` only in rich-text fields and always paired around non-empty text. |
| R12 Warnings | `about.enabled: false` warns about a missing `h1`; an enabled section with an empty list warns that it will be hidden. Warnings do not fail the check. |

On success the CLI prints one summary line, for example:

```text
Data check passed: 8 files; news=12 projects=0 publications=1 honors=4 competitions=6 education=2; visible sections=6 (about, news, publications, honors, competitions, education)
```

## Update recipes

1. **Add a news item.** Prepend an entry to `data/news.yml` with a quoted
   `date`, `text_en` and `text_zh`; optionally add `type` and a `ref` that
   matches an existing canonical id. Keep the list newest first.
2. **Add a publication.** Put the figure under `public/images/publications/`
   (WebP preferred, ≤2000px, roughly 100–300 KB), prepend an entry to
   `data/publications.yml` with `id`, `venue`, `venue_full`, optional `rank`,
   `title`, `authors_en` / `authors_zh` arrays, `links`, both summaries, and
   when illustrated `image`, `image_width`, `image_height`, `image_alt_en` and
   `image_alt_zh`. The owner's name is bolded automatically when an author item
   equals `profile.name_en`. Optionally add a News entry with `ref` pointing to
   the new id.
3. **Add or show a project.** Open `data/projects.yml`, uncomment the template
   entry (or copy it), delete the `[]` line, and fill in `id`, `name`, `kind`,
   `summary_en`, `summary_zh`, optional `tags` and optional `links`
   (`repo` / `docs` / `demo`). Make sure `projects` is enabled in
   `data/sections.yml`. To hide all projects again, restore `[]` or set
   `enabled: false`; the section and its anchor disappear completely.
4. **Hide or show a section.** Toggle `enabled` for that id in
   `data/sections.yml`. A section with an empty list is hidden regardless of
   its switch; `about` depends only on its switch.
5. **Add an honor or competition.** Prepend an entry with a unique kebab-case
   `id`, quoted `date` (`YYYY.MM`) and both `text_*` fields to
   `data/honors.yml` or `data/competitions.yml`. Reference it from
   `data/news.yml` via `ref` when it is also announced.
6. **Update education.** Edit or prepend entries in `data/education.yml` with
   `date`, optional `date_zh` when the Chinese reading differs, and both
   `text_*` fields. Newest first; no `id`.
7. **Update profile, avatar or UI copy.** Edit `data/site.yml`. Keep both
   languages in sync. To replace the portrait, drop the new image under
   `public/images/` and point `profile.avatar` at it. To change the avatar or
   a publication figure, keep the width/height in `publications.yml` equal to
   the real pixel dimensions.
8. **Update interface wording.** Change values in `ui.en` and `ui.zh` inside
   `data/site.yml`; never add copy to templates or scripts. Adding a new UI key
   requires adding it to both languages and using it in a template. Changing
   the existing theme or News labels needs no code change: the scripts read
   the rendered `data-label-*` attributes.

After every update:

```bash
node scripts/check-data.mjs
node scripts/build.mjs
```

Then review the changed pages in `dist/` in a browser (both `/` and `/zh/`,
Light and Dark) and commit only when the result is what you want. Content
commits follow `<type>: <imperative summary>`, for example
`add: ICASSP 2026 publication`.
