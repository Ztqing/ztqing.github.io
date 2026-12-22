/**
 * Document chrome: <head>, sticky site header, minimal footer, the shared
 * theme toggle, the back-to-top button and the localized organisation URL.
 * Pure functions of (lang, data, visibleSections, bootScript); no I/O.
 */
import { escapeHtml } from './html.mjs';
import { icon, FAVICON_DATA_URI } from './icons.mjs';

/** Per-language route and metadata facts. The two pages are static routes. */
export const LANG_CONFIG = Object.freeze({
  en: Object.freeze({ htmlLang: 'en', path: '/', ogLocale: 'en_US', switchTo: 'zh' }),
  zh: Object.freeze({ htmlLang: 'zh-CN', path: '/zh/', ogLocale: 'zh_CN', switchTo: 'en' }),
});

/**
 * Localized URL of the Ztqing4Sci organisation site. `org.url` stays the
 * fixed root URL (https://ztqing4sci.github.io/); the Chinese thread joins
 * its `zh/` reading. Only the hero and footer calls use this; the
 * Publications "All on Ztqing4Sci" link always points at the root URL.
 *
 * @param {{url: string}} org Validated org block of data/site.yml.
 * @param {'en'|'zh'} lang Page language.
 * @returns {string}
 */
export function localizedOrgUrl(org, lang) {
  return lang === 'zh' ? `${org.url}zh/` : org.url;
}

/**
 * Render the single three-state theme toggle button. Labels come from the
 * ui map and are read by /assets/js/theme.js through data-label-*.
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
 * Render the optional back-to-top button. It starts hidden; without
 * JavaScript it never appears, and /assets/js/to-top.js reveals it once the
 * viewport has scrolled past its threshold. Visible copy is ui.back_to_top.
 *
 * @param {Record<string, string>} ui The ui.en or ui.zh map.
 * @returns {string}
 */
export function renderToTop(ui) {
  return `  <button type="button" class="to-top" data-to-top aria-label="${escapeHtml(ui.back_to_top)}" title="${escapeHtml(ui.back_to_top)}" hidden>${icon('arrow-up')}</button>`;
}

/**
 * Render everything that lives inside <head>.
 * Order is a hard contract: charset -> viewport -> theme-color -> synchronous
 * theme boot script -> metadata -> icons/manifest -> stylesheets -> noscript
 * -> deferred scripts. Zero-FOUC needs the boot script before any CSS.
 *
 * @param {{lang: 'en'|'zh', data: object, bootScript: string, origin: string}} context
 * @returns {string}
 */
export function renderHead({ lang, data, bootScript, origin }) {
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
    '  <!-- Zero-FOUC theme boot: synchronous, before any CSS. Keep parsing rules in sync with /assets/js/theme.js. -->',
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
    '  <link rel="stylesheet" href="/assets/css/tokens.css">',
    '  <link rel="stylesheet" href="/assets/css/base.css">',
    '  <link rel="stylesheet" href="/assets/css/profile.css">',
    '',
    '  <noscript><style>.theme-toggle{display:none !important}</style></noscript>',
    '',
    '  <script defer src="/assets/js/theme.js"></script>',
    '  <script defer src="/assets/js/language.js"></script>',
    '  <script defer src="/assets/js/news.js"></script>',
    '  <script defer src="/assets/js/to-top.js"></script>',
  ].join('\n');
}

/**
 * Render the sticky site header: brand + inline section anchors on the left,
 * one language link and one theme button on the right.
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
  const name = lang === 'en' ? profile.name_en : profile.name_zh;
  const target = LANG_CONFIG[config.switchTo];
  const targetBase = target.path;

  const navLinks = visibleSections.map((section) => {
    const title = lang === 'en' ? section.title_en : section.title_zh;
    return `          <a href="#${escapeHtml(section.id)}">${escapeHtml(title)}</a>`;
  }).join('\n');

  return `  <header class="site-header">
    <div class="container header-inner">
      <div class="header-left">
        <a class="brand brand--home" href="${escapeHtml(config.path)}#top">
          <span class="brand-mark" aria-hidden="true">Z</span>
          <span class="brand-name">${escapeHtml(name)}</span>
        </a>
        <nav class="primary-nav" aria-label="${escapeHtml(ui.primary_nav_label)}">
${navLinks}
        </nav>
      </div>
      <div class="header-tools">
        <a class="lang-toggle" id="lang-toggle" href="${escapeHtml(targetBase)}" hreflang="${escapeHtml(target.htmlLang)}" data-lang-toggle data-target-base="${escapeHtml(targetBase)}" data-target-lang="${escapeHtml(config.switchTo)}" title="${escapeHtml(ui.language_switch_label)}" aria-label="${escapeHtml(ui.language_switch_label)}"><span class="lang-toggle__label" lang="${escapeHtml(target.htmlLang)}">${escapeHtml(ui.language_switch_text)}</span></a>
        ${renderThemeToggle(ui)}
      </div>
    </div>
  </header>`;
}

/**
 * Render the minimal shared footer: copyright on the left, three links right.
 * The organisation link follows the page language via localizedOrgUrl().
 *
 * @param {{lang: 'en'|'zh', data: object}} context
 * @returns {string}
 */
export function renderFooter({ lang, data }) {
  const config = LANG_CONFIG[lang];
  if (!config) throw new Error(`Unknown language: ${lang}`);
  const site = data.site;
  const ui = site.ui[lang];
  const orgUrl = localizedOrgUrl(site.org, lang);
  return `  <footer class="site-footer">
    <div class="container footer-inner">
      <p class="footer-copy">${escapeHtml(ui.copyright)}</p>
      <nav class="footer-links" aria-label="${escapeHtml(ui.footer_nav_label)}">
        <a href="${escapeHtml(orgUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ui.footer_org)} <span aria-hidden="true">↗</span></a>
        <a href="${escapeHtml(site.profile.github)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ui.footer_github)} <span aria-hidden="true">↗</span></a>
        <a href="#top">${escapeHtml(ui.back_to_top)}</a>
      </nav>
    </div>
  </footer>`;
}
