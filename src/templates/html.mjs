/**
 * HTML escaping and the single inline rich-text rule (**bold**).
 * Everything from data is escaped first; only then are paired ** spans turned
 * into <strong> elements. Validation guarantees the markers are balanced.
 */

/**
 * Escape the five HTML-significant characters in a string.
 *
 * @param {unknown} value Value to escape.
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      default: return '&#39;';
    }
  });
}

/**
 * Render validated rich text: split on paired ** markers, escape every part,
 * and wrap the odd (inside-bold) parts in <strong>.
 *
 * @param {string} value Validated rich-text field.
 * @returns {string}
 */
export function renderRichText(value) {
  return String(value)
    .split('**')
    .map((part, index) => (index % 2 === 1 ? `<strong>${escapeHtml(part)}</strong>` : escapeHtml(part)))
    .join('');
}
