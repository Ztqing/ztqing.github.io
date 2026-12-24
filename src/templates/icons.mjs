/**
 * Inline SVG icon library and the inline brand favicon.
 * Every icon is a 24x24 stroke drawing (Feather-style line geometry) and is
 * hidden from assistive technology; visible labels live next to the icon.
 */

const ICONS = Object.freeze({
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>',
  external: '<path d="M7 17 17 7M8 7h9v9"/>',
  'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
  'arrow-up': '<path d="M12 19V5M5 12l7-7 7 7"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'chevron-up': '<path d="m18 15-6-6-6 6"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  scholar: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12.5V17c0 1.66 2.69 3 6 3s6-1.34 6-3v-4.5"/><path d="M22 10v6"/>',
  orcid: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8.5 10.5V15"/><circle cx="8.5" cy="7.75" r=".85"/><path d="M12.5 15v-4.5h2.25a2.25 2.25 0 0 1 0 4.5H12.5"/>',
  cv: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
});

/* Shared brand geometry for the favicon tile and the inline header seal. */
export const BRAND_VIEWBOX = '0 0 64 64';
export const BRAND_PATH_D = 'M12 15h29v6.5L22.5 42H41v7H12v-6.5L29.5 22H12z';
export const BRAND_DOT = Object.freeze({ cx: 49, cy: 45.5, r: 5.5 });

/**
 * Standalone brand favicon: a rounded tile with the geometric Z and accent
 * dot, auto-inverting with the system palette via prefers-color-scheme.
 * Light: ink tile #18181B, white Z #FFFFFF, silver dot #A1A1AA.
 * Dark: paper tile #F4F4F5, ink Z #0B0C0F, grey dot #71717A.
 */
const FAVICON_SVG = [
  `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="${BRAND_VIEWBOX}">`,
  '<style>',
  '.tile{fill:#18181B}.glyph{fill:#FFFFFF}.dot{fill:#A1A1AA}',
  '@media (prefers-color-scheme: dark){.tile{fill:#F4F4F5}.glyph{fill:#0B0C0F}.dot{fill:#71717A}}',
  '</style>',
  '<rect class="tile" width="64" height="64" rx="14"/>',
  `<path class="glyph" d="${BRAND_PATH_D}"/>`,
  `<circle class="dot" cx="${BRAND_DOT.cx}" cy="${BRAND_DOT.cy}" r="${BRAND_DOT.r}"/>`,
  '</svg>',
].join('');

/**
 * Inline favicon as data URI: fully percent-encoded so it is safe inside an
 * HTML attribute and never triggers a network request.
 */
export const FAVICON_DATA_URI = `data:image/svg+xml,${encodeURIComponent(FAVICON_SVG)}`;

/**
 * Inline SVG drawn inside the vendor `.brand-mark` seal. The rounded tile
 * background and its colour belong to the container; this SVG only carries
 * the geometric Z in currentColor and the `.brand-mark__dot` accent, which
 * the vendor CSS fills per theme.
 */
export const BRAND_MARK_SVG = `<svg class="brand-mark__svg" viewBox="${BRAND_VIEWBOX}" aria-hidden="true" focusable="false"><path d="${BRAND_PATH_D}" fill="currentColor"/><circle class="brand-mark__dot" cx="${BRAND_DOT.cx}" cy="${BRAND_DOT.cy}" r="${BRAND_DOT.r}"/></svg>`;

/**
 * Render the inline brand seal SVG for the `.brand-mark` container.
 *
 * @returns {string}
 */
export function brandMarkSvg() {
  return BRAND_MARK_SVG;
}

/**
 * Render one inline icon.
 *
 * @param {string} name One of the ICONS keys.
 * @param {string} [extraAttrs] Additional attributes, each preceded by a space.
 * @returns {string}
 */
export function icon(name, extraAttrs = '') {
  if (!Object.prototype.hasOwnProperty.call(ICONS, name)) {
    throw new Error(`Unknown icon: ${name}`);
  }
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"${extraAttrs}>${ICONS[name]}</svg>`;
}
