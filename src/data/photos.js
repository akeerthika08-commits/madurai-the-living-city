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

async function call(base, params, signal, plain = false) {
  const u = new URL(base);
  const base0 = plain ? {} : { prop: 'imageinfo', iiprop: 'url|mime|size|extmetadata', iiurlwidth: '720', iiextmetadatafilter: 'LicenseShortName' };
  Object.entries({ action: 'query', format: 'json', origin: '*', ...base0, ...params }).forEach(([k, v]) => u.searchParams.set(k, v));
  const res = await fetch(u.href, { signal, referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error('http ' + res.status);
  return res.json();
}
const quiet = async (fn) => { try { return await fn(); } catch (e) { if (e.name === 'AbortError') throw e; return null; } };

// 1) images in the landmark's Wikipedia article (explicit title, then the best search hits),
// 2) a Commons search. Returns [] when there are not enough real photos.
export async function loadPhotos({ wiki, query, re }, signal) {
  const key = (wiki || '') + '|' + query;
  if (cache.has(key)) return cache.get(key);
  const out = [], seen = new Set();
  const add = (list) => list.forEach((p) => { if (!seen.has(p.thumb)) { seen.add(p.thumb); out.push(p); } });
  const titles = wiki ? [wiki] : [];
  if (query) {
    const hits = await quiet(() => call('https://en.wikipedia.org/w/api.php', { list: 'search', srsearch: query, srlimit: '4' }, signal, true));
    const test = re ? new RegExp(re, 'i') : null;
    (hits?.query?.search || []).forEach((h) => { if ((!test || test.test(h.title)) && !titles.includes(h.title.replace(/ /g, '_'))) titles.push(h.title.replace(/ /g, '_')); });
  }
  for (const title of titles.slice(0, 4)) {
    if (out.length >= 6) break;
    const data = await quiet(() => call('https://en.wikipedia.org/w/api.php', { generator: 'images', titles: title, redirects: '1', gimlimit: '50' }, signal));
    if (data) add(parse(data));
  }
  if (out.length < 4 && query) {
    const data = await quiet(() => call('https://commons.wikimedia.org/w/api.php', { generator: 'search', gsrsearch: `${query} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '40' }, signal));
    if (data) add(parse(data, re));
  }
  const res = out.slice(0, 8);
  cache.set(key, res);
  return res;
}
