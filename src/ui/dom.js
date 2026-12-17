import { OWNER } from '../config.js';
// Safe DOM helpers: text always goes through textContent, never innerHTML.
export function el(tag, opts = {}, children = []) {
  const node = document.createElement(tag);
  const { className, text, attrs } = opts;
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  if (attrs) for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  (Array.isArray(children) ? children : [children]).forEach((c) => c && node.appendChild(c));
  return node;
}

export function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

// Only https: URLs (optionally from an allow-listed host) are ever rendered as links, frames or images.
export function safeUrl(url, hosts) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') return null;
    if (hosts && !hosts.includes(u.hostname)) return null;
    return u;
  } catch { return null; }
}
export function safeLink(url, label, hosts) {
  const u = safeUrl(url, hosts);
  return u ? el('a', { text: label, attrs: { href: u.href, target: '_blank', rel: 'noopener noreferrer' } }) : null;
}
export function copyrightEl(rights) {
  if (!OWNER.name) return null;
  const year = String(new Date().getFullYear());
  const p = el('p', { className: 'copy' });
  p.appendChild(document.createTextNode('\u00a9 ' + year + ' '));
  const a = safeLink(OWNER.url, OWNER.name);
  p.appendChild(a || document.createTextNode(OWNER.name));
  if (rights) p.appendChild(document.createTextNode(' \u00b7 ' + rights));
  return p;
}
