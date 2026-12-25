/**
 * Section renderers: hero (about), foldable news, project cards, publication
 * cards and the unified timeline shared by honors, competitions and education.
 * Every renderer is a pure function of the already-validated data.
 */
import { escapeHtml, renderRichText } from './html.mjs';
import { icon } from './icons.mjs';
import { localizedOrgUrl, orgForRole } from './chrome.mjs';
import { formatStat, formatVersionStat, versionSource } from '../../scripts/lib/stats.mjs';

const EXTERNAL_ATTRS = 'target="_blank" rel="noopener noreferrer"';

function localized(lang, english, chinese) {
  return lang === 'en' ? english : chinese;
}

function sectionTitle(section, lang) {
  return lang === 'en' ? section.title_en : section.title_zh;
}

/** Non-empty optional string, or '' when the field is unset. */
function nonEmpty(value) {
  return typeof value === 'string' && value.trim() !== '' ? value : '';
}

/**
 * Resolve one validated project link for the current page language. A plain
 * string is already language-neutral; a bilingual `{ en, zh }` map picks the
 * current language. Anything else (missing, null, empty) yields ''.
 *
 * @param {unknown} value Raw link value from data/projects.yml.
 * @param {'en'|'zh'} lang Page language.
 * @returns {string}
 */
function localizedLink(value, lang) {
  if (typeof value === 'string') return value.trim() !== '' ? value : '';
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const chosen = value[lang];
    return typeof chosen === 'string' && chosen.trim() !== '' ? chosen : '';
  }
  return '';
}

function renderSectionHead({ id, title, more = '' }) {
  const moreLine = more ? `\n        ${more}` : '';
  return `      <div class="section-head">
        <h2 class="section-title" id="${escapeHtml(id)}-title">${escapeHtml(title)}</h2>
        <span class="section-rule" aria-hidden="true"></span>${moreLine}
      </div>`;
}

/* ------------------------------- Hero (#about) ---------------------------- */

function renderHero({ lang, data }) {
  const site = data.site;
  const profile = site.profile;
  const ui = site.ui[lang];
  const name = localized(lang, profile.name_en, profile.name_zh);
  const affiliation = localized(lang, profile.affiliation_en, profile.affiliation_zh);
  const location = localized(lang, profile.location_en, profile.location_zh);
  const intro = localized(lang, profile.intro_en, profile.intro_zh);

  // Fixed order: Email -> GitHub -> Scholar -> ORCID -> CV -> each organisation
  // in site.orgs order. The three academic links are optional and render only
  // when configured.
  const links = [
    `            <a class="hero-link" href="mailto:${escapeHtml(profile.email)}">${icon('mail')}${escapeHtml(ui.hero_email)}</a>`,
    `            <a class="hero-link" href="${escapeHtml(profile.github)}" ${EXTERNAL_ATTRS}>${icon('github')}${escapeHtml(ui.hero_github)}</a>`,
  ];
  const optionalLinks = [
    ['scholar', 'scholar', 'hero_scholar'],
    ['orcid', 'orcid', 'hero_orcid'],
    ['cv', 'cv', 'hero_cv'],
  ];
  for (const [field, iconName, uiKey] of optionalLinks) {
    const href = nonEmpty(profile[field]);
    if (!href) continue;
    links.push(`            <a class="hero-link" href="${escapeHtml(href)}" ${EXTERNAL_ATTRS}>${icon(iconName)}${escapeHtml(ui[uiKey])}</a>`);
  }
  for (const org of site.orgs) {
    links.push(`            <a class="hero-link" href="${escapeHtml(localizedOrgUrl(org, lang))}" ${EXTERNAL_ATTRS}>${escapeHtml(org.name)}${icon('external')}</a>`);
  }

  return `    <section id="about" class="hero" aria-labelledby="about-title">
      <div class="hero-inner">
        <img class="hero-avatar" src="${escapeHtml(profile.avatar)}" width="156" height="156" alt="${escapeHtml(name)}" fetchpriority="high">
        <div class="hero-info">
          <h1 class="hero-name" id="about-title">${escapeHtml(name)}</h1>
          <p class="hero-affiliation">${escapeHtml(affiliation)} · ${escapeHtml(location)}</p>
          <p class="hero-intro">${renderRichText(intro)}</p>
          <nav class="hero-links" aria-label="${escapeHtml(ui.hero_links_label)}">
${links.join('\n')}
          </nav>
        </div>
      </div>
    </section>`;
}

/* ------------------------------ Shared timeline --------------------------- */

/**
 * Render one `<li class="timeline-item">`. `id` is optional and already
 * unescaped (e.g. `entry-${item.id}` for honors/competitions); it is escaped
 * here before it reaches the attribute.
 */
function renderTimelineItem({ date, body, id = '' }) {
  const idAttr = id ? ` id="${escapeHtml(id)}"` : '';
  return `        <li class="timeline-item"${idAttr}><span class="timeline-date">${escapeHtml(date)}</span><p class="timeline-text">${body}</p></li>`;
}

function renderTimelineItems(items, { lang, dateOf, itemIdOf }) {
  return items.map((item) => {
    const text = localized(lang, item.text_en, item.text_zh);
    return renderTimelineItem({
      date: dateOf(item),
      body: renderRichText(text),
      id: itemIdOf ? itemIdOf(item) : '',
    });
  }).join('\n');
}

/* --------------------------- News target resolution ----------------------- */

/**
 * Build the unambiguous news.ref target index across the four id-bearing
 * lists. A duplicate id is a validation error; if validation was bypassed the
 * renderer refuses to guess and throws.
 *
 * @param {Record<string, any>} data Validated data map.
 * @returns {Map<string, {kind: string, item: object}>}
 */
export function buildNewsTargetIndex(data) {
  const index = new Map();
  for (const kind of ['publications', 'projects', 'honors', 'competitions']) {
    const list = Array.isArray(data[kind]) ? data[kind] : [];
    for (const item of list) {
      if (!item || typeof item.id !== 'string' || item.id === '') continue;
      if (index.has(item.id)) {
        throw new Error(`duplicate content id "${item.id}" across publications / projects / honors / competitions`);
      }
      index.set(item.id, { kind, item });
    }
  }
  return index;
}

/**
 * Resolve one news item's optional external detail link.
 *
 * `news.ref` is cross-file metadata: the validator requires every ref to
 * resolve to an id in publications / projects / honors / competitions. At
 * render time it only produces a quiet external-link icon after the sentence
 * when the target has an external main link:
 *
 * - publications: links.project, else links.paper.
 * - projects: links.repo, else links.homepage. Both may be a plain URL or a
 *   bilingual `{ en, zh }` map; the URL for the page language is used.
 * - honors / competitions, or a target with none of those links: null (no
 *   link and no icon; the news text always stays neutral body text).
 *
 * The link does not depend on whether the target section is visible, because
 * it points at an external page rather than a page anchor. No ref or an
 * unknown ref also returns null.
 *
 * @param {object} item News entry.
 * @param {Map<string, {kind: string, item: object}>} index From buildNewsTargetIndex().
 * @param {'en'|'zh'} [lang='en'] Page language used to resolve bilingual project links.
 * @returns {{href: string, external: true, label: string}|null}
 */
export function resolveNewsTarget(item, index, lang = 'en') {
  if (!item || typeof item.ref !== 'string' || item.ref === '') return null;
  if (!(index instanceof Map)) return null;
  const entry = index.get(item.ref);
  if (!entry) return null;
  const target = entry.item;

  if (entry.kind === 'publications') {
    const links = target.links && typeof target.links === 'object' ? target.links : {};
    const href = nonEmpty(links.project) || nonEmpty(links.paper);
    if (!href) return null;
    return { href, external: true, label: nonEmpty(target.title) || target.id };
  }
  if (entry.kind === 'projects') {
    const links = target.links && typeof target.links === 'object' ? target.links : {};
    const href = localizedLink(links.repo, lang) || localizedLink(links.homepage, lang);
    if (!href) return null;
    return { href, external: true, label: nonEmpty(target.name) || target.id };
  }
  return null;
}

/* ---------------------------------- News ---------------------------------- */

function renderNews({ lang, data, section }) {
  const ui = data.site.ui[lang];
  const index = buildNewsTargetIndex(data);

  const items = data.news.map((item) => {
    const text = localized(lang, item.text_en, item.text_zh);
    // The news sentence always stays ordinary body text (var(--text-body)),
    // whether or not it carries a ref; inline links are rendered as usual.
    const rich = renderRichText(text);
    // A referencing sentence only gets a quiet external-link icon appended
    // when the referenced publication/project has an external main link.
    // The icon is a sibling anchor after the rich text, never nested in it.
    const target = nonEmpty(item.ref) ? resolveNewsTarget(item, index, lang) : null;
    const refLink = target
      ? `<a class="news-ref-link" href="${escapeHtml(target.href)}" ${EXTERNAL_ATTRS} aria-label="${escapeHtml(target.label)}" title="${escapeHtml(target.label)}">${icon('external')}</a>`
      : '';
    return renderTimelineItem({ date: item.date, body: `${rich}${refLink}` });
  }).join('\n');

  let toggle = '';
  if (data.news.length > 5) {
    toggle = `
      <button type="button" class="news-toggle" data-news-toggle aria-controls="news-list" aria-expanded="false" data-label-expand="${escapeHtml(ui.news_expand)}" data-label-collapse="${escapeHtml(ui.news_collapse)}" hidden><span data-news-toggle-label>${escapeHtml(ui.news_expand)}</span>${icon('chevron-down', ' data-news-icon="expand"')}${icon('chevron-up', ' data-news-icon="collapse" hidden')}</button>`;
  }

  return `    <section id="news" class="section" aria-labelledby="news-title">
${renderSectionHead({ id: 'news', title: sectionTitle(section, lang) })}
      <ol class="timeline news-list" id="news-list" data-news-list>
${items}
      </ol>${toggle}
    </section>`;
}

/* -------------------------------- Projects -------------------------------- */

/**
 * Render the project card grid. Each card opens with a `.project-card__meta`
 * row: the kind tag on the left and, when the local stats cache holds usable
 * data for the project's single version source (`npm_package`,
 * `github_release` or `github_tag_prefix`), a `.project-card__stat` on the
 * right. npm stats link to `links.npm` (or a plain span when absent) and carry
 * `data-package-stats`; GitHub version stats link to `links.releases`
 * (`github_release`) or `links.source` / `links.repo` / `links.homepage`
 * (`github_tag_prefix`), falling back to a span, and carry
 * `data-version-stats`. The Projects "more" link points at
 * `profile.github` with `ui.projects_more`. Project summaries are plain
 * text: they are escaped directly and never parsed as rich text.
 *
 * The project title links to `links.homepage`, falling back to `links.repo`;
 * when both are unset it stays plain text. A title link with a configured
 * `icon` renders that 22x22 brand icon before the title text. Buttons follow
 * buttonSpecs: `homepage` is the primary arrow-right button, while `repo`,
 * `docs`, `demo`, `npm`, `pypi` and `releases` are secondary external-link
 * buttons.
 *
 * @param {{lang: 'en'|'zh', data: object, section: object, stats?: Record<string, object>}} context
 *   `stats` is the normalized map from publishedStats(); missing entries
 *   simply omit the stat line.
 * @returns {string}
 */
function renderProjects({ lang, data, section, stats = {} }) {
  const site = data.site;
  const ui = site.ui[lang];
  const statsMap = stats && typeof stats === 'object' ? stats : {};
  const moreLink = `<a class="section-more" href="${escapeHtml(site.profile.github)}" ${EXTERNAL_ATTRS}>${escapeHtml(ui.projects_more)}${icon('external')}</a>`;
  const buttonSpecs = [
    { key: 'homepage', className: 'btn-primary', label: ui.project_homepage, iconName: 'arrow-right' },
    { key: 'repo', className: 'btn-secondary', label: ui.project_repo, iconName: 'external' },
    { key: 'docs', className: 'btn-secondary', label: ui.project_docs, iconName: 'external' },
    { key: 'demo', className: 'btn-secondary', label: ui.project_demo, iconName: 'external' },
    { key: 'npm', className: 'btn-secondary', label: ui.project_npm, iconName: 'external' },
    { key: 'pypi', className: 'btn-secondary', label: ui.project_pypi, iconName: 'external' },
    { key: 'releases', className: 'btn-secondary', label: ui.project_releases, iconName: 'external' },
  ];

  const cards = data.projects.map((project) => {
    const id = escapeHtml(project.id);
    const summary = localized(lang, project.summary_en, project.summary_zh);
    const tags = Array.isArray(project.tags) ? project.tags : [];
    const links = project.links && typeof project.links === 'object' ? project.links : {};

    const source = versionSource(project);
    const statsKey = source?.key;
    const statEntry = statsKey && Object.prototype.hasOwnProperty.call(statsMap, statsKey)
      ? statsMap[statsKey]
      : null;
    const statText = !source
      ? null
      : source.type === 'npm_package'
        ? formatStat(statEntry, lang)
        : formatVersionStat(statEntry, lang);
    let statHref = '';
    if (source?.type === 'npm_package') {
      statHref = localizedLink(links.npm, lang);
    } else if (source?.type === 'github_release') {
      statHref = localizedLink(links.releases, lang) || localizedLink(links.repo, lang) || localizedLink(links.homepage, lang);
    } else if (source?.type === 'github_tag_prefix') {
      statHref = localizedLink(links.source, lang) || localizedLink(links.repo, lang) || localizedLink(links.homepage, lang);
    }
    let metaAttrs = '';
    let statLine = '';
    if (statText && statsKey) {
      metaAttrs = ` ${source.type === 'npm_package' ? 'data-package-stats' : 'data-version-stats'}="${escapeHtml(statsKey)}"`;
      statLine = statHref
        ? `\n            <a class="project-card__stat" href="${escapeHtml(statHref)}" ${EXTERNAL_ATTRS}>${escapeHtml(statText)}</a>`
        : `\n            <span class="project-card__stat">${escapeHtml(statText)}</span>`;
    }

    let tagRow = '';
    if (tags.length > 0) {
      const tagItems = tags.map((tag) => `            <li class="tag">${escapeHtml(tag)}</li>`).join('\n');
      tagRow = `\n          <ul class="project-tags">\n${tagItems}\n          </ul>`;
    }

    const actions = [];
    for (const spec of buttonSpecs) {
      const href = localizedLink(links[spec.key], lang);
      if (!href) continue;
      actions.push(`            <a class="btn ${spec.className}" href="${escapeHtml(href)}" ${EXTERNAL_ATTRS}>${escapeHtml(spec.label)}${icon(spec.iconName)}</a>`);
    }
    const actionRow = actions.length > 0
      ? `\n          <div class="project-card__actions">\n${actions.join('\n')}\n          </div>`
      : '';

    const titleHref = localizedLink(links.homepage, lang) || localizedLink(links.repo, lang);
    const iconPath = nonEmpty(project.icon);
    const titleIcon = iconPath
      ? `<img class="project-card__icon" src="${escapeHtml(iconPath)}" alt="" width="22" height="22" decoding="async">`
      : '';
    const titleHtml = titleHref
      ? `<a href="${escapeHtml(titleHref)}" ${EXTERNAL_ATTRS}>${titleIcon}${escapeHtml(project.name)}</a>`
      : escapeHtml(project.name);

    return `        <article class="project-card" aria-labelledby="project-title-${id}">
          <div class="project-card__meta"${metaAttrs}>
            <span class="tag tag--kind">${escapeHtml(project.kind)}</span>${statLine}
          </div>
          <h3 class="project-card__title" id="project-title-${id}">${titleHtml}</h3>
          <p class="project-card__summary">${escapeHtml(summary)}</p>${tagRow}${actionRow}
        </article>`;
  }).join('\n');

  return `    <section id="projects" class="section" aria-labelledby="projects-title">
${renderSectionHead({ id: 'projects', title: sectionTitle(section, lang), more: moreLink })}
      <div class="projects-grid">
${cards}
      </div>
    </section>`;
}

/* ------------------------------ Publications ------------------------------ */

/**
 * Normalize an author name for the owner-highlight test: repeatedly strip
 * trailing * / † markers and one trailing half- or full-width bracketed note
 * (neither nested), then surrounding whitespace. The displayed author string
 * is never changed — only this normalized copy is compared.
 *
 * Examples: "Tongqing Zhu* (supervisor)" and "Tongqing Zhu (共同一作)*" both
 * normalize to "Tongqing Zhu"; "Tongqing Zhu et al.", "†Tongqing Zhu" and
 * "Tongqing  Zhu" do not.
 *
 * @param {unknown} value Author entry as written in data.
 * @returns {string}
 */
export function normalizeAuthorName(value) {
  let name = String(value).trim();
  let previous;
  do {
    previous = name;
    name = name.replace(/\s*(?:[*†]\s*)+$/, '');
    name = name.replace(/\s*(?:\([^()]*\)|（[^（）]*）)$/, '');
    name = name.trim();
  } while (name !== previous);
  return name;
}

/**
 * Whether an author entry denotes the site owner. Matches the normalized
 * name exactly (case-sensitive) against profile.name_en and profile.name_zh,
 * independent of the current page language.
 *
 * @param {unknown} author Author entry.
 * @param {{name_en?: string, name_zh?: string}} profile Site profile.
 * @returns {boolean}
 */
export function isOwnerAuthor(author, profile) {
  if (!profile) return false;
  const normalized = normalizeAuthorName(author);
  const names = [profile.name_en, profile.name_zh]
    .filter((name) => typeof name === 'string' && name.trim() !== '')
    .map((name) => name.trim());
  return names.includes(normalized);
}

function renderPublications({ lang, data, section }) {
  const site = data.site;
  const ui = site.ui[lang];
  const separator = lang === 'en' ? ', ' : '，';
  const moreLink = `<a class="section-more" href="${escapeHtml(localizedOrgUrl(orgForRole(site, 'publications'), lang))}" ${EXTERNAL_ATTRS}>${escapeHtml(ui.publications_more)}${icon('external')}</a>`;
  const buttonSpecs = [
    { key: 'project', className: 'btn-primary', label: ui.publication_project, iconName: 'arrow-right' },
    { key: 'paper', className: 'btn-secondary', label: ui.publication_paper, iconName: 'external' },
    { key: 'code', className: 'btn-secondary', label: ui.publication_code, iconName: 'external' },
    { key: 'arxiv', className: 'btn-secondary', label: ui.publication_arxiv, iconName: 'external' },
    { key: 'pdf', className: 'btn-secondary', label: ui.publication_pdf, iconName: 'external' },
    { key: 'dataset', className: 'btn-secondary', label: ui.publication_dataset, iconName: 'external' },
    { key: 'slides', className: 'btn-secondary', label: ui.publication_slides, iconName: 'external' },
    { key: 'video', className: 'btn-secondary', label: ui.publication_video, iconName: 'external' },
  ];

  const cards = data.publications.map((publication) => {
    const links = publication.links && typeof publication.links === 'object' ? publication.links : {};
    const projectHref = nonEmpty(links.project);
    const paperHref = nonEmpty(links.paper);
    // The project page is the preferred target; fall back to the paper, then to plain text.
    const mediaHref = projectHref || paperHref;
    const titleHref = mediaHref;
    const id = escapeHtml(publication.id);

    let media = '';
    const image = nonEmpty(publication.image);
    if (image) {
      const alt = localized(lang, publication.image_alt_en, publication.image_alt_zh);
      const figure = `<figure class="figure-frame"><img src="${escapeHtml(image)}" width="${escapeHtml(publication.image_width)}" height="${escapeHtml(publication.image_height)}" alt="${escapeHtml(alt)}" decoding="async" loading="lazy"></figure>`;
      const inner = mediaHref
        ? `<a class="paper-card__media-link" href="${escapeHtml(mediaHref)}" ${EXTERNAL_ATTRS}>${figure}</a>`
        : figure;
      media = `\n        <div class="paper-card__media">\n          ${inner}\n        </div>`;
    }

    const titleText = escapeHtml(publication.title);
    const titleHtml = titleHref
      ? `<a href="${escapeHtml(titleHref)}" ${EXTERNAL_ATTRS}>${titleText}</a>`
      : titleText;

    // Owner highlight: compare the normalized name against both configured
    // names, but always show the author entry exactly as written.
    const authors = localized(lang, publication.authors_en, publication.authors_zh)
      .map((author) => {
        const safe = escapeHtml(author);
        const label = isOwnerAuthor(author, site.profile) ? `<strong>${safe}</strong>` : safe;
        return `<span class="author">${label}</span>`;
      })
      .join(separator);

    const rank = nonEmpty(publication.rank);
    const rankTag = rank ? `\n              <span class="venue-tag">${escapeHtml(rank)}</span>` : '';

    const actions = [];
    for (const spec of buttonSpecs) {
      const href = nonEmpty(links[spec.key]);
      if (!href) continue;
      actions.push(`            <a class="btn ${spec.className}" href="${escapeHtml(href)}" ${EXTERNAL_ATTRS}>${escapeHtml(spec.label)}${icon(spec.iconName)}</a>`);
    }
    const actionRow = actions.length > 0
      ? `\n          <div class="paper-card__actions">\n${actions.join('\n')}\n          </div>`
      : '';

    const summary = localized(lang, publication.summary_en, publication.summary_zh);

    // venue_full stays in the data contract (required) but is no longer
    // rendered: the short venue badge already carries the venue on the card.
    return `        <article class="paper-card paper-card--row" aria-labelledby="publication-title-${id}">${media}
          <div class="paper-card__body">
            <div class="paper-card__badges">
              <span class="paper-venue">${escapeHtml(publication.venue)}</span>${rankTag}
            </div>
            <h3 class="paper-card__title" id="publication-title-${id}">${titleHtml}</h3>
            <p class="paper-card__authors">${authors}</p>
            <p class="paper-card__summary">${renderRichText(summary)}</p>${actionRow}
          </div>
        </article>`;
  }).join('\n');

  return `    <section id="publications" class="section" aria-labelledby="publications-title">
${renderSectionHead({ id: 'publications', title: sectionTitle(section, lang), more: moreLink })}
      <div class="paper-list">
${cards}
      </div>
    </section>`;
}

/* ---------------------- Honors, competitions, education ------------------- */

function renderTimelineSection({ lang, data, section }) {
  const items = data[section.id];
  const dateOf = section.id === 'education'
    ? ((item) => (lang === 'zh' && nonEmpty(item.date_zh) ? item.date_zh : item.date))
    : ((item) => item.date);
  // Honors and competitions carry stable entry anchors (`entry-${id}`) for
  // deep links; News no longer targets them, but the ids stay stable. The
  // entry- prefix keeps them clear of section ids (about, news, …) and card
  // title ids. Education and News never emit item ids.
  const itemIdOf = section.id === 'education' ? undefined : ((item) => `entry-${item.id}`);
  const list = renderTimelineItems(items, { lang, dateOf, itemIdOf });
  // Only Education has date ranges (YYYY.MM - YYYY.MM); its list widens the
  // date column through .timeline--range. Other timelines use the 5.5rem
  // default sized for YYYY.MM.
  const listClassName = section.id === 'education' ? 'timeline timeline--range' : 'timeline';
  return `    <section id="${escapeHtml(section.id)}" class="section" aria-labelledby="${escapeHtml(section.id)}-title">
${renderSectionHead({ id: section.id, title: sectionTitle(section, lang) })}
      <ol class="${listClassName}">
${list}
      </ol>
    </section>`;
}

/**
 * Render every visible section in sections.yml order.
 *
 * @param {{lang: 'en'|'zh', data: object, visibleSections: Array<object>, stats?: Record<string, object>}} context
 *   `stats` carries normalized npm metrics from publishedStats(); project
 *   cards omit their stat line when an entry is absent.
 * @returns {string}
 */
export function renderSections({ lang, data, visibleSections, stats = {} }) {
  if (!['en', 'zh'].includes(lang)) throw new Error(`Unknown language: ${lang}`);
  return visibleSections.map((section) => {
    switch (section.id) {
      case 'about': return renderHero({ lang, data });
      case 'news': return renderNews({ lang, data, section });
      case 'projects': return renderProjects({ lang, data, section, stats });
      case 'publications': return renderPublications({ lang, data, section });
      case 'honors':
      case 'competitions':
      case 'education': return renderTimelineSection({ lang, data, section });
      default: throw new Error(`Unknown section id: ${section.id}`);
    }
  }).join('\n');
}
