/**
 * Section renderers: hero (about), foldable news, project cards, publication
 * cards and the unified timeline shared by honors, competitions and education.
 * Every renderer is a pure function of the already-validated data.
 */
import { escapeHtml, renderRichText } from './html.mjs';
import { icon } from './icons.mjs';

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
  const org = site.org;
  const ui = site.ui[lang];
  const name = localized(lang, profile.name_en, profile.name_zh);
  const affiliation = localized(lang, profile.affiliation_en, profile.affiliation_zh);
  const location = localized(lang, profile.location_en, profile.location_zh);
  const intro = localized(lang, profile.intro_en, profile.intro_zh);

  const links = [
    `            <a class="hero-link" href="mailto:${escapeHtml(profile.email)}">${icon('mail')}${escapeHtml(ui.hero_email)}</a>`,
    `            <a class="hero-link" href="${escapeHtml(profile.github)}" ${EXTERNAL_ATTRS}>${icon('github')}${escapeHtml(ui.hero_github)}</a>`,
    `            <a class="hero-link" href="${escapeHtml(org.url)}" ${EXTERNAL_ATTRS}>${escapeHtml(ui.hero_org)}${icon('external')}</a>`,
  ].join('\n');

  return `    <section id="about" class="hero" aria-labelledby="about-title">
      <div class="hero-inner">
        <div class="hero-info">
          <h1 class="hero-name" id="about-title">${escapeHtml(name)}</h1>
          <p class="hero-affiliation">${escapeHtml(affiliation)} · ${escapeHtml(location)}</p>
          <p class="hero-intro">${renderRichText(intro)}</p>
          <nav class="hero-links" aria-label="${escapeHtml(ui.hero_links_label)}">
${links}
          </nav>
        </div>
        <img class="hero-avatar" src="${escapeHtml(profile.avatar)}" width="120" height="120" alt="${escapeHtml(name)}">
      </div>
    </section>`;
}

/* ------------------------------ Shared timeline --------------------------- */

function renderTimelineItems(items, { lang, dateOf }) {
  return items.map((item) => {
    const text = localized(lang, item.text_en, item.text_zh);
    return `        <li class="timeline-item"><span class="timeline-date">${escapeHtml(dateOf(item))}</span><p class="timeline-text">${renderRichText(text)}</p></li>`;
  }).join('\n');
}

/* ---------------------------------- News ---------------------------------- */

function renderNews({ lang, data, section }) {
  const ui = data.site.ui[lang];
  const items = renderTimelineItems(data.news, { lang, dateOf: (item) => item.date });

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

function renderProjects({ lang, data, section }) {
  const ui = data.site.ui[lang];
  const buttonSpecs = [
    { key: 'repo', className: 'btn-primary', label: ui.project_repo },
    { key: 'docs', className: 'btn-secondary', label: ui.project_docs },
    { key: 'demo', className: 'btn-secondary', label: ui.project_demo },
  ];

  const cards = data.projects.map((project) => {
    const id = escapeHtml(project.id);
    const summary = localized(lang, project.summary_en, project.summary_zh);
    const tags = Array.isArray(project.tags) ? project.tags : [];
    const links = project.links && typeof project.links === 'object' ? project.links : {};

    let tagRow = '';
    if (tags.length > 0) {
      const tagItems = tags.map((tag) => `            <li class="tag">${escapeHtml(tag)}</li>`).join('\n');
      tagRow = `\n          <ul class="project-tags">\n${tagItems}\n          </ul>`;
    }

    const actions = [];
    for (const spec of buttonSpecs) {
      const href = nonEmpty(links[spec.key]);
      if (!href) continue;
      actions.push(`            <a class="btn ${spec.className}" href="${escapeHtml(href)}" ${EXTERNAL_ATTRS}>${escapeHtml(spec.label)}${icon('external')}</a>`);
    }
    const actionRow = actions.length > 0
      ? `\n          <div class="project-card__actions">\n${actions.join('\n')}\n          </div>`
      : '';

    return `        <article class="project-card" aria-labelledby="project-title-${id}">
          <div class="project-card__head">
            <h3 class="project-card__title" id="project-title-${id}">${escapeHtml(project.name)}</h3>
            <span class="tag tag--kind">${escapeHtml(project.kind)}</span>
          </div>
          <p class="project-card__summary">${renderRichText(summary)}</p>${tagRow}${actionRow}
        </article>`;
  }).join('\n');

  return `    <section id="projects" class="section" aria-labelledby="projects-title">
${renderSectionHead({ id: 'projects', title: sectionTitle(section, lang) })}
      <div class="projects-grid">
${cards}
      </div>
    </section>`;
}

/* ------------------------------ Publications ------------------------------ */

function renderPublications({ lang, data, section }) {
  const site = data.site;
  const ui = site.ui[lang];
  const nameEn = site.profile.name_en;
  const separator = lang === 'en' ? ', ' : '，';
  const moreLink = `<a class="section-more" href="${escapeHtml(site.org.url)}" ${EXTERNAL_ATTRS}>${escapeHtml(ui.publications_more)}${icon('external')}</a>`;

  const cards = data.publications.map((publication) => {
    const links = publication.links && typeof publication.links === 'object' ? publication.links : {};
    const projectHref = nonEmpty(links.project);
    const paperHref = nonEmpty(links.paper);
    const codeHref = nonEmpty(links.code);
    // The project page is the preferred target; fall back to the paper, then to plain text.
    const mediaHref = projectHref || paperHref;
    const titleHref = mediaHref;
    const id = escapeHtml(publication.id);

    let media = '';
    const image = nonEmpty(publication.image);
    if (image) {
      const alt = localized(lang, publication.image_alt_en, publication.image_alt_zh);
      const figure = `<figure class="figure-frame"><img src="${escapeHtml(image)}" width="${escapeHtml(publication.image_width)}" height="${escapeHtml(publication.image_height)}" alt="${escapeHtml(alt)}" decoding="async"></figure>`;
      const inner = mediaHref
        ? `<a class="paper-card__media-link" href="${escapeHtml(mediaHref)}" ${EXTERNAL_ATTRS}>${figure}</a>`
        : figure;
      media = `\n        <div class="paper-card__media">\n          ${inner}\n        </div>`;
    }

    const titleText = escapeHtml(publication.title);
    const titleHtml = titleHref
      ? `<a href="${escapeHtml(titleHref)}" ${EXTERNAL_ATTRS}>${titleText}</a>`
      : titleText;

    const authors = localized(lang, publication.authors_en, publication.authors_zh)
      .map((author) => {
        const safe = escapeHtml(author);
        return author === nameEn ? `<strong>${safe}</strong>` : safe;
      })
      .join(separator);

    const rank = nonEmpty(publication.rank);
    const rankTag = rank ? `\n              <span class="venue-tag">${escapeHtml(rank)}</span>` : '';

    const actions = [];
    if (projectHref) {
      actions.push(`            <a class="btn btn-primary" href="${escapeHtml(projectHref)}" ${EXTERNAL_ATTRS}>${escapeHtml(ui.publication_project)}${icon('arrow-right')}</a>`);
    }
    if (paperHref) {
      actions.push(`            <a class="btn btn-secondary" href="${escapeHtml(paperHref)}" ${EXTERNAL_ATTRS}>${escapeHtml(ui.publication_paper)}${icon('external')}</a>`);
    }
    if (codeHref) {
      actions.push(`            <a class="btn btn-secondary" href="${escapeHtml(codeHref)}" ${EXTERNAL_ATTRS}>${escapeHtml(ui.publication_code)}${icon('external')}</a>`);
    }
    const actionRow = actions.length > 0
      ? `\n          <div class="paper-card__actions">\n${actions.join('\n')}\n          </div>`
      : '';

    const summary = localized(lang, publication.summary_en, publication.summary_zh);

    return `        <article class="paper-card paper-card--row" aria-labelledby="publication-title-${id}">${media}
          <div class="paper-card__body">
            <div class="paper-card__badges">
              <span class="paper-venue">${escapeHtml(publication.venue)}</span>${rankTag}
            </div>
            <h3 class="paper-card__title" id="publication-title-${id}">${titleHtml}</h3>
            <p class="paper-card__authors">${authors}</p>
            <p class="paper-card__meta">${escapeHtml(publication.venue_full)}</p>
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
  const list = renderTimelineItems(items, { lang, dateOf });
  return `    <section id="${escapeHtml(section.id)}" class="section" aria-labelledby="${escapeHtml(section.id)}-title">
${renderSectionHead({ id: section.id, title: sectionTitle(section, lang) })}
      <ol class="timeline">
${list}
      </ol>
    </section>`;
}

/**
 * Render every visible section in sections.yml order.
 *
 * @param {{lang: 'en'|'zh', data: object, visibleSections: Array<object>}} context
 * @returns {string}
 */
export function renderSections({ lang, data, visibleSections }) {
  if (!['en', 'zh'].includes(lang)) throw new Error(`Unknown language: ${lang}`);
  return visibleSections.map((section) => {
    switch (section.id) {
      case 'about': return renderHero({ lang, data });
      case 'news': return renderNews({ lang, data, section });
      case 'projects': return renderProjects({ lang, data, section });
      case 'publications': return renderPublications({ lang, data, section });
      case 'honors':
      case 'competitions':
      case 'education': return renderTimelineSection({ lang, data, section });
      default: throw new Error(`Unknown section id: ${section.id}`);
    }
  }).join('\n');
}
