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
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'chevron-up': '<path d="m18 15-6-6-6 6"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
});

/**
 * Inline brand favicon: neutral zinc tile, white geometric Z, silver dot.
 * Character-for-character identical to the Ztqing4Sci organisation homepage;
 * embedded as a data URI so it never triggers a network request.
 */
export const FAVICON_DATA_URI = 'data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2264%22%20height=%2264%22%20viewBox=%220%200%2064%2064%22%3E%3Crect%20width=%2264%22%20height=%2264%22%20rx=%2214%22%20fill=%22%2318181B%22/%3E%3Cpath%20d=%22M12%2015h29v6.5L22.5%2042H41v7H12v-6.5L29.5%2022H12z%22%20fill=%22%23FFFFFF%22/%3E%3Ccircle%20cx=%2249%22%20cy=%2245.5%22%20r=%225.5%22%20fill=%22%23A1A1AA%22/%3E%3C/svg%3E';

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
