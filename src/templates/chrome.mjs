/**
 * Document chrome: <head>, sticky site header, minimal footer, the shared
 * theme toggle, the back-to-top button and the localized organisation URLs.
 * Pure functions of (lang, data, visibleSections, bootScript); no I/O.
 *
 * Stylesheets load in Folio order: tokens -> base -> card-row -> card-grid ->
 * profile. The vendor scripts (theme, nav, to-top, language) are synced from
 * Ztqing4Agents/Skills and keep the same output names under /assets/js/.
 */
import { escapeHtml } from './html.mjs';
import { icon, FAVICON_DATA_URI, brandMarkSvg } from './icons.mjs';

/** Per-language route and metadata facts. The two pages are static routes. */
export const LANG_CONFIG = Object.freeze({
  en: Object.freeze({ htmlLang: 'en', path: '/', ogLocale: 'en_US', switchTo: 'zh' }),
  zh: Object.freeze({ htmlLang: 'zh-CN', path: '/zh/', ogLocale: 'zh_CN', switchTo: 'en' }),
});

/**
 * Localized URL of one organisation site from data/site.yml `orgs`. `org.url`
 * is the validated https root URL ending with "/"; Chinese pages join its
 * `zh/` reading. The hero, footer and the Publications / Projects "more"
 * links all use this function, so Chinese pages link to `/zh/` everywhere.
 *
 * @param {{url: string}} org Validated entry of data/site.yml `orgs`.
 * @param {'en'|'zh'} lang Page language.
 * @returns {string}
 */
export function localizedOrgUrl(org, lang) {
  return lang === 'zh' ? `${org.url}zh/` : org.url;
}

/**
 * Pick the single organisation entry that owns a role. Roles are optional on
 * org entries and validation requires only `publications` (the Projects
 * "more" link points at profile.github instead); a role that is absent or
 * duplicated, or a caller that bypassed validation, makes the renderer
 * refuse to guess and throw.
 *
 * @param {{orgs?: Array<{role?: string}>}} site Validated data.site.
 * @param {string} role Role to look up, such as `publications`.
 * @returns {{id: string, name: string, url: string, role: string}}
 */
export function orgForRole(site, role) {
  const orgs = site && Array.isArray(site.orgs) ? site.orgs : [];
  const matches = orgs.filter((org) => org && org.role === role);
  if (matches.length !== 1) {
    throw new Error(`site.orgs must contain exactly one entry with role "${role}" (found ${matches.length})`);
  }
  return matches[0];
}

/**
 * Render the single three-state theme toggle button. Labels come from the
 * ui map and are read by the vendor theme controller (src/js/vendor/theme.js,
 * copied to /assets/js/theme.js) through data-label-system|light|dark; the
 * button matches its `[data-theme-toggle]` / `[data-theme-icon]` contract and
 * its icons follow data-theme-preference.
 *
 * @param {Record<string, string>} ui The ui.en or ui.zh map.
 * @returns {string}
 */
export function renderThemeToggle(ui) {
  return `<button type="button" class="theme-toggle" data-theme-toggle data-theme-preference="system" data-label-system="${escapeHtml(ui.theme_system)}" data-label-light="${escapeHtml(ui.theme_light)}" data-label-dark="${escapeHtml(ui.theme_dark)}" title="${escapeHtml(ui.theme_system)}" aria-label="${escapeHtml(ui.theme_system)}">
          ${icon('monitor', ' data-theme-icon="system"')}
          ${icon('sun', ' data-theme-icon="light" hidden')}
          ${icon('moon', ' data-theme-icon="dark" hidden')}
        </button>`;
}

/**
 * Render the optional back-to-top button. It has no `hidden` attribute: CSS
 * keeps it transparent, non-interactive and unfocusable, so without
 * JavaScript it never appears. The vendor to-top script (src/js/vendor/to-top.js,
 * copied to /assets/js/to-top.js) selects `[data-to-top]` and toggles
 * `is-visible` once the viewport has scrolled past its threshold. Visible copy
 * is ui.back_to_top.
 *
 * @param {Record<string, string>} ui The ui.en or ui.zh map.
 * @returns {string}
 */
export function renderToTop(ui) {
  return `  <button type="button" class="to-top" data-to-top aria-label="${escapeHtml(ui.back_to_top)}" title="${escapeHtml(ui.back_to_top)}">${icon('arrow-up')}</button>`;
}

/** A built CSS/JS URL must carry an 8-hex-digit content version. */
const ASSET_VERSION_PATTERN = /^[0-9a-f]{8}$/;

/**
 * Build the root-absolute URL of a built CSS/JS asset with its content
 * version: `/assets/css/tokens.css?v=1a2b3c4d`. Throws when the caller forgot
 * to pass the version for this asset, so an unversioned reference can never
 * be rendered silently.
 *
 * @param {Record<string, string>} assetVersions Output-relative path -> hash.
 * @param {string} assetPath Output-relative path, e.g. `assets/css/tokens.css`.
 * @returns {string}
 */
export function assetUrl(assetVersions, assetPath) {
  const version = assetVersions && Object.prototype.hasOwnProperty.call(assetVersions, assetPath)
    ? assetVersions[assetPath]
    : undefined;
  if (typeof version !== 'string' || !ASSET_VERSION_PATTERN.test(version)) {
    throw new Error(`missing or invalid asset version for /${assetPath}`);
  }
  return `/${assetPath}?v=${version}`;
}

/**
 * Render everything that lives inside <head>.
 * Order is a hard contract: charset -> viewport -> theme-color -> synchronous
 * theme boot script -> metadata -> icons/manifest -> stylesheets -> noscript
 * -> deferred scripts -> speculation rules. Zero-FOUC needs the boot script before any CSS; the
 * boot script comes from src/js/vendor/theme-boot.js and shares the storage
 * key `folio.theme` with src/js/vendor/theme.js. The last element only accepts
 * same-origin page prefetches, excluding static assets, PDF files and downloads.
 *
 * @param {{lang: 'en'|'zh', data: object, bootScript: string, origin: string, assetVersions: Record<string, string>}} context
 * @returns {string}
 */
export function renderHead({ lang, data, bootScript, origin, assetVersions }) {
  const config = LANG_CONFIG[lang];
  if (!config) throw new Error(`Unknown language: ${lang}`);
  if (typeof origin !== 'string' || origin === '') throw new Error('renderHead requires the site origin');

  const site = data.site;
  const profile = site.profile;
  const meta = site.meta[lang];
  const name = lang === 'en' ? profile.name_en : profile.name_zh;
  const canonical = origin + config.path;
  const enUrl = origin + '/';
  const zhUrl = origin + '/zh/';
  const imageUrl = origin + profile.avatar;

  return [
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    '  <!-- Declared before the boot script and every stylesheet so the browser can colour the address bar on the first frame. -->',
    '  <meta name="theme-color" content="#FFFFFF">',
    '',
    '  <!-- Zero-FOUC theme boot: synchronous, before any CSS. Parses the shared folio.theme key exactly like the vendor theme controller at /assets/js/theme.js. -->',
    '  <script>',
    bootScript.replace(/\s+$/, ''),
    '  </script>',
    '',
    `  <title>${escapeHtml(meta.title)}</title>`,
    `  <meta name="description" content="${escapeHtml(meta.description)}">`,
    `  <link rel="canonical" href="${escapeHtml(canonical)}">`,
    `  <link rel="alternate" hreflang="en" href="${escapeHtml(enUrl)}">`,
    `  <link rel="alternate" hreflang="zh-CN" href="${escapeHtml(zhUrl)}">`,
    `  <link rel="alternate" hreflang="x-default" href="${escapeHtml(enUrl)}">`,
    '  <meta property="og:type" content="website">',
    `  <meta property="og:title" content="${escapeHtml(meta.title)}">`,
    `  <meta property="og:description" content="${escapeHtml(meta.description)}">`,
    `  <meta property="og:url" content="${escapeHtml(canonical)}">`,
    `  <meta property="og:locale" content="${escapeHtml(config.ogLocale)}">`,
    `  <meta property="og:site_name" content="${escapeHtml(name)}">`,
    `  <meta property="og:image" content="${escapeHtml(imageUrl)}">`,
    '  <meta name="twitter:card" content="summary">',
    `  <meta name="twitter:image" content="${escapeHtml(imageUrl)}">`,
    '',
    '  <!-- Inline brand favicon (neutral zinc tile, white Z, silver dot); data URI only, no network request. -->',
    `  <link rel="icon" type="image/svg+xml" href="${FAVICON_DATA_URI}">`,
    '  <link rel="apple-touch-icon" href="/images/apple-touch-icon.png">',
    '  <link rel="manifest" href="/images/site.webmanifest">',
    '',
    `  <link rel="stylesheet" href="${escapeHtml(assetUrl(assetVersions, 'assets/css/tokens.css'))}">`,
    `  <link rel="stylesheet" href="${escapeHtml(assetUrl(assetVersions, 'assets/css/base.css'))}">`,
    `  <link rel="stylesheet" href="${escapeHtml(assetUrl(assetVersions, 'assets/css/card-row.css'))}">`,
    `  <link rel="stylesheet" href="${escapeHtml(assetUrl(assetVersions, 'assets/css/card-grid.css'))}">`,
    `  <link rel="stylesheet" href="${escapeHtml(assetUrl(assetVersions, 'assets/css/profile.css'))}">`,
    '',
    '  <noscript><style>.theme-toggle{display:none !important}.nav-toggle{display:none !important}</style></noscript>',
    '',
    `  <script defer src="${escapeHtml(assetUrl(assetVersions, 'assets/js/theme.js'))}"></script>`,
    `  <script defer src="${escapeHtml(assetUrl(assetVersions, 'assets/js/nav.js'))}"></script>`,
    `  <script defer src="${escapeHtml(assetUrl(assetVersions, 'assets/js/language.js'))}"></script>`,
    `  <script defer src="${escapeHtml(assetUrl(assetVersions, 'assets/js/news.js'))}"></script>`,
    `  <script defer src="${escapeHtml(assetUrl(assetVersions, 'assets/js/to-top.js'))}"></script>`,
    '  <script type="speculationrules">',
    '{',
    '  "prefetch": [',
    '    {',
    '      "where": {',
    '        "and": [',
    '          { "href_matches": "/*" },',
    '          { "not": { "href_matches": "/assets/*" } },',
    '          { "not": { "href_matches": "/images/*" } },',
    '          { "not": { "href_matches": "/*.pdf" } },',
    '          { "not": { "selector_matches": "[download]" } }',
    '        ]',
    '      },',
    '      "eagerness": "moderate"',
    '    }',
    '  ]',
    '}',
    '</script>',
  ].join('\n');
}

/**
 * Render the sticky site header: brand + inline section anchors on the left,
 * one language link, one theme button and the mobile menu toggle on the right,
 * followed by the dropdown panel that reuses the same section links. The brand text is the
 * single-language `profile.brand` on both routes, while the hero, footer
 * copyright and SEO metadata keep using `profile.name_en` / `profile.name_zh`.
 * The `about` block is never listed in the primary navigation (the brand links
 * back to `#top`); each link prefers the section's optional `nav_en` /
 * `nav_zh` label and falls back to `title_en` / `title_zh`.
 *
 * The mobile button keeps `[data-nav-toggle]`, `aria-controls="mobile-nav"`,
 * `aria-expanded`, `data-label-open|close` and two inline icons
 * (`data-nav-icon="open|close"`, close initially `hidden`); the panel
 * `#mobile-nav.mobile-nav` is a direct child of `.site-header` after
 * `.header-inner`, starts `hidden`, and both are driven by vendor nav.js
 * (omitted from the 404 document).
 *
 * @param {{lang: 'en'|'zh', data: object, visibleSections: Array<object>}} context
 * @returns {string}
 */
export function renderHeader({ lang, data, visibleSections }) {
  const config = LANG_CONFIG[lang];
  if (!config) throw new Error(`Unknown language: ${lang}`);
  const site = data.site;
  const profile = site.profile;
  const ui = site.ui[lang];
  const target = LANG_CONFIG[config.switchTo];
  const targetBase = target.path;

  const navLinks = visibleSections.filter((section) => section.id !== 'about').map((section) => {
    const navKey = lang === 'en' ? 'nav_en' : 'nav_zh';
    const titleKey = lang === 'en' ? 'title_en' : 'title_zh';
    const navLabel = typeof section[navKey] === 'string' && section[navKey].trim() !== ''
      ? section[navKey]
      : section[titleKey];
    return `          <a href="#${escapeHtml(section.id)}">${escapeHtml(navLabel)}</a>`;
  }).join('\n');

  return `  <header class="site-header">
    <div class="container header-inner">
      <div class="header-left">
        <a class="brand brand--home" href="${escapeHtml(config.path)}#top">
          <span class="brand-mark" aria-hidden="true">${brandMarkSvg()}</span>
          <span class="brand-name">${escapeHtml(profile.brand)}</span>
        </a>
        <nav class="primary-nav" aria-label="${escapeHtml(ui.primary_nav_label)}">
${navLinks}
        </nav>
      </div>
      <div class="header-tools">
        <a class="lang-toggle" id="lang-toggle" href="${escapeHtml(targetBase)}" hreflang="${escapeHtml(target.htmlLang)}" data-lang-toggle data-target-base="${escapeHtml(targetBase)}" data-target-lang="${escapeHtml(config.switchTo)}" title="${escapeHtml(ui.language_switch_label)}" aria-label="${escapeHtml(ui.language_switch_label)}"><span class="lang-toggle__label" lang="${escapeHtml(target.htmlLang)}">${escapeHtml(ui.language_switch_text)}</span></a>
        ${renderThemeToggle(ui)}
        <button type="button" class="nav-toggle" data-nav-toggle aria-expanded="false" aria-controls="mobile-nav" data-label-open="${escapeHtml(ui.nav_open)}" data-label-close="${escapeHtml(ui.nav_close)}" title="${escapeHtml(ui.nav_open)}" aria-label="${escapeHtml(ui.nav_open)}">
          ${icon('menu', ' data-nav-icon="open"')}
          ${icon('close', ' data-nav-icon="close" hidden')}
        </button>
      </div>
    </div>
    <nav id="mobile-nav" class="mobile-nav" aria-label="${escapeHtml(ui.primary_nav_label)}" hidden>
      <div class="container mobile-nav__inner">
${navLinks}
      </div>
    </nav>
  </header>`;
}

/**
 * Render the minimal shared footer: copyright on the left, every organisation
 * link from site.orgs in list order followed by GitHub on the right. Each
 * link ends with an inline external-link SVG (never a Unicode arrow); the
 * spacing between label and icon comes from the `.footer-links a` flex gap.
 * Each organisation link is labelled with org.name and follows the page
 * language via localizedOrgUrl().
 *
 * @param {{lang: 'en'|'zh', data: object}} context
 * @returns {string}
 */
export function renderFooter({ lang, data }) {
  const config = LANG_CONFIG[lang];
  if (!config) throw new Error(`Unknown language: ${lang}`);
  const site = data.site;
  const ui = site.ui[lang];
  const orgLinks = site.orgs.map((org) => `        <a href="${escapeHtml(localizedOrgUrl(org, lang))}" target="_blank" rel="noopener noreferrer">${escapeHtml(org.name)}${icon('external')}</a>`).join('\n');
  return `  <footer class="site-footer">
    <div class="container footer-inner">
      <p class="footer-copy">${escapeHtml(ui.copyright)}</p>
      <nav class="footer-links" aria-label="${escapeHtml(ui.footer_nav_label)}">
${orgLinks}
        <a href="${escapeHtml(site.profile.github)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ui.footer_github)}${icon('external')}</a>
      </nav>
    </div>
  </footer>`;
}
