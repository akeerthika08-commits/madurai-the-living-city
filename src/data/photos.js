// Real photographs from Wikipedia / Wikimedia Commons (public, CORS-enabled APIs). Nothing is stored or proxied.
import { safeUrl } from '../ui/dom.js';

const cache = new Map();
const BAD = /logo|icon|map|flag|symbol|seal|emblem|locator|location|commons-|wikidata|edit-|signature|diagram|plan\b|coat of arms/i;
const FILE_HOSTS = ['commons.wikimedia.org', 'en.wikipedia.org'];

export const commonsSearchUrl = (q) => `https://commons.wikimedia.org/w/index.php?search=${encodeURIComponent(q)}&ns6=1`;

function parse(data, re) {
  const test = re ? new RegExp(re, 'i') : null;
  return Object.values(data?.query?.pages || {})
    .sort((a, b) => (a.index || 0) - (b.index || 0))
    .map((p) => {
      const ii = p.imageinfo?.[0];
      const title = String(p.title || '');
      if (!ii || !/^image\/(jpeg|png)$/.test(ii.mime || '') || (ii.width || 0) < 600 || BAD.test(title) || (test && !test.test(title))) return null;
      const thumb = safeUrl(ii.thumburl, ['upload.wikimedia.org']), page = safeUrl(ii.descriptionurl, FILE_HOSTS);
      if (!thumb || !page) return null;
      return {
        thumb: thumb.href, page: page.href,
        title: title.replace(/^File:/, '').replace(/\.[a-z]+$/i, '').replace(/_/g, ' '),
        license: String(ii.extmetadata?.LicenseShortName?.value || '').replace(/<[^>]*>/g, ''),
      };
    }).filter(Boolean);
}

async function call(base, params, signal) {
  const u = new URL(base);
  Object.entries({ action: 'query', format: 'json', origin: '*', prop: 'imageinfo', iiprop: 'url|mime|size|extmetadata', iiurlwidth: '720', iiextmetadatafilter: 'LicenseShortName', ...params }).forEach(([k, v]) => u.searchParams.set(k, v));
  const res = await fetch(u.href, { signal, referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error('http ' + res.status);
  return res.json();
}

// 1) images used in the landmark's Wikipedia article, 2) fall back to a Commons search. Returns [] when not enough.
export async function loadPhotos({ wiki, query, re }, signal) {
  const key = wiki || query;
  if (cache.has(key)) return cache.get(key);
  let out = [];
  try {
    if (wiki) out = parse(await call('https://en.wikipedia.org/w/api.php', { generator: 'images', titles: wiki, redirects: '1', gimlimit: '50' }, signal));
  } catch (e) { if (e.name === 'AbortError') throw e; }
  if (out.length < 4 && query) {
    try {
      const more = parse(await call('https://commons.wikimedia.org/w/api.php', { generator: 'search', gsrsearch: `${query} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '40' }, signal), re);
      const seen = new Set(out.map((p) => p.thumb));
      more.forEach((p) => { if (!seen.has(p.thumb)) out.push(p); });
    } catch (e) { if (e.name === 'AbortError') throw e; }
  }
  out = out.slice(0, 8);
  cache.set(key, out);
  return out;
}
