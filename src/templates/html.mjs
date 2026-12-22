/**
 * HTML escaping, the shared rich-text parser and the rich-text renderer.
 *
 * Rich text supports paired **bold** spans and inline links [text](url)
 * whose destination is an http(s) URL, a mailto: address or an in-page
 * #anchor. The two markers never nest. parseRichText() is the single scanner
 * shared by data validation and rendering; renderRichText() escapes every
 * piece of text and attribute and re-validates on its own, so a validation
 * bypass still cannot emit an unsafe link or tag.
 */

const HTTP_URL = /^https?:\/\//i;
const MAILTO_URL = /^mailto:/i;
const ANCHOR_URL = /^#[A-Za-z0-9_-]+$/;
const FORBIDDEN_URL_CHARS = /[\s\u0000-\u001F\u007F()"'<>`]/;
const URL_OR_ANCHOR_START = /^(?:[A-Za-z][A-Za-z0-9+.-]*:|#|\/\/)/;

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
 * Decide whether the "[" at `start` begins a link attempt: either a complete
 * `[text](` opening or a malformed attempt such as `[text(https://…)`.
 *
 * @param {string} value Full rich-text value.
 * @param {number} start Index of the "[" character.
 * @returns {boolean}
 */
function bracketStartsLink(value, start) {
  const closeBracket = value.indexOf(']', start + 1);
  const openParen = value.indexOf('(', start + 1);
  if (closeBracket !== -1 && value[closeBracket + 1] === '(') return true;
  return openParen !== -1
    && (closeBracket === -1 || openParen < closeBracket)
    && URL_OR_ANCHOR_START.test(value.slice(openParen + 1));
}

/**
 * Report whether a string contains any inline-link attempt. Used to reject
 * links in plain fields and inside **bold** spans; ordinary brackets such as
 * `[Draft]` or `[see (note)]` are not attempts.
 *
 * @param {unknown} value Value to scan.
 * @returns {boolean}
 */
export function hasLinkAttempt(value) {
  const text = String(value);
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] === '[' && bracketStartsLink(text, index)) return true;
  }
  return false;
}

/**
 * Validate a link destination against the protocol and character whitelist.
 *
 * @param {string} url Raw text between "(" and ")".
 * @returns {string|null} A readable reason, or null when allowed.
 */
function linkDestinationProblem(url) {
  if (url === '') return '链接 URL 不能为空';
  if (FORBIDDEN_URL_CHARS.test(url)) {
    return '链接 URL 不得包含空白、控制字符或 ( ) " \' < > `';
  }
  if (HTTP_URL.test(url)) {
    let parsed;
    try {
      parsed = new URL(url);
    } catch (error) {
      return '链接 URL 不是合法的 http(s) 地址';
    }
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || parsed.hostname === '') {
      return '链接 URL 不是合法的 http(s) 地址';
    }
    return null;
  }
  if (MAILTO_URL.test(url)) {
    const address = url.slice(url.indexOf(':') + 1);
    if (address.trim() === '') return 'mailto: 链接必须包含地址';
    return null;
  }
  if (url.startsWith('#')) {
    if (!ANCHOR_URL.test(url)) return '站内锚点链接必须形如 #section-id';
    return null;
  }
  return '链接只允许 https://、http://、mailto: 或 #anchor';
}

/**
 * Parse a rich-text value into tokens.
 *
 * @param {unknown} value Value to parse.
 * @returns {{tokens: Array<object>, error: string|null}}
 *   tokens are `{type:'text', value}`, `{type:'strong', value}` or
 *   `{type:'link', text, href, external}`. On error, tokens is empty.
 */
export function parseRichText(value) {
  const source = typeof value === 'string' ? value : String(value);
  const tokens = [];
  let plain = '';
  let index = 0;

  const flushPlain = () => {
    if (plain !== '') {
      tokens.push({ type: 'text', value: plain });
      plain = '';
    }
  };
  const fail = (error) => ({ tokens: [], error });

  while (index < source.length) {
    if (source.startsWith('**', index)) {
      const close = source.indexOf('**', index + 2);
      if (close === -1) return fail('** 粗体标记未成对闭合');
      const content = source.slice(index + 2, close);
      if (content.trim() === '') return fail('** 粗体标记之间必须有文字');
      if (hasLinkAttempt(content)) return fail('粗体标记内不得嵌套链接');
      flushPlain();
      tokens.push({ type: 'strong', value: content });
      index = close + 2;
      continue;
    }

    if (source[index] === '[') {
      const closeBracket = source.indexOf(']', index + 1);
      const openParen = source.indexOf('(', index + 1);
      if (closeBracket !== -1 && source[closeBracket + 1] === '(') {
        const closeParen = source.indexOf(')', closeBracket + 2);
        if (closeParen === -1) return fail('链接缺少闭合的 )');
        const linkText = source.slice(index + 1, closeBracket);
        const url = source.slice(closeBracket + 2, closeParen);
        if (linkText.trim() === '') return fail('链接文字不能为空');
        if (linkText.includes('[')) return fail('链接文字内不得嵌套链接');
        if (linkText.includes('**')) return fail('链接文字内不得包含 ** 粗体标记');
        if (/[\r\n]/.test(linkText)) return fail('链接文字不得包含换行');
        const problem = linkDestinationProblem(url);
        if (problem) return fail(problem);
        flushPlain();
        tokens.push({ type: 'link', text: linkText, href: url, external: HTTP_URL.test(url) });
        index = closeParen + 1;
        continue;
      }
      if (openParen !== -1
        && (closeBracket === -1 || openParen < closeBracket)
        && URL_OR_ANCHOR_START.test(source.slice(openParen + 1))) {
        return fail('链接尝试缺少闭合的 ]');
      }
    }

    plain += source[index];
    index += 1;
  }

  flushPlain();
  return { tokens, error: null };
}

/**
 * Render rich text to safe HTML.
 *
 * Every text node and attribute is escaped first; the only tags emitted are
 * the renderer's own <strong> and <a>. http(s) links open in a new tab with
 * rel="noopener noreferrer"; mailto: and #anchors keep the same tab. When the
 * value fails parsing or whitelisting, the whole raw value is escaped as
 * plain text. With `allowLinks: false`, valid links degrade to their text.
 *
 * @param {unknown} value Rich-text field.
 * @param {{allowLinks?: boolean}} [options] Render options.
 * @returns {string}
 */
export function renderRichText(value, options = {}) {
  const source = typeof value === 'string' ? value : String(value);
  const { tokens, error } = parseRichText(source);
  if (error) return escapeHtml(source);
  const allowLinks = !(options && options.allowLinks === false);
  return tokens.map((token) => {
    if (token.type === 'strong') return `<strong>${escapeHtml(token.value)}</strong>`;
    if (token.type === 'link') {
      if (!allowLinks) return escapeHtml(token.text);
      const attrs = token.external ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${escapeHtml(token.href)}"${attrs}>${escapeHtml(token.text)}</a>`;
    }
    return escapeHtml(token.value);
  }).join('');
}
