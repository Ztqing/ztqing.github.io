# CONTENT.md — Content Maintenance Guide

Every editable piece of content lives in `data/*.yml`; the templates in
`src/templates/` only render that data. A content update therefore never
requires editing HTML, CSS or JavaScript. After any edit, run:

```bash
node scripts/check-data.mjs       # strict contract validation; exit 0 = OK
node scripts/build.mjs            # validates again, then rebuilds dist/
```

Both commands must exit 0. `build.mjs` never touches `dist/` when validation
fails. Every CSS/JS URL in the generated HTML (the two language pages and
`404.html`) carries a content version `?v=<hash>`: the first 8 hex digits of
the SHA-256 of that file's UTF-8 content, so a changed stylesheet or script
gets a new URL automatically and unchanged builds stay byte-identical. For
build details, deployment and agent rules see `AGENTS.md`.

## Directory responsibilities

| Path | Role |
| --- | --- |
| `data/` | The only place content is edited. Exactly eight YAML files, one per concern (contracts below). |
| `public/images/` | Avatar, publication figures (`publications/`), app icons and `site.webmanifest`. Copied byte-for-byte to `dist/images/`. The inline SVG favicon is emitted by templates; there are no PNG favicon fallbacks. |
| `src/templates/` | Pure ESM render functions for the document, sections, icons, escaping/rich text and the separate bilingual 404 document. No content. |
| `src/css/`, `src/js/` | Folio design layer plus personal-homepage layout, the back-to-top script and progressive enhancements. No content. |
| `scripts/` | `check-data.mjs` (validation CLI), `build.mjs` (static build) and `lib/data.mjs` (shared rules). |
| `dist/` | Generated output. Never edit by hand. |

## General conventions

| Rule | Convention |
| --- | --- |
| Encoding and files | UTF-8, LF. `data/` must contain exactly `site.yml`, `sections.yml`, `news.yml`, `projects.yml`, `publications.yml`, `honors.yml`, `competitions.yml` and `education.yml`. Extra data files fail validation. |
| Top-level types | `site.yml` is a mapping; the other seven files are lists. An empty list is written `[]`; an empty file is an error. |
| Bilingual pairing | Every `*_en` field needs its `*_zh` twin and vice versa. `authors_en` / `authors_zh` must be arrays of equal length; `meta.en` / `meta.zh` and `ui.en` / `ui.zh` must both exist. `ui.en` and `ui.zh` must carry the same keys, including all 39 required UI keys. |
| Text shape | Plain text with two inline marks, allowed only in rich-text fields (`profile.intro_*`, news/honors/competitions/education `text_*`, projects `summary_*`, publications `summary_*`): paired `**bold**` and inline links `[text](url)`. Raw HTML is always rejected. A single `*` (for example `Ping Hu*`) is ordinary text. See "Inline rich text" below. |
| No Emoji | No Emoji or pictographic symbols in any value. The bare `©` in the copyright line is the only allowed pictographic character. Do not write `↗` in data; arrows are emitted by templates. |
| Dates | Always quote dates (`"2026.10"`) so YAML keeps them as strings. News, honors and competitions use `YYYY.MM`. Education uses `YYYY.MM` or a range `YYYY.MM - YYYY.MM`, `YYYY.MM - Now`, or (for `date_zh`) `YYYY.MM - 至今`. |
| Ordering | Lists render in file order; nothing is auto-sorted. Timeline lists (news, honors, competitions, education) must be ordered newest first by their start year-month (ties allowed). |
| Ids | Kebab-case (`^[a-z0-9]+(?:-[a-z0-9]+)*$`). `publications`, `projects`, `honors` and `competitions` share one global id namespace. `news.ref` must resolve to an id in one of those four files. |
| Links | Two kinds. Structured link maps (`publications.links`, `projects.links`, `profile.github`, `profile.scholar/orcid/cv`) hold complete `https://…` URLs. Prose in rich-text fields may additionally carry inline links `[text](url)` with the limited protocols below. Site images are `/images/…` paths that must exist under `public/images/`. |
| Optional values | For optional link keys, `""`, `null` and omission all mean "not set" and render nothing. Required fields must be present, correctly typed and non-empty. |
| Strictness | Unknown keys, wrong types, missing required fields, unpaired translations, misplaced `**`, malformed or nested inline links, non-whitelisted link protocols, raw HTML, Emoji and non-https structured links are errors. Errors name the file, field path and reason. |

### Inline rich text

Rich-text fields render every character through HTML escaping and emit only
the renderer's own `<strong>` and `<a>` elements. The syntax is:

```text
rich-text  := ( plain-text | strong | link )*
strong     := "**" strong-text "**"        ; non-empty; no "**", no link inside
link       := "[" link-text "](" url ")"   ; link-text non-empty; no "["、"**" or newline
```

| Form | Allowed | Rendered attributes |
| --- | --- | --- |
| `**bold**` | Non-empty text; may contain ordinary brackets such as `**array[0]**`; no link inside. | `<strong>…</strong>` |
| `[text](https://…)` or `[text](http://…)` | Parseable http(s) URL with a non-empty hostname. | `target="_blank" rel="noopener noreferrer"` |
| `[text](mailto:address)` | `mailto:` followed by a non-empty address (no strict RFC check). | Same tab, no `target` / `rel` |
| `[text](#anchor)` | Complete `^#[A-Za-z0-9_-]+$`; the target is not resolved (a later section may add the anchor). | Same tab, no `target` / `rel` |
| Anything else (`javascript:`, `data:`, `file:`, `ftp:`, `//host`, `/zh/`, relative paths, empty URL, bare `#`) | Rejected by validation and by the renderer. | Renderer falls back to escaping the whole value as plain text |

- Link URLs must not contain whitespace, control characters, parentheses, double or single quotes, angle brackets or a backtick. All text and attribute values are escaped.
- Bold and links never nest: `**[x](https://e.com)**` and `[**x**](https://e.com)` are errors; `[a [b](https://e.com)](https://f.com)` is an error.
- Malformed attempts are errors too: `[x](https://e.com` (missing `)`), `[x(https://e.com)` (missing `]`), `[](https://e.com)` (empty text), `[x]()` (empty URL).
- Outside link syntax, single brackets stay plain text: `[Draft]`, `[see (note)]`, `[x] (https://e.com)` and a bare `https://e.com` are not links.
- In plain (non-rich-text) fields, `**` and any inline-link attempt are rejected with an error; `[Draft]` remains allowed.
- A news entry may use inline links whether or not it carries a `ref`: `ref` is cross-file metadata and never wraps the sentence in a link. The optional external-link icon attached to a referenced publication/project is rendered as a separate sibling anchor after the rich text, so it can never nest inside an inline link.

## Data file contracts

### `data/site.yml` — profile, organisation, SEO and UI copy

Top-level keys: `profile`, `org`, `meta`, `ui` (all required, no others).

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `profile.name_en` / `name_zh` | string | yes | Displayed name in the brand and hero h1. Both values are also the exact, case-sensitive names used to highlight the site owner among publication authors (after stripping trailing author markers; see `publications.yml`). |
| `profile.avatar` | string | yes | `/images/…` path; the file must exist in `public/images/`. Rendered at 156×156 on the left of the hero (on its own row, centred, at 640px and below) with `fetchpriority="high"` and a 16px radius; `.hero-inner` uses a `2.25rem` gap (`1.5rem` at 640px and below). It is also the absolute `og:image` / `twitter:image` URL (`https://ztqing.github.io` + this path). |
| `profile.affiliation_en` / `affiliation_zh` | string | yes | First half of the hero positioning line. |
| `profile.location_en` / `location_zh` | string | yes | Second half of the hero positioning line (`affiliation · location`). |
| `profile.intro_en` / `intro_zh` | string | yes | Hero intro; rich text (`**bold**` and inline `[text](url)` links allowed). |
| `profile.email` | string | yes | Plain email address without `mailto:`; the template builds the link. |
| `profile.github` | string | yes | Full `https://` URL used by the hero and footer GitHub links. |
| `profile.scholar` / `profile.orcid` / `profile.cv` | string | no | Optional academic links; omit, `null` or `""` to hide. A non-empty value must be a parseable `https://` URL. When set, each renders an icon link in the hero, in the fixed order Email → GitHub → Scholar → ORCID → CV → Ztqing4Sci, with `target="_blank"` and `rel="noopener noreferrer"`. Labels come from `hero_scholar` / `hero_orcid` / `hero_cv`. The shipped data leaves them unset. |
| `org.name` | string | yes | Organisation brand shown in the hero and footer links (currently `Ztqing4Sci`). |
| `org.url` | string | yes | Fixed `https://ztqing4sci.github.io/`; there is no `org.url_zh` field (unknown keys fail). The hero, footer and the Publications row-end "All on Ztqing4Sci" link all use `localizedOrgUrl(org, lang)`: the root on `/` and the derived `https://ztqing4sci.github.io/zh/` on `/zh/`. |
| `meta.en.title` / `.description`, `meta.zh.title` / `.description` | string | yes | `<title>`, meta description, Open Graph and Twitter card text for each language. |
| `ui.en`, `ui.zh` | map | yes | Every visible interface string. Must contain the 39 keys below, all non-empty; extra keys are allowed only when present in both languages. |

The 39 required `ui` keys:

`skip_link`, `primary_nav_label`, `hero_links_label`, `hero_email`,
`hero_github`, `hero_org`, `hero_scholar`, `hero_orcid`, `hero_cv`,
`language_switch_label`, `language_switch_text`, `theme_system`,
`theme_light`, `theme_dark`, `news_expand`, `news_collapse`,
`publications_more`, `publication_project`, `publication_paper`,
`publication_code`, `publication_arxiv`, `publication_pdf`,
`publication_dataset`, `publication_slides`, `publication_video`,
`project_repo`, `project_docs`, `project_demo`, `project_homepage`,
`project_releases`, `project_npm`, `project_pypi`,
`footer_nav_label`, `footer_org`, `footer_github`, `back_to_top`, `copyright`,
`not_found_title`, `not_found_message`.

- `theme_system`, `theme_light` and `theme_dark` are the theme button's
  `title` / `aria-label` for the three states; the script reads them from the
  button, so language switching needs no script change.
- `language_switch_text` is the short visible label of the language link and
  names the target language: `ui.en.language_switch_text` is `中` and
  `ui.zh.language_switch_text` is `EN`. The full wording lives in
  `language_switch_label` (`Switch to Chinese` / `切换到英文`) and stays on
  the link's `title` and `aria-label`. `.lang-toggle` has a fixed
  `min-width: 2.25rem` with centred text so the header controls never shift
  width between `中` and `EN`. The 404 document's two entry buttons reuse
  `language_switch_text`: its `/` button shows `ui.zh.language_switch_text`
  (`EN`) and its `/zh/` button shows `ui.en.language_switch_text` (`中`).
- `news_expand` / `news_collapse` are the News toggle labels in the collapsed
  and expanded states.
- `hero_scholar`, `hero_orcid`, `hero_cv` are the hero link labels for the
  optional `profile.scholar/orcid/cv` URLs (`Google Scholar`, `ORCID`, `CV` /
  `谷歌学术`, `ORCID`, `简历`).
- `not_found_title` / `not_found_message` are the bilingual 404 headings and
  explanations rendered in `dist/404.html`.
- `publication_arxiv`, `publication_pdf`, `publication_dataset`,
  `publication_slides`, `publication_video` label the Publication buttons
  for the matching `links` keys (`arXiv`, `PDF`, `Dataset`, `Slides`,
  `Video` / `arXiv`, `PDF`, `数据集`, `幻灯片`, `视频`).
- `project_homepage`, `project_releases`, `project_npm`, `project_pypi`
  label the Project buttons for the matching `links` keys (`Homepage`,
  `Releases`, `npm`, `PyPI` / `主页`, `版本发布`, `npm`, `PyPI`).
- `back_to_top` labels both the footer link and the fixed `.to-top` button's
  `aria-label` and `title`.
- `copyright` contains the fixed year and the bare `©`.
- All eight `publications.links` keys and all seven `projects.links` keys now
  have their own UI key and render a button when set; a missing value simply
  omits its button.

### `data/sections.yml` — section registry

Exactly seven items, in this fixed order:

`about → news → projects → publications → honors → competitions → education`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | One of the seven ids above, in that order. `id` is the section's anchor and matches the data file for content sections. |
| `enabled` | boolean | yes | Literal `true` or `false`. |
| `title_en` / `title_zh` | string | yes | Section heading, and the default primary-navigation label. The hero itself has no `h2`. |
| `nav_en` / `nav_zh` | string | no | Optional shorter labels for the primary navigation only. Either both keys are omitted or both are non-empty strings; a single key, `null` or an empty string is an error. Section headings still use `title_en` / `title_zh`. Currently `honors` sets `nav_en: "Honors"` and `nav_zh: "荣誉"`. |

Visibility rules:

- `about` is the hero section (`#about`, the page's only `h1`). It renders
  whenever `enabled: true`; turning it off leaves the page without an `h1`
  and emits a warning.
- Every other section renders only when `enabled: true` **and** its data list
  is non-empty.
- A hidden section produces no HTML at all (no heading, rule, empty container
  or anchor) and no primary-navigation link. The same computed list drives the
  header anchors, section order and the Publications "All on Ztqing4Sci" row.
- The primary navigation never lists `about` (the brand in the top-left links
  back to `#top`); every other visible section is listed with its
  `nav_en` / `nav_zh` label when set, otherwise `title_en` / `title_zh`.
- An enabled section with an empty list triggers a warning (not an error) and
  is hidden automatically. `projects.yml` is the default example: `[]` → the
  Projects section and its `#projects` anchor are absent.

### `data/news.yml` — news timeline

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `date` | string | yes | Quoted `YYYY.MM`. Entries must be ordered newest first. |
| `text_en` / `text_zh` | string | yes | One-sentence entry; rich text (`**bold**` and inline links allowed with or without `ref`). |
| `type` | string | no | Weak metadata: `honor`, `publication`, `competition`, `project` or `other`. Not rendered as colour or icon. |
| `ref` | string | no | Cross-file metadata: the canonical id in `publications.yml`, `projects.yml`, `honors.yml` or `competitions.yml`; must resolve. |

News items are separate statements from the canonical lists: the same event
may appear in both and be associated through `ref`. An entry with no matching canonical
id elsewhere (for example a paper that is announced in News but not listed in
Publications) simply omits `ref`. `emoji` is no longer a valid key.

The news sentence is never wrapped in a link: News text always keeps the
neutral `var(--text-body)` colour, may use `**bold**` and inline `[text](url)`
links, and a `ref` only decides whether a small external-link icon is
appended after the sentence:

| Target list | Appended `.news-ref-link` icon anchor | Otherwise |
| --- | --- | --- |
| `publications` | External link to `links.project`, else `links.paper`, when at least one is set. Opens in a new tab with `rel="noopener noreferrer"`; `aria-label` / `title` are the publication `title`. | No link and no icon (no internal title anchor is generated). |
| `projects` | External link to `links.repo`, else `links.homepage`, when at least one is set. Opens in a new tab with `rel="noopener noreferrer"`; `aria-label` / `title` are the project `name`. | No link and no icon. |
| `honors`, `competitions` | Never: these targets get no link and no icon. | The sentence stays plain rich text. |

The icon is the inline `external` SVG, rendered as a separate sibling
anchor after the rich-text output: it cannot nest inside an inline link. It
is `var(--text-muted)` by default and `var(--text)` on hover. Because the
icon always points at an external page, it does not depend on whether the
referenced section is visible; if a publication/project has no external
main link the sentence simply gets no icon.

Every honors and competitions entry renders with `id="entry-${id}"` on its
`<li class="timeline-item">`. The `entry-` prefix keeps these DOM ids separate
from section anchors (`#about`, `#news`, `#honors`, …) and card title ids, so
even an entry whose data id is `about` or `news` yields `entry-about` /
`entry-news` with no collision. Education and News entries have no item id.
`.timeline-item[id]` and the publication/project card titles carry
`scroll-margin-top: 5rem` so an anchor jump lands below the sticky header.
Ids are globally unique across publications/projects/honors/competitions, so
those anchors are unique page-wide. They remain stable deep-link ids, but
News does not link to them any more (no `#entry-…` or
`#publication-title-…` links are emitted from `news.ref`).

### `data/projects.yml` — open-source projects (empty by default)

The file ships as `[]` followed by a fully commented template. `[]` is valid
and hides the section and its navigation anchor. To add a project, copy the
commented template entry, uncomment it, delete the `[]` line and fill it in.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Kebab-case, unique within the file and globally unique across `publications.yml`, `projects.yml`, `honors.yml` and `competitions.yml`. Used in the card's `aria-labelledby` / title id (`project-title-${id}`) and by `news.ref`. |
| `name` | string | yes | Project name, not translated. Rendered as the card `h3`. |
| `kind` | string | yes | Short single-line monospace category label (`Tool`, `Plugin`, `Skill`, `Benchmark`, …); not translated. |
| `summary_en` / `summary_zh` | string | yes | One or two sentences; rich text (`**bold**` and inline links allowed). |
| `tags` | string[] | no | Default `[]`. Non-empty, unique strings. Shown as neutral monospace tags; `[]` hides the tag row. |
| `links` | map | no | Default `{}`. Allowed keys: `repo`, `docs`, `demo`, `homepage`, `releases`, `npm`, `pypi` (7). Each value is an `https://` URL, or `""` / `null` / omitted for "not set". |

Rendering: desktop two-column grid, single column at ≤640px. Buttons appear in
`repo → docs → demo → homepage → releases → npm → pypi` order only for links
that are set: `repo` is the ink primary button, the other six are outlined
secondary buttons with the external-link icon. All open in a new tab with
`rel="noopener noreferrer"`. With no links the card is text-only; no empty
action row is emitted. The whole card is not a link. A News entry whose
`ref` targets a project links (via its appended icon) to `links.repo`, else
`links.homepage`, when either is set.

### `data/publications.yml` — selected publications

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Kebab-case; globally unique across publications, projects, honors and competitions; referenced by `news.ref`. |
| `venue` | string | yes | Short venue badge (for example `ICASSP 2026`), shown as the accented `.paper-venue` badge. |
| `venue_full` | string | yes | Full venue name with year. Untranslated. Required and validated, but no longer rendered on the card (the short `venue` badge carries the venue). No rank, links or separators inside it. |
| `rank` | string | no | Optional venue rank (for example `CCF-B`), shown as a neutral `.venue-tag` beside the venue badge; both share the `0.75rem / 1.4 / 0.2rem 0.6rem` badge metrics; empty or omitted hides the tag. |
| `title` | string | yes | Full paper title, untranslated, written in normal Title Case (no CSS uppercasing). |
| `authors_en` / `authors_zh` | string[] | yes | Ordered plain-text author lists of equal length. Each item is escaped and joined by `", "` (English) or `"，"` (Chinese). An item is wrapped in `<strong>` when its normalized name equals `profile.name_en` or `profile.name_zh` (case-sensitive, exact, independent of page language). No Markdown emphasis inside items. |
| `links` | map | yes | The key must exist and may be `{}`. Allowed keys: `project`, `paper`, `code`, `arxiv`, `pdf`, `dataset`, `slides`, `video` (8); values are `https://` URLs or empty/unset. Every non-empty key renders a button. |
| `summary_en` / `summary_zh` | string | yes | One-sentence summary; rich text (`**bold**` and inline links allowed). |
| `image` | string | no | Site-root path `/images/…` that must exist under `public/images/`. Omit for a text-only card. |
| `image_width` / `image_height` | positive integer | with image | Real pixel dimensions, written as `<img width height>` to prevent layout shift. |
| `image_alt_en` / `image_alt_zh` | string | with image | Alt text per language. |

- Legacy keys `badge`, `venue_en` and `venue_zh` are rejected; venue,
  full venue, rank and links are separate structured fields now.
- With an `image`, the card is horizontal on desktop (figure left, text
  right) and stacked on mobile. The image sits inside `.figure-frame` on a
  pure white sheet with 14px of padding; in Dark mode the whole sheet,
  padding included, dims via `filter: brightness(0.92) contrast(1.02)`. The
  `<img>` keeps its real `width`/`height`, `alt`, `decoding="async"` and
  loads with `loading="lazy"`. The card body has no separate full-venue meta
  line (`venue_full` is data-only).
- The figure and the title link to `links.project`, falling back to
  `links.paper` when no project link is set, and are plain text when both are
  empty. All publication buttons open in a new tab.
- Buttons follow `Project → Paper → Code → arXiv → PDF → Dataset → Slides →
  Video`, only for links that are set: `Project` is the ink primary button
  with an arrow (label key `publication_project`); the other seven are
  outlined secondary buttons with the external-link icon (labels
  `publication_paper`, `publication_code`, `publication_arxiv`,
  `publication_pdf`, `publication_dataset`, `publication_slides`,
  `publication_video`). All buttons use the 8px `--radius-sm` radius like
  every other button on the site; the venue and rank badges keep the pill
  radius. A News entry whose `ref` targets a publication links (via its
  appended icon) to `links.project`, else `links.paper`, when either is set.
- Owner highlight: `normalizeAuthorName()` repeatedly strips trailing `*` /
  `†` markers (with adjacent whitespace) and one trailing half-width
  `(…)` or full-width `（…）` note (not nested), then compares the result
  exactly and case-sensitively with `profile.name_en` and `profile.name_zh`.
  The displayed entry keeps the original markers: `Tongqing Zhu* (supervisor)`
  matches; `Ping Hu* (supervisor)`, `Tongqing Zhu et al.`, `tongqing zhu`,
  `Zhu Tongqing`, `Tongqing  Zhu` (double space) and `†Tongqing Zhu` do not.
- Only actual journal/conference papers belong here. An announcement whose
  paper is not listed (for example an ADMA acceptance) stays in `news.yml`
  only.

### `data/honors.yml` and `data/competitions.yml` — honors and contests

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Kebab-case; globally unique across publications, projects, honors and competitions. Each entry renders as `<li class="timeline-item" id="entry-${id}">` as a stable deep-link anchor; News does not link to it. |
| `date` | string | yes | Quoted `YYYY.MM`; newest first. |
| `text_en` / `text_zh` | string | yes | Plain statement of the honor or result; rich text (`**bold**` and inline links allowed). |

### `data/education.yml` — education history

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `date` | string | yes | Quoted; the English/shared reading: `YYYY.MM`, `YYYY.MM - YYYY.MM` or `YYYY.MM - Now`. Newest first. |
| `date_zh` | string | no | Only when the Chinese reading differs (for example `2024.09 - 至今`); must also use the education date format. The Chinese page falls back to `date` when it is absent. |
| `text_en` / `text_zh` | string | yes | Degree, institution and location; rich text (`**bold**` and inline links allowed; bold is used for `**学术性硕士研究生**`). |

Education entries have no `id` (and no `entry-…` DOM id). All four timeline
sections (News, Honors, Competitions, Education) share one renderer and the
same monospace date column above 600px. The default
`--timeline-date-width` is `5.5rem` (88px), sized for `YYYY.MM` dates in
News, Honors and Competitions; only the Education list carries the
`timeline--range` class, which widens its own column to `10.5rem` (168px)
for ranges such as `2019.09 - 2023.06`. At 600px and below each item becomes
a single column (`grid-template-columns: 1fr`, `row-gap: 0.15rem`): date on
top, full-width text below. The News toggle above 600px is offset by
`calc(var(--timeline-date-width) + 1rem)` with zero left padding so its label
aligns with the News text column; at 600px and below it returns to
`margin-left: 0; padding-left: 0`. Honors and competitions items are the only
timeline entries carrying `id="entry-${id}"`, kept as stable anchors with
`scroll-margin-top: 5rem`.

## Validation rules

`scripts/check-data.mjs` runs every check and reports all errors it finds:

| Rule | What is checked |
| --- | --- |
| R0 Files | `data/` contains exactly the eight agreed YAML files; nothing extra, nothing missing. |
| R1 Parse | Every file is valid YAML (errors include the line number and reason), is non-empty, and has the right top-level type. |
| R2 Shape | Required fields present and non-empty; correct types; unknown keys rejected (including retired `emoji`, `badge`, `venue_en`, `venue_zh`, unknown `profile.*` keys and `org.url_zh`). `enabled` must be a boolean. Optional `profile.scholar/orcid/cv` may be omitted, `null` or `""`; any other value must be a string and a valid `https://` URL. |
| R3 Bilingual | `*_en` / `*_zh` pairs complete; author arrays equal length; `meta.en/zh` and `ui.en/zh` both present; `ui.en` and `ui.zh` have identical key sets containing all 39 required keys. |
| R4 Dates | Date formats per file; timeline files sorted newest first by start year-month. Unquoted dates parse as numbers and are reported. |
| R5 Sections | Exactly seven fixed ids in the required order, boolean `enabled`, non-empty bilingual titles, optional `nav_en` / `nav_zh` given as a pair of non-empty strings (a lone key, `null` or empty string fails), no `emoji`. |
| R6 Glyphs | No Emoji or pictographic symbols in any string value; a bare `©` is allowed, `↗` and variation selectors are not. |
| R7 Ids and refs | Kebab-case ids; `publications` / `projects` / `honors` / `competitions` share one global id namespace (duplicates name both sources); project ids are also unique within `projects.yml`; `news.ref` must resolve to one of those four lists (the error names all four); `news.type` in its enum. An existing honors id such as `proj-2026-autonomous-region` keeps resolving to that honors entry. |
| R8 Images | `profile.avatar` and publication `image` exist under `public/images/`; an image requires positive integer width/height and both alt texts; accessory fields without an image are rejected. |
| R9 URLs | `profile.github`, the optional `profile.scholar/orcid/cv` and all non-empty structured link values are valid `https://` URLs; `org.url` equals `https://ztqing4sci.github.io/`; `profile.email` has email shape. `publications.links` allows the 8 keys `project / paper / code / arxiv / pdf / dataset / slides / video`; `projects.links` allows the 7 keys `repo / docs / demo / homepage / releases / npm / pypi`. Unknown keys fail and list the allowed set. |
| R10 Projects | `tags` is an array of non-empty unique strings; `kind` is a non-empty single line. |
| R11 Rich text and markers | Raw HTML tags rejected in every string. In rich-text fields, `parseRichText()` enforces: paired non-empty `**bold**`; non-empty `[text](url)` with URL protocols limited to `http(s)://` (parseable, non-empty hostname), `mailto:` (non-empty address) and `#anchor` (`^#[A-Za-z0-9_-]+$`); no whitespace, control characters or parentheses, quotes, angle brackets or backticks in URLs; no nesting between bold and links; malformed link attempts are errors. In plain fields, `**` and any inline-link attempt are rejected. News text follows the same rich-text rule whether or not the entry has a `ref`. |
| R12 Warnings | `about.enabled: false` warns about a missing `h1`; an enabled section with an empty list warns that it will be hidden. Warnings do not fail the check. |

On success the CLI prints one summary line, for example:

```text
Data check passed: 8 files; news=12 projects=0 publications=1 honors=4 competitions=6 education=2; visible sections=6 (about, news, publications, honors, competitions, education)
```

## Update recipes

1. **Add a news item.** Prepend an entry to `data/news.yml` with a quoted
   `date`, `text_en` and `text_zh`; optionally add `type` and a `ref` that
   matches an existing canonical id in publications, projects, honors or
   competitions. Keep the list newest first. Every entry may use `**bold**`
   and inline links; a `ref` to a publication/project that has an external
   main link adds the small external-link icon after the sentence, while
   honors/competitions and link-less targets get no icon.
2. **Add a publication.** Put the figure under `public/images/publications/`
   (WebP preferred, ≤2000px, roughly 100–300 KB), prepend an entry to
   `data/publications.yml` with `id`, `venue`, `venue_full`, optional `rank`,
   `title`, `authors_en` / `authors_zh` arrays, `links`, both summaries, and
   when illustrated `image`, `image_width`, `image_height`, `image_alt_en` and
   `image_alt_zh`. The owner's name is bolded automatically when an author item
   matches `profile.name_en` or `profile.name_zh` after trailing `*` / `†` and
   bracketed notes are stripped (the original text, markers included, is
   displayed). `venue_full` stays required in data even though the card only
   shows the short `venue` badge. `links` accepts `project`, `paper`, `code`,
   `arxiv`, `pdf`, `dataset`, `slides`, `video`, and every non-empty one
   renders a button in that order (`project` primary, the rest secondary).
   Optionally add a News entry with `ref` pointing to the new id.
3. **Add or show a project.** Open `data/projects.yml`, uncomment the template
   entry (or copy it), delete the `[]` line, and fill in `id`, `name`, `kind`,
   `summary_en`, `summary_zh`, optional `tags` and optional `links`
   (`repo` / `docs` / `demo` / `homepage` / `releases` / `npm` / `pypi` all
   render buttons when set, in that order; `repo` is primary and the other
   six are secondary). The project `id` must not collide with any
   publication, honor or competition id. Make sure
   `projects` is enabled in `data/sections.yml`. To hide all projects again,
   restore `[]` or set `enabled: false`; the section and its anchor disappear
   completely.
4. **Hide or show a section.** Toggle `enabled` for that id in
   `data/sections.yml`. A section with an empty list is hidden regardless of
   its switch; `about` depends only on its switch.
5. **Add an honor or competition.** Prepend an entry with a unique kebab-case
   `id`, quoted `date` (`YYYY.MM`) and both `text_*` fields to
   `data/honors.yml` or `data/competitions.yml`. Reference it from
   `data/news.yml` via `ref` when it is also announced: the reference is
   validated across files, but honors/competitions get no extra link or icon
   in News (the entry itself keeps its stable `id="entry-${id}"` anchor).
6. **Update education.** Edit or prepend entries in `data/education.yml` with
   `date`, optional `date_zh` when the Chinese reading differs, and both
   `text_*` fields. Newest first; no `id`.
7. **Update profile, avatar or UI copy.** Edit `data/site.yml`. Keep both
   languages in sync. To replace the portrait, drop the new image under
   `public/images/` and point `profile.avatar` at it. To change the avatar or
   a publication figure, keep the width/height in `publications.yml` equal to
   the real pixel dimensions. Add `profile.scholar`, `profile.orcid` and/or
   `profile.cv` as full `https://` URLs to show the optional hero icon links;
   leave them out to hide them.
8. **Update interface wording.** Change values in `ui.en` and `ui.zh` inside
   `data/site.yml`; never add copy to templates or scripts. Adding a new UI key
   requires adding it to `UI_KEYS` in `scripts/lib/data.mjs`, adding it to
   both languages and using it in a template. The 404 copy lives in
   `not_found_title` / `not_found_message`; the `.to-top` label is
   `back_to_top`; the 404 entry labels reuse `language_switch_text`. Changing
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
