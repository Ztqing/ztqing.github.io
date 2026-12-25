/**
 * Data loading, contract validation and visibility rules for ztqing.github.io.
 *
 * Shared by scripts/check-data.mjs and scripts/build.mjs. Importing this module
 * has no side effects; loadAndValidate() only reads data/*.yml and inspects
 * public/ for referenced images.
 */
import fs from 'node:fs';
import path from 'node:path';
import { load } from 'js-yaml';
import { parseRichText, hasLinkAttempt } from '../../src/templates/html.mjs';
import { REPO as GITHUB_REPO_PATTERN, PREFIX as GITHUB_TAG_PREFIX_PATTERN } from './stats.mjs';

/** The eight data files every checkout must provide (without extension). */
export const DATA_FILES = Object.freeze([
  'site',
  'sections',
  'news',
  'projects',
  'publications',
  'honors',
  'competitions',
  'education',
]);

/** Fixed section ids, in the only allowed order. */
export const SECTION_IDS = Object.freeze([
  'about',
  'news',
  'projects',
  'publications',
  'honors',
  'competitions',
  'education',
]);

/** UI keys every language map in site.yml ui must define. */
export const UI_KEYS = Object.freeze([
  'skip_link',
  'primary_nav_label',
  'hero_links_label',
  'hero_email',
  'hero_github',
  'hero_scholar',
  'hero_orcid',
  'hero_cv',
  'language_switch_label',
  'language_switch_text',
  'theme_system',
  'theme_light',
  'theme_dark',
  'nav_open',
  'nav_close',
  'news_expand',
  'news_collapse',
  'publications_more',
  'projects_more',
  'publication_project',
  'publication_paper',
  'publication_code',
  'publication_arxiv',
  'publication_pdf',
  'publication_dataset',
  'publication_slides',
  'publication_video',
  'project_repo',
  'project_docs',
  'project_demo',
  'project_homepage',
  'project_releases',
  'project_npm',
  'project_pypi',
  'footer_nav_label',
  'footer_github',
  'back_to_top',
  'copyright',
  'not_found_title',
  'not_found_message',
  'not_found_home',
]);

const NEWS_TYPES = Object.freeze(['honor', 'publication', 'competition', 'project', 'other']);
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NEWS_DATE_PATTERN = /^\d{4}\.(0[1-9]|1[0-2])$/;
const EDUCATION_DATE_PATTERN = /^\d{4}\.(0[1-9]|1[0-2])( - (\d{4}\.(0[1-9]|1[0-2])|Now|至今))?$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RAW_HTML_PATTERN = /<[A-Za-z!/][^>]*>/;
/** Organisation roles required by a section "more" link (Projects points at GitHub). */
const REQUIRED_ORG_ROLES = Object.freeze(['publications']);
const ORG_KEYS = Object.freeze(['id', 'name', 'url', 'role']);
/** npm package name: unscoped or @scope/name, lowercase, at most 214 chars. */
const NPM_PACKAGE_PATTERN = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;

const SITE_PROFILE_REQUIRED_KEYS = Object.freeze([
  'brand',
  'name_en',
  'name_zh',
  'avatar',
  'affiliation_en',
  'affiliation_zh',
  'location_en',
  'location_zh',
  'intro_en',
  'intro_zh',
  'email',
  'github',
]);
/** Optional academic links: omitted, null or "" means "not set". */
const SITE_PROFILE_OPTIONAL_KEYS = Object.freeze(['scholar', 'orcid', 'cv']);
const SITE_PROFILE_KEYS = Object.freeze([
  ...SITE_PROFILE_REQUIRED_KEYS,
  ...SITE_PROFILE_OPTIONAL_KEYS,
]);
const PUBLICATION_LINK_KEYS = Object.freeze(['project', 'paper', 'code', 'arxiv', 'pdf', 'dataset', 'slides', 'video']);
/** `source` is stat-link metadata for github_tag_prefix; it never renders a button. */
const PROJECT_LINK_KEYS = Object.freeze(['repo', 'docs', 'demo', 'homepage', 'releases', 'npm', 'pypi', 'source']);
const PUBLICATION_KEYS = Object.freeze([
  'id',
  'venue',
  'venue_full',
  'rank',
  'title',
  'authors_en',
  'authors_zh',
  'links',
  'summary_en',
  'summary_zh',
  'image',
  'image_width',
  'image_height',
  'image_alt_en',
  'image_alt_zh',
]);
const PROJECT_KEYS = Object.freeze(['id', 'name', 'kind', 'icon', 'summary_en', 'summary_zh', 'tags', 'links', 'npm_package', 'github_release', 'github_tag_prefix']);
const IMAGE_ACCESSORY_KEYS = Object.freeze(['image_width', 'image_height', 'image_alt_en', 'image_alt_zh']);

/**
 * Rich-text paths per data file: only these may carry paired **bold** spans
 * and inline [text](url) links. A news entry with or without `ref` uses the
 * same rule: `ref` is cross-file metadata and no longer restricts the text.
 */
const RICH_TEXT_PATHS = Object.freeze({
  site: /^profile\.intro_(?:en|zh)$/,
  sections: /^$/,
  news: /^\[\d+\]\.text_(?:en|zh)$/,
  projects: /^$/,
  publications: /^\[\d+\]\.summary_(?:en|zh)$/,
  honors: /^\[\d+\]\.text_(?:en|zh)$/,
  competitions: /^\[\d+\]\.text_(?:en|zh)$/,
  education: /^\[\d+\]\.text_(?:en|zh)$/,
});

/* -------------------------------------------------------------------------- */
/* Small type and format helpers                                              */
/* -------------------------------------------------------------------------- */

function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function childPath(basePath, key) {
  return basePath ? `${basePath}.${key}` : key;
}

/** Parse an https URL and require https plus no surrounding whitespace. */
function isHttpsUrl(value) {
  if (typeof value !== 'string' || value === '' || value !== value.trim()) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch (error) {
    return false;
  }
}

/** npm package name accepted by the stats fetcher (unscoped or @scope/name). */
function isNpmPackageName(value) {
  return typeof value === 'string' && value.length >= 1 && value.length <= 214 && NPM_PACKAGE_PATTERN.test(value);
}

/**
 * Why an organisation URL is unusable, or null when it is a parseable https
 * URL that ends with "/" and carries neither a query nor a fragment.
 */
function orgUrlProblem(value) {
  if (!isHttpsUrl(value)) return '必须是可解析的 https:// URL';
  const parsed = new URL(value);
  if (!value.endsWith('/')) return '必须以 / 结尾（如 https://example.github.io/）';
  if (parsed.search !== '' || parsed.hash !== '' || value.includes('?') || value.includes('#')) {
    return '不得包含 query（?）或 hash（#）';
  }
  return null;
}

/**
 * Return the first forbidden pictographic glyph in a string, or null.
 * A bare copyright sign is the only allowed pictographic character; a
 * variation selector after it still fails because U+FE0F is rejected.
 */
function firstForbiddenGlyph(value) {
  const pictographic = /\p{Extended_Pictographic}|\uFE0F/gu;
  for (const match of value.matchAll(pictographic)) {
    const glyph = match[0];
    if (glyph === '©') continue;
    const hex = glyph.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
    return `${glyph} (U+${hex})`;
  }
  if (value.includes('↗')) return '↗ (U+2197)';
  return null;
}

function checkDate(value, pattern, field, err, hint) {
  if (!pattern.test(value)) err(field, hint);
}

/** Require a non-empty string field; reports missing, wrong type and empty. */
function reqString(object, key, basePath, err) {
  const field = childPath(basePath, key);
  if (!hasOwn(object, key)) {
    err(field, '缺少必填字段');
    return undefined;
  }
  const value = object[key];
  if (typeof value !== 'string') {
    err(field, key === 'date' || key === 'date_zh'
      ? '必须是字符串（日期请用引号包裹，如 "2026.10"）'
      : '必须是字符串');
    return undefined;
  }
  if (value.trim() === '') {
    err(field, '不能为空');
    return undefined;
  }
  return value;
}

/** Report every key that is not in the allowed list. */
function rejectUnknownKeys(object, allowedKeys, basePath, err, specialMessages = {}) {
  for (const key of Object.keys(object)) {
    if (allowedKeys.includes(key)) continue;
    const field = childPath(basePath, key);
    err(field, specialMessages[key] || `未知字段 "${key}"`);
  }
}

/**
 * Validate one project link value: a plain https URL string or a strict
 * bilingual map `{ en, zh }` whose only keys are en and zh, both required and
 * both valid https URLs. Empty values are filtered out by validateLinks().
 */
function validateProjectLink(link, fieldPath, err) {
  if (typeof link === 'string') {
    if (!isHttpsUrl(link)) err(fieldPath, '必须是可解析的 https:// URL（或留空表示未填写）');
    return;
  }
  if (!isPlainObject(link)) {
    err(fieldPath, '必须是 https:// URL 字符串，或只含 en / zh 的双语映射（或留空表示未填写）');
    return;
  }
  for (const key of Object.keys(link)) {
    if (key !== 'en' && key !== 'zh') err(`${fieldPath}.${key}`, '双语链接只允许 en 与 zh 两个键');
  }
  for (const lang of ['en', 'zh']) {
    const value = link[lang];
    const langField = `${fieldPath}.${lang}`;
    if (value === undefined || value === null || value === '') {
      err(langField, '双语链接必须同时填写 en 与 zh 两个 https:// URL');
    } else if (typeof value !== 'string') {
      err(langField, '必须是 https:// URL 字符串');
    } else if (!isHttpsUrl(value)) {
      err(langField, '必须是可解析的 https:// URL');
    }
  }
}

/**
 * Validate a map of optional https links (empty string, null or missing means
 * "not set"). Unknown keys and non-https values are errors. With
 * `allowBilingual`, a link value may also be a strict `{ en, zh }` map (used
 * by projects only; publications keep plain string URLs).
 */
function validateLinks(value, fieldPath, err, allowedKeys, { allowBilingual = false } = {}) {
  if (!isPlainObject(value)) {
    err(fieldPath, `必须是映射（只允许 ${allowedKeys.join(' / ')}）`);
    return;
  }
  for (const key of Object.keys(value)) {
    if (!allowedKeys.includes(key)) {
      err(`${fieldPath}.${key}`, `未知链接键，只允许 ${allowedKeys.join(' / ')}`);
      continue;
    }
    const link = value[key];
    if (link === null || link === undefined || link === '') continue;
    if (allowBilingual) {
      validateProjectLink(link, `${fieldPath}.${key}`, err);
      continue;
    }
    if (typeof link !== 'string') {
      err(`${fieldPath}.${key}`, '必须是字符串 URL，或留空表示未填写');
      continue;
    }
    if (!isHttpsUrl(link)) {
      err(`${fieldPath}.${key}`, '必须是可解析的 https:// URL（或留空表示未填写）');
    }
  }
}

/** Verify a /images/… path resolves to a real file inside public/. */
function imagePathProblem(value, rootDir) {
  if (typeof value !== 'string' || !value.startsWith('/images/')) {
    return '必须是 /images/… 形式的站内路径';
  }
  const publicRoot = path.resolve(rootDir, 'public');
  const resolved = path.resolve(publicRoot, value.slice(1));
  if (resolved !== publicRoot && !resolved.startsWith(publicRoot + path.sep)) {
    return '路径不得跳出 public/ 目录';
  }
  try {
    if (!fs.statSync(resolved).isFile()) return `文件不存在：public${value}`;
  } catch (error) {
    return `文件不存在：public${value}`;
  }
  return null;
}

/**
 * Verify an optional project brand icon: a local file under
 * public/images/icons/. Paths are matched segment by segment against the real
 * directory entries (readdirSync), so spelling and case must match the file
 * on disk even on case-insensitive filesystems. Rejects non-strings, anything
 * outside that directory (including "." / ".." segments), query/hash suffixes,
 * backslashes, empty/trailing segments, whitespace and missing files.
 */
function iconPathProblem(value, rootDir) {
  if (typeof value !== 'string' || !value.startsWith('/images/icons/')) {
    return '必须是 /images/icons/… 形式的本地图标路径（或留空表示未设置）';
  }
  if (value.includes('?') || value.includes('#')) {
    return '路径不得包含 query（?）或 hash（#）';
  }
  if (value.includes('\\')) {
    return '路径不得包含反斜杠（\\）';
  }
  const segments = value.slice(1).split('/');
  if (segments.includes('.') || segments.includes('..')) {
    return '路径不得包含 . 或 .. 片段';
  }
  const iconsRoot = path.resolve(rootDir, 'public', 'images', 'icons');
  const resolved = path.resolve(rootDir, 'public', value.slice(1));
  if (resolved === iconsRoot || !resolved.startsWith(iconsRoot + path.sep)) {
    return '必须指向 public/images/icons/ 目录内的文件';
  }
  if (segments.includes('') || value.endsWith('/')) {
    return '路径不得包含空路径段或尾随斜杠（/）';
  }
  if (/\s/.test(value)) {
    return '路径不得包含空白字符';
  }
  let current = path.resolve(rootDir, 'public');
  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];
    const isLast = index === segments.length - 1;
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch (error) {
      return `目录不存在或无法读取：public/${segments.slice(0, index + 1).join('/')}`;
    }
    const match = entries.find((entry) => entry.name === segment);
    if (!match) {
      const caseInsensitive = entries.find((entry) => entry.name.toLowerCase() === segment.toLowerCase());
      if (isLast) {
        if (caseInsensitive) return `文件名大小写必须与真实文件精确匹配：public/images/icons/${caseInsensitive.name}`;
        return `文件不存在：public${value}`;
      }
      if (caseInsensitive) return `目录名大小写必须与真实目录精确匹配：${caseInsensitive.name}`;
      return `目录不存在：public/${segments.slice(0, index + 1).join('/')}`;
    }
    if (isLast) {
      if (!match.isFile()) return '图标路径必须指向 public/images/icons/ 下的普通文件';
    } else if (!match.isDirectory()) {
      return `图标路径中的目录段必须是目录：public/${segments.slice(0, index + 1).join('/')}`;
    }
    current = path.join(current, match.name);
  }
  return null;
}

/** Timeline lists must be ordered newest first by their start year-month. */
function checkDescending(list, err) {
  let previousKey = null;
  let previousIndex = -1;
  list.forEach((item, index) => {
    if (!isPlainObject(item) || typeof item.date !== 'string') return;
    const match = /^(\d{4})\.(0[1-9]|1[0-2])/.exec(item.date);
    if (!match) return;
    const key = Number(match[1]) * 12 + Number(match[2]);
    if (previousKey !== null && key > previousKey) {
      err(`[${index}].date`, `时间线必须按起始年月降序排列（[${previousIndex}] 为 "${list[previousIndex].date}"，此处为 "${item.date}"）`);
    }
    previousKey = key;
    previousIndex = index;
  });
}

/* -------------------------------------------------------------------------- */
/* Per-file validators                                                        */
/* -------------------------------------------------------------------------- */

function validateSite(site, err, rootDir) {
  rejectUnknownKeys(site, ['profile', 'orgs', 'meta', 'ui'], '', err, {
    org: '旧字段 "org" 已废弃：请改用 orgs 列表，每项包含 id、name、url，role 可选（至少一项 role 为 publications）',
  });

  // profile
  if (!hasOwn(site, 'profile')) {
    err('profile', '缺少必填字段');
  } else if (!isPlainObject(site.profile)) {
    err('profile', '必须是映射');
  } else {
    const profile = site.profile;
    rejectUnknownKeys(profile, SITE_PROFILE_KEYS, 'profile', err);
    for (const key of SITE_PROFILE_REQUIRED_KEYS) reqString(profile, key, 'profile', err);
    for (const key of SITE_PROFILE_OPTIONAL_KEYS) {
      if (!hasOwn(profile, key)) continue;
      const value = profile[key];
      if (value === null || value === undefined || value === '') continue;
      if (typeof value !== 'string') {
        err(`profile.${key}`, '必须是字符串 URL（https://），或留空表示未填写');
      } else if (!isHttpsUrl(value)) {
        err(`profile.${key}`, '必须是可解析的 https:// URL（或留空表示未填写）');
      }
    }
    if (typeof profile.email === 'string' && profile.email.trim() !== '' && !EMAIL_PATTERN.test(profile.email)) {
      err('profile.email', '必须是合法的邮箱地址（不要写 mailto: 前缀）');
    }
    if (typeof profile.github === 'string' && profile.github.trim() !== '' && !isHttpsUrl(profile.github)) {
      err('profile.github', '必须是可解析的 https:// URL');
    }
    if (typeof profile.avatar === 'string' && profile.avatar.trim() !== '') {
      const problem = imagePathProblem(profile.avatar, rootDir);
      if (problem) err('profile.avatar', problem);
    }
  }

  // orgs
  if (!hasOwn(site, 'orgs')) {
    err('orgs', '缺少必填字段（非空列表，每项包含 id / name / url，role 可选）');
  } else if (!Array.isArray(site.orgs)) {
    err('orgs', '必须是列表（每项包含 id / name / url，role 可选）');
  } else if (site.orgs.length === 0) {
    err('orgs', '不能为空：至少需要 role 为 publications 的组织条目');
  } else {
    const seenIds = new Set();
    const seenRoles = new Set();
    site.orgs.forEach((org, index) => {
      const base = `orgs[${index}]`;
      if (!isPlainObject(org)) {
        err(base, '必须是映射（包含 id / name / url，role 可选）');
        return;
      }
      rejectUnknownKeys(org, ORG_KEYS, base, err);
      const id = reqString(org, 'id', base, err);
      if (id !== undefined) {
        if (!ID_PATTERN.test(id)) err(`${base}.id`, '必须是 kebab-case（小写字母、数字与连字符）');
        else if (seenIds.has(id)) err(`${base}.id`, `组织 id "${id}" 重复`);
        else seenIds.add(id);
      }
      reqString(org, 'name', base, err);
      if (hasOwn(org, 'role') && org.role !== null && org.role !== '') {
        if (typeof org.role !== 'string') {
          err(`${base}.role`, '必须是字符串（kebab-case，或留空表示未设置）');
        } else if (!ID_PATTERN.test(org.role)) {
          err(`${base}.role`, '必须是 kebab-case（小写字母、数字与连字符）');
        } else if (seenRoles.has(org.role)) {
          err(`${base}.role`, `role "${org.role}" 重复：每个角色只能对应一个组织`);
        } else {
          seenRoles.add(org.role);
        }
      }
      const url = reqString(org, 'url', base, err);
      if (url !== undefined) {
        const problem = orgUrlProblem(url);
        if (problem) err(`${base}.url`, problem);
      }
    });
    for (const role of REQUIRED_ORG_ROLES) {
      if (!seenRoles.has(role)) err('orgs', `必须包含 role 为 "${role}" 的组织条目`);
    }
  }

  // meta
  if (!hasOwn(site, 'meta')) {
    err('meta', '缺少必填字段');
  } else if (!isPlainObject(site.meta)) {
    err('meta', '必须是映射');
  } else {
    rejectUnknownKeys(site.meta, ['en', 'zh'], 'meta', err);
    for (const lang of ['en', 'zh']) {
      const field = `meta.${lang}`;
      if (!hasOwn(site.meta, lang)) {
        err(field, '缺少必填字段');
        continue;
      }
      if (!isPlainObject(site.meta[lang])) {
        err(field, '必须是映射');
        continue;
      }
      rejectUnknownKeys(site.meta[lang], ['title', 'description'], field, err);
      reqString(site.meta[lang], 'title', field, err);
      reqString(site.meta[lang], 'description', field, err);
    }
  }

  // ui
  if (!hasOwn(site, 'ui')) {
    err('ui', '缺少必填字段');
  } else if (!isPlainObject(site.ui)) {
    err('ui', '必须是映射');
  } else {
    rejectUnknownKeys(site.ui, ['en', 'zh'], 'ui', err);
    const maps = {};
    for (const lang of ['en', 'zh']) {
      const field = `ui.${lang}`;
      if (!hasOwn(site.ui, lang)) {
        err(field, '缺少必填字段');
        continue;
      }
      if (!isPlainObject(site.ui[lang])) {
        err(field, '必须是映射');
        continue;
      }
      maps[lang] = site.ui[lang];
      for (const [key, value] of Object.entries(site.ui[lang])) {
        if (typeof value !== 'string') err(`${field}.${key}`, '必须是字符串');
        else if (value.trim() === '') err(`${field}.${key}`, '不能为空');
      }
      for (const key of UI_KEYS) {
        if (!hasOwn(site.ui[lang], key)) err(`${field}.${key}`, '缺少必备的界面文案键');
      }
    }
    if (maps.en && maps.zh) {
      for (const key of Object.keys(maps.en)) {
        if (!hasOwn(maps.zh, key)) err(`ui.zh.${key}`, 'ui.en 与 ui.zh 的键集合必须一致（此处缺少该键）');
      }
      for (const key of Object.keys(maps.zh)) {
        if (!hasOwn(maps.en, key)) err(`ui.en.${key}`, 'ui.en 与 ui.zh 的键集合必须一致（此处缺少该键）');
      }
    }
  }
}

function validateSections(sections, err) {
  if (sections.length !== SECTION_IDS.length) {
    err('(root)', `必须恰好包含 ${SECTION_IDS.length} 个板块，当前为 ${sections.length} 个`);
  }
  const seen = new Set();
  sections.forEach((item, index) => {
    const base = `[${index}]`;
    if (!isPlainObject(item)) {
      err(base, '必须是映射');
      return;
    }
    rejectUnknownKeys(item, ['id', 'enabled', 'title_en', 'title_zh', 'nav_en', 'nav_zh'], base, err, {
      emoji: 'sections.yml 不再允许 emoji 字段',
    });
    const id = reqString(item, 'id', base, err);
    if (id !== undefined) {
      if (!SECTION_IDS.includes(id)) {
        err(`${base}.id`, `未知板块 id "${id}"，只允许 ${SECTION_IDS.join(' / ')}`);
      } else if (SECTION_IDS[index] !== id) {
        err(`${base}.id`, `板块顺序必须为 ${SECTION_IDS.join(' → ')}（此处应为 "${SECTION_IDS[index]}"）`);
      }
      if (seen.has(id)) err(`${base}.id`, `板块 id "${id}" 重复`);
      seen.add(id);
    }
    if (!hasOwn(item, 'enabled')) err(`${base}.enabled`, '缺少必填字段');
    else if (typeof item.enabled !== 'boolean') err(`${base}.enabled`, '必须是布尔值 true 或 false');
    reqString(item, 'title_en', base, err);
    reqString(item, 'title_zh', base, err);
    // Optional primary-navigation labels: both present or both omitted.
    const hasNavEn = hasOwn(item, 'nav_en');
    const hasNavZh = hasOwn(item, 'nav_zh');
    if (hasNavEn !== hasNavZh) {
      const missing = hasNavEn ? 'nav_zh' : 'nav_en';
      err(`${base}.${missing}`, 'nav_en 与 nav_zh 必须成对出现（要么都省略，要么都填写非空字符串）');
    } else if (hasNavEn) {
      for (const key of ['nav_en', 'nav_zh']) {
        if (typeof item[key] !== 'string') err(`${base}.${key}`, '必须是字符串');
        else if (item[key].trim() === '') err(`${base}.${key}`, '不能为空');
      }
    }
  });
}

function validateNews(list, err) {
  list.forEach((item, index) => {
    const base = `[${index}]`;
    if (!isPlainObject(item)) {
      err(base, '必须是映射');
      return;
    }
    rejectUnknownKeys(item, ['date', 'type', 'ref', 'text_en', 'text_zh'], base, err, {
      emoji: 'news.yml 不再允许 emoji 字段',
    });
    const date = reqString(item, 'date', base, err);
    if (date !== undefined) {
      checkDate(date, NEWS_DATE_PATTERN, `${base}.date`, err, '日期必须是 YYYY.MM（如 "2026.10"）');
    }
    reqString(item, 'text_en', base, err);
    reqString(item, 'text_zh', base, err);
    if (hasOwn(item, 'type')) {
      if (typeof item.type !== 'string' || !NEWS_TYPES.includes(item.type)) {
        err(`${base}.type`, `必须是 ${NEWS_TYPES.join(' / ')} 之一`);
      }
    }
    if (hasOwn(item, 'ref')) {
      if (typeof item.ref !== 'string' || item.ref.trim() === '') {
        err(`${base}.ref`, '必须是非空的 id 字符串');
      }
    }
  });
  checkDescending(list, err);
}

function validateProjects(list, err, rootDir) {
  const seenIds = new Set();
  list.forEach((item, index) => {
    const base = `[${index}]`;
    if (!isPlainObject(item)) {
      err(base, '必须是映射');
      return;
    }
    rejectUnknownKeys(item, PROJECT_KEYS, base, err);
    const id = reqString(item, 'id', base, err);
    if (id !== undefined) {
      if (!ID_PATTERN.test(id)) err(`${base}.id`, '必须是 kebab-case（小写字母、数字与连字符）');
      if (seenIds.has(id)) err(`${base}.id`, `项目 id "${id}" 在本文件内重复`);
      seenIds.add(id);
    }
    reqString(item, 'name', base, err);
    const kind = reqString(item, 'kind', base, err);
    if (kind !== undefined && /[\r\n]/.test(kind)) err(`${base}.kind`, '必须是单行短标签');
    if (hasOwn(item, 'icon') && item.icon !== null && item.icon !== '') {
      const problem = iconPathProblem(item.icon, rootDir);
      if (problem) err(`${base}.icon`, problem);
    }
    if (hasOwn(item, 'npm_package') && item.npm_package !== null && item.npm_package !== '') {
      if (typeof item.npm_package !== 'string') {
        err(`${base}.npm_package`, '必须是合法的 npm 包名（如 @scope/name），或留空表示未设置');
      } else if (!isNpmPackageName(item.npm_package)) {
        err(`${base}.npm_package`, '必须是合法的 npm 包名（小写字母、数字与 - . _，可带 @scope/ 前缀，最长 214 个字符）');
      }
    }
    const versionFields = ['npm_package', 'github_release', 'github_tag_prefix'].filter((key) => hasOwn(item, key));
    if (versionFields.length > 1) {
      err(base, `同一项目只能声明一个版本来源：npm_package / github_release / github_tag_prefix 互斥（当前同时出现 ${versionFields.join('、')}）`);
    }
    if (hasOwn(item, 'github_release') && item.github_release !== null && item.github_release !== '') {
      if (typeof item.github_release !== 'string' || !GITHUB_REPO_PATTERN.test(item.github_release)) {
        err(`${base}.github_release`, '必须是 owner/repo 格式的 GitHub 仓库（如 Ztqing/Aegisflow），或留空表示未设置');
      }
    }
    if (hasOwn(item, 'github_tag_prefix') && item.github_tag_prefix !== null && item.github_tag_prefix !== '') {
      const tagPrefix = item.github_tag_prefix;
      if (!isPlainObject(tagPrefix)) {
        err(`${base}.github_tag_prefix`, '必须是只含 repo 与 prefix 两个键的映射（如 { repo: "Ztqing4Agents/Skills", prefix: "folio-design/v" }），或留空表示未设置');
      } else {
        for (const key of Object.keys(tagPrefix)) {
          if (key !== 'repo' && key !== 'prefix') err(`${base}.github_tag_prefix.${key}`, '未知字段：github_tag_prefix 只允许 repo 与 prefix 两个键');
        }
        for (const key of ['repo', 'prefix']) {
          if (!hasOwn(tagPrefix, key)) err(`${base}.github_tag_prefix.${key}`, '缺少必填字段（github_tag_prefix 需要恰好 repo 与 prefix 两个键）');
        }
        if (hasOwn(tagPrefix, 'repo') && (typeof tagPrefix.repo !== 'string' || !GITHUB_REPO_PATTERN.test(tagPrefix.repo))) {
          err(`${base}.github_tag_prefix.repo`, '必须是 owner/repo 格式的 GitHub 仓库（如 Ztqing4Agents/Skills）');
        }
        if (hasOwn(tagPrefix, 'prefix') && (typeof tagPrefix.prefix !== 'string' || !GITHUB_TAG_PREFIX_PATTERN.test(tagPrefix.prefix))) {
          err(`${base}.github_tag_prefix.prefix`, '必须形如 folio-design/v（末段为 v 的 tag 前缀，不能写死版本号）');
        }
      }
    }
    reqString(item, 'summary_en', base, err);
    reqString(item, 'summary_zh', base, err);

    if (hasOwn(item, 'tags') && item.tags !== null) {
      if (!Array.isArray(item.tags)) {
        err(`${base}.tags`, '必须是字符串数组（可为 []）');
      } else {
        const seenTags = new Set();
        item.tags.forEach((tag, tagIndex) => {
          const field = `${base}.tags[${tagIndex}]`;
          if (typeof tag !== 'string') err(field, '必须是字符串');
          else if (tag.trim() === '') err(field, '不能为空');
          else if (seenTags.has(tag)) err(field, `标签 "${tag}" 重复`);
          else seenTags.add(tag);
        });
      }
    }
    if (hasOwn(item, 'links') && item.links !== null) {
      validateLinks(item.links, `${base}.links`, err, PROJECT_LINK_KEYS, { allowBilingual: true });
    }
  });
}

function validatePublications(list, err, rootDir) {
  list.forEach((item, index) => {
    const base = `[${index}]`;
    if (!isPlainObject(item)) {
      err(base, '必须是映射');
      return;
    }
    rejectUnknownKeys(item, PUBLICATION_KEYS, base, err, {
      badge: '旧字段 "badge" 已废弃，请改用 venue',
      venue_en: '旧字段 "venue_en" 已废弃，请改用 venue_full / links',
      venue_zh: '旧字段 "venue_zh" 已废弃，请改用 venue_full / links',
    });
    const id = reqString(item, 'id', base, err);
    if (id !== undefined && !ID_PATTERN.test(id)) {
      err(`${base}.id`, '必须是 kebab-case（小写字母、数字与连字符）');
    }
    reqString(item, 'venue', base, err);
    reqString(item, 'venue_full', base, err);
    reqString(item, 'title', base, err);
    reqString(item, 'summary_en', base, err);
    reqString(item, 'summary_zh', base, err);

    if (hasOwn(item, 'rank') && item.rank !== null && item.rank !== '') {
      if (typeof item.rank !== 'string') err(`${base}.rank`, '必须是字符串（或留空表示无等级）');
      else if (/[\r\n]/.test(item.rank)) err(`${base}.rank`, '必须是单行标签');
    }

    for (const lang of ['en', 'zh']) {
      const key = `authors_${lang}`;
      const field = `${base}.${key}`;
      if (!hasOwn(item, key)) {
        err(field, '缺少必填字段');
        continue;
      }
      if (!Array.isArray(item[key])) {
        err(field, '必须是字符串数组');
        continue;
      }
      if (item[key].length === 0) {
        err(field, '至少需要一位作者');
        continue;
      }
      item[key].forEach((author, authorIndex) => {
        const authorField = `${field}[${authorIndex}]`;
        if (typeof author !== 'string') err(authorField, '必须是字符串');
        else if (author.trim() === '') err(authorField, '不能为空');
      });
    }
    if (Array.isArray(item.authors_en) && Array.isArray(item.authors_zh)
      && item.authors_en.length !== item.authors_zh.length) {
      err(`${base}.authors_zh`, `authors_en 与 authors_zh 必须等长（${item.authors_en.length} 与 ${item.authors_zh.length}）`);
    }

    if (!hasOwn(item, 'links')) {
      err(`${base}.links`, '缺少必填字段（可为空映射 {}）');
    } else {
      validateLinks(item.links, `${base}.links`, err, PUBLICATION_LINK_KEYS);
    }

    let hasImage = false;
    if (hasOwn(item, 'image') && item.image !== null && item.image !== '') {
      if (typeof item.image !== 'string') {
        err(`${base}.image`, '必须是 /images/… 形式的站内路径');
      } else {
        hasImage = true;
        const problem = imagePathProblem(item.image, rootDir);
        if (problem) err(`${base}.image`, problem);
      }
    }

    if (hasImage) {
      for (const key of ['image_alt_en', 'image_alt_zh']) reqString(item, key, base, err);
      for (const key of ['image_width', 'image_height']) {
        const field = `${base}.${key}`;
        if (!hasOwn(item, key)) {
          err(field, '设置 image 时该项必填');
        } else if (typeof item[key] !== 'number' || !Number.isInteger(item[key]) || item[key] <= 0) {
          err(field, '必须是正整数（图片的真实像素尺寸）');
        }
      }
    } else {
      for (const key of IMAGE_ACCESSORY_KEYS) {
        if (!hasOwn(item, key)) continue;
        const value = item[key];
        if (value === null || value === '' || value === undefined) continue;
        err(`${base}.${key}`, '未设置 image 时不得单独出现图片附属字段');
      }
    }
  });
}

function validateIdTimeline(list, err, { withKebabId }) {
  list.forEach((item, index) => {
    const base = `[${index}]`;
    if (!isPlainObject(item)) {
      err(base, '必须是映射');
      return;
    }
    rejectUnknownKeys(item, ['id', 'date', 'text_en', 'text_zh'], base, err);
    const id = reqString(item, 'id', base, err);
    if (withKebabId && id !== undefined && !ID_PATTERN.test(id)) {
      err(`${base}.id`, '必须是 kebab-case（小写字母、数字与连字符）');
    }
    const date = reqString(item, 'date', base, err);
    if (date !== undefined) {
      checkDate(date, NEWS_DATE_PATTERN, `${base}.date`, err, '日期必须是 YYYY.MM（如 "2026.10"）');
    }
    reqString(item, 'text_en', base, err);
    reqString(item, 'text_zh', base, err);
  });
  checkDescending(list, err);
}

function validateEducation(list, err) {
  list.forEach((item, index) => {
    const base = `[${index}]`;
    if (!isPlainObject(item)) {
      err(base, '必须是映射');
      return;
    }
    rejectUnknownKeys(item, ['date', 'date_zh', 'text_en', 'text_zh'], base, err);
    const date = reqString(item, 'date', base, err);
    if (date !== undefined) {
      checkDate(date, EDUCATION_DATE_PATTERN, `${base}.date`, err, '日期格式应为 YYYY.MM 或 YYYY.MM - YYYY.MM / Now（如 "2024.09 - Now"）');
    }
    if (hasOwn(item, 'date_zh') && item.date_zh !== null && item.date_zh !== '') {
      if (typeof item.date_zh !== 'string') {
        err(`${base}.date_zh`, '必须是字符串（日期请用引号包裹）');
      } else {
        checkDate(item.date_zh, EDUCATION_DATE_PATTERN, `${base}.date_zh`, err, '日期格式应为 YYYY.MM 或 YYYY.MM - YYYY.MM / 至今（如 "2024.09 - 至今"）');
      }
    }
    reqString(item, 'text_en', base, err);
    reqString(item, 'text_zh', base, err);
  });
  checkDescending(list, err);
}

/* -------------------------------------------------------------------------- */
/* Cross-file checks                                                          */
/* -------------------------------------------------------------------------- */

function validateCrossFile(data, errFor) {
  // One global id namespace across publications, projects, honors and
  // competitions: news.ref is an untyped id, so it must resolve uniquely.
  const owners = new Map();
  for (const file of ['publications', 'projects', 'honors', 'competitions']) {
    const list = data[file];
    if (!Array.isArray(list)) continue;
    list.forEach((item, index) => {
      if (!isPlainObject(item) || typeof item.id !== 'string' || item.id.trim() === '') return;
      if (owners.has(item.id)) {
        errFor(file)(`[${index}].id`, `id "${item.id}" 与 ${owners.get(item.id)} 重复（publications / projects / honors / competitions 之间必须全局唯一）`);
      } else {
        owners.set(item.id, `data/${file}.yml [${index}]`);
      }
    });
  }

  // news.ref must resolve to one of those four canonical lists.
  if (Array.isArray(data.news)) {
    const canonical = new Set(owners.keys());
    data.news.forEach((item, index) => {
      if (!isPlainObject(item) || !hasOwn(item, 'ref')) return;
      if (typeof item.ref !== 'string' || item.ref.trim() === '') return;
      if (!canonical.has(item.ref)) {
        errFor('news')(`[${index}].ref`, `引用的 id "${item.ref}" 不存在于 publications / projects / honors / competitions 中`);
      }
    });
  }
}

/**
 * Walk every string value in a parsed file and apply the text rules.
 *
 * Rich-text fields are parsed with the same pure parser the renderer uses;
 * plain fields reject ** and any inline-link attempt. A news entry with a
 * `ref` may freely use inline links too: `ref` only adds optional cross-file
 * metadata and (for publications/projects with an external main link) a
 * small link icon after the sentence.
 */
function validateTextValues(file, rootValue, err) {
  const richPattern = RICH_TEXT_PATHS[file];
  const visit = (value, fieldPath) => {
    if (typeof value === 'string') {
      const glyph = firstForbiddenGlyph(value);
      if (glyph) err(fieldPath, `不允许 Emoji 或符号 ${glyph}（仅 copyright 的 © 可用，箭头由模板输出）`);
      if (RAW_HTML_PATTERN.test(value)) err(fieldPath, '不允许原始 HTML 标签（文本先转义，只有 **粗体** 与 [文字](链接) 会被渲染）');
      if (richPattern.test(fieldPath)) {
        const { error } = parseRichText(value);
        if (error) err(fieldPath, `富文本格式错误：${error}`);
      } else {
        if (value.includes('**')) err(fieldPath, '只有富文本字段允许 **粗体** 标记');
        if (hasLinkAttempt(value)) err(fieldPath, '只有富文本字段允许行内链接 [text](url)');
      }
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => visit(item, `${fieldPath}[${index}]`));
      return;
    }
    if (isPlainObject(value)) {
      for (const key of Object.keys(value)) {
        visit(value[key], fieldPath === '' ? key : `${fieldPath}.${key}`);
      }
    }
  };
  visit(rootValue, '');
}

/* -------------------------------------------------------------------------- */
/* Public API                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Load all data/*.yml files and validate them against the contracts.
 *
 * @param {string} rootDir Repository root containing data/ and public/.
 * @returns {{data: Record<string, any>, errors: string[], warnings: string[]}}
 */
export function loadAndValidate(rootDir) {
  const errors = [];
  const warnings = [];
  const data = {};
  const errFor = (file) => (field, message) => {
    errors.push(`data/${file}.yml → ${field}：${message}`);
  };

  // R0: exactly the eight agreed files.
  const dataDir = path.join(rootDir, 'data');
  let directoryEntries = [];
  try {
    directoryEntries = fs.readdirSync(dataDir, { withFileTypes: true });
  } catch (error) {
    errors.push(`data/ → (directory)：无法读取数据目录（${error.message}）`);
    return { data, errors, warnings };
  }
  const presentNames = directoryEntries.map((entry) => entry.name).filter((name) => name !== '.DS_Store');
  for (const name of DATA_FILES) {
    if (!presentNames.includes(`${name}.yml`)) {
      errors.push(`data/${name}.yml → (file)：缺少约定的数据文件`);
    }
  }
  for (const name of presentNames.sort()) {
    if (!name.endsWith('.yml') || !DATA_FILES.includes(name.slice(0, -4))) {
      errors.push(`data/${name} → (file)：data/ 只允许 8 个约定的 YAML 文件`);
    }
  }

  // R1: YAML parsing and top-level types.
  for (const name of DATA_FILES) {
    const filePath = path.join(dataDir, `${name}.yml`);
    let text;
    try {
      text = fs.readFileSync(filePath, 'utf8');
    } catch (error) {
      if (error && error.code !== 'ENOENT') errFor(name)('(file)', `无法读取：${error.message}`);
      continue;
    }
    if (text.trim() === '') {
      errFor(name)('(file)', `文件为空；空列表请写 []，不要留空文件${name === 'site' ? '或 sections' : ''}`);
      continue;
    }
    try {
      data[name] = load(text);
    } catch (error) {
      const line = error && error.mark && Number.isInteger(error.mark.line) ? error.mark.line + 1 : null;
      errFor(name)(line === null ? '(file)' : `第 ${line} 行`, `YAML 解析失败：${error && error.reason ? error.reason : String(error)}`);
      continue;
    }
    if (name === 'site') {
      if (!isPlainObject(data[name])) errFor(name)('(root)', '顶层必须是映射（key: value）');
    } else if (!Array.isArray(data[name])) {
      errFor(name)('(root)', '顶层必须是列表（以 "- " 开头；空列表写 []）');
    }
  }

  // R2–R12: per-file contracts.
  if (isPlainObject(data.site)) validateSite(data.site, errFor('site'), rootDir);
  if (Array.isArray(data.sections)) validateSections(data.sections, errFor('sections'));
  if (Array.isArray(data.news)) validateNews(data.news, errFor('news'));
  if (Array.isArray(data.projects)) validateProjects(data.projects, errFor('projects'), rootDir);
  if (Array.isArray(data.publications)) validatePublications(data.publications, errFor('publications'), rootDir);
  if (Array.isArray(data.honors)) validateIdTimeline(data.honors, errFor('honors'), { withKebabId: true });
  if (Array.isArray(data.competitions)) validateIdTimeline(data.competitions, errFor('competitions'), { withKebabId: true });
  if (Array.isArray(data.education)) validateEducation(data.education, errFor('education'));

  validateCrossFile(data, errFor);

  for (const name of DATA_FILES) {
    if (name === 'site') {
      if (isPlainObject(data.site)) validateTextValues('site', data.site, errFor('site'));
    } else if (Array.isArray(data[name])) {
      validateTextValues(name, data[name], errFor(name));
    }
  }

  // R12: warnings that never fail the check.
  if (Array.isArray(data.sections)) {
    const about = data.sections.find((item) => isPlainObject(item) && item.id === 'about');
    if (about && about.enabled === false) {
      warnings.push('data/sections.yml → about.enabled：Hero 已关闭，页面将没有 h1；只有确定要隐藏个人简介时才应这样做');
    }
    for (const section of data.sections) {
      if (!isPlainObject(section) || typeof section.id !== 'string' || section.id === 'about') continue;
      const list = data[section.id];
      if (section.enabled === true && Array.isArray(list) && list.length === 0) {
        warnings.push(`data/sections.yml → ${section.id}.enabled：data/${section.id}.yml 为空，该板块与顶栏锚点会自动隐藏`);
      }
    }
  }

  return { data, errors, warnings };
}

/**
 * Sections rendered on the page, in sections.yml order. `about` only depends
 * on its enabled flag; every other section also needs a non-empty data list.
 *
 * @param {Record<string, any>} data Parsed data returned by loadAndValidate().
 * Optional `nav_en` / `nav_zh` labels (present together in the data) are
 * carried through as strings ('' when the section has no override).
 *
 * @returns {{id: string, enabled: boolean, title_en: string, title_zh: string, nav_en: string, nav_zh: string}[]}
 */
export function getVisibleSections(data) {
  const sections = data && Array.isArray(data.sections) ? data.sections : [];
  return sections
    .filter((section) => {
      if (!isPlainObject(section) || section.enabled !== true) return false;
      if (section.id === 'about') return true;
      const list = data[section.id];
      return Array.isArray(list) && list.length > 0;
    })
    .map((section) => ({
      id: section.id,
      enabled: section.enabled,
      title_en: section.title_en,
      title_zh: section.title_zh,
      nav_en: typeof section.nav_en === 'string' ? section.nav_en : '',
      nav_zh: typeof section.nav_zh === 'string' ? section.nav_zh : '',
    }));
}

/**
 * One-line summary printed by scripts/check-data.mjs on success.
 *
 * @param {Record<string, any>} data Parsed data returned by loadAndValidate().
 */
export function formatSummary(data) {
  const counts = ['news', 'projects', 'publications', 'honors', 'competitions', 'education']
    .map((name) => `${name}=${Array.isArray(data[name]) ? data[name].length : 0}`)
    .join(' ');
  const visible = getVisibleSections(data);
  return `Data check passed: 8 files; ${counts}; visible sections=${visible.length} (${visible.map((section) => section.id).join(', ')})`;
}
