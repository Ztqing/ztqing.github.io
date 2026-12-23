/**
 * Single-file bilingual 404 document renderer.
 *
 * GitHub Pages serves dist/404.html for unknown paths. The page has no
 * canonical, hreflang alternates or social metadata (it is noindex), uses
 * only root-absolute assets so it works under any missing path, and loads
 * the same Folio stylesheets in the homepage order (tokens -> base ->
 * card-row -> card-grid -> profile) with the vendor theme.js as its only
 * external script so the theme button stays functional. Every visible string
 * comes from ui.en / ui.zh or the single-language profile.brand used as the
 * header brand name (plus the literal status code 404 and the brand mark Z
 * in the header); the footer copyright still comes from ui.en.copyright.
 * A missing page is never listed in the sitemap.
 */
import { escapeHtml } from './html.mjs';
import { FAVICON_DATA_URI, brandMarkSvg } from './icons.mjs';
import { renderThemeToggle, assetUrl } from './chrome.mjs';

/**
 * Render the complete 404 HTML document.
 *
 * @param {{data: object, bootScript: string, assetVersions: Record<string, string>}} context
 *   `data` is the validated data map (reads data.site); `bootScript` is the
 *   raw inline theme boot script from src/js/vendor/theme-boot.js; and
 *   `assetVersions` maps each built CSS/JS path to its content hash (the 404
 *   references the five stylesheets and theme.js, all versioned like the main
 *   pages).
 * @returns {string} Full HTML document starting with <!DOCTYPE html>.
 */
export function renderNotFound({ data, bootScript, assetVersions }) {
  if (!data || typeof data !== 'object') throw new Error('renderNotFound requires validated data');
  const site = data.site && typeof data.site === 'object' ? data.site : data;
  const { profile, ui } = site;
  if (!profile || !ui || !ui.en || !ui.zh) {
    throw new Error('renderNotFound requires profile and bilingual ui maps');
  }
  if (typeof bootScript !== 'string' || bootScript.trim() === '') {
    throw new Error('renderNotFound requires the inline theme boot script');
  }

  const en = ui.en;
  const zh = ui.zh;
  const boot = bootScript.replace(/\s+$/, '');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <!-- Declared before the boot script and every stylesheet so the browser can colour the address bar on the first frame. -->
  <meta name="theme-color" content="#FFFFFF">

  <!-- Zero-FOUC theme boot: synchronous, before any CSS. Parses the shared folio.theme key exactly like the vendor theme controller at /assets/js/theme.js. -->
  <script>
${boot}
  </script>

  <title>${escapeHtml(en.not_found_title)}</title>
  <meta name="description" content="${escapeHtml(en.not_found_message)}">
  <meta name="robots" content="noindex">

  <link rel="icon" type="image/svg+xml" href="${FAVICON_DATA_URI}">
  <link rel="apple-touch-icon" href="/images/apple-touch-icon.png">
  <link rel="manifest" href="/images/site.webmanifest">

  <link rel="stylesheet" href="${escapeHtml(assetUrl(assetVersions, 'assets/css/tokens.css'))}">
  <link rel="stylesheet" href="${escapeHtml(assetUrl(assetVersions, 'assets/css/base.css'))}">
  <link rel="stylesheet" href="${escapeHtml(assetUrl(assetVersions, 'assets/css/card-row.css'))}">
  <link rel="stylesheet" href="${escapeHtml(assetUrl(assetVersions, 'assets/css/card-grid.css'))}">
  <link rel="stylesheet" href="${escapeHtml(assetUrl(assetVersions, 'assets/css/profile.css'))}">

  <noscript><style>.theme-toggle{display:none !important}</style></noscript>

  <script defer src="${escapeHtml(assetUrl(assetVersions, 'assets/js/theme.js'))}"></script>
</head>
<body class="not-found-page">
  <a class="skip-link" href="#main">${escapeHtml(en.skip_link)}</a>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand brand--home" href="/">
        <span class="brand-mark" aria-hidden="true">${brandMarkSvg()}</span>
        <span class="brand-name">${escapeHtml(profile.brand)}</span>
      </a>
      <div class="header-tools">
        ${renderThemeToggle(en)}
      </div>
    </div>
  </header>
  <main id="main" class="page-container not-found">
    <p class="not-found__code">404</p>
    <h1 class="not-found__title" lang="en">${escapeHtml(en.not_found_title)}</h1>
    <p class="not-found__title-zh" lang="zh-CN">${escapeHtml(zh.not_found_title)}</p>
    <p class="not-found__message" lang="en">${escapeHtml(en.not_found_message)}</p>
    <p class="not-found__message" lang="zh-CN">${escapeHtml(zh.not_found_message)}</p>
    <div class="not-found__actions">
      <a class="btn btn-primary" href="/" lang="en" hreflang="en">${escapeHtml(en.not_found_home)}</a>
      <a class="btn btn-secondary" href="/zh/" lang="zh-CN" hreflang="zh-CN">${escapeHtml(zh.not_found_home)}</a>
    </div>
  </main>
  <footer class="site-footer">
    <div class="container footer-inner">
      <p class="footer-copy">${escapeHtml(en.copyright)}</p>
    </div>
  </footer>
</body>
</html>
`;
}
