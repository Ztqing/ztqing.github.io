/**
 * Complete HTML document renderer. Both language routes are produced by the
 * same function; only `lang` differs, so their structure is always symmetric.
 */
import { escapeHtml } from './html.mjs';
import { LANG_CONFIG, renderHead, renderHeader, renderFooter, renderToTop } from './chrome.mjs';
import { renderSections } from './sections.mjs';

/** Canonical site origin, shared by page metadata, sitemap.xml and robots.txt. */
export const SITE_ORIGIN = 'https://ztqing.github.io';

/**
 * Render a complete static page for one language.
 *
 * @param {{lang: 'en'|'zh', data: object, visibleSections: Array<object>, bootScript: string, assetVersions: Record<string, string>}} context
 * @returns {string} Full HTML document starting with <!DOCTYPE html> and ending with one newline.
 */
export function renderPage({ lang, data, visibleSections, bootScript, assetVersions }) {
  const config = LANG_CONFIG[lang];
  if (!config) throw new Error(`Unknown language: ${lang}`);
  const ui = data.site.ui[lang];
  const head = renderHead({ lang, data, bootScript, origin: SITE_ORIGIN, assetVersions });
  const header = renderHeader({ lang, data, visibleSections });
  const sections = renderSections({ lang, data, visibleSections });
  const footer = renderFooter({ lang, data });
  const toTop = renderToTop(ui);

  return `<!DOCTYPE html>
<html lang="${config.htmlLang}">
<head>
${head}
</head>
<body id="top">
  <a class="skip-link" href="#main">${escapeHtml(ui.skip_link)}</a>
${header}
  <main id="main" class="page-container">
${sections}
  </main>
${footer}
${toTop}
</body>
</html>
`;
}
