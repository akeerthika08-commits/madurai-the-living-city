import { el, clear, copyrightEl } from './dom.js';
import { GROUPS, NOTE_TYPES, tx } from '../data/landmarks.js';
import { t } from '../i18n.js';

const STATUS = { NOT_FOUND: 'statusNotFound' };
const WEBGL_MSG = {
  NO_WEBGL: ['This browser or device cannot run 3D graphics. Browse the places in the list instead.', 'இந்த உலாவி அல்லது சாதனத்தில் 3D இயங்காது. பட்டியலில் இடங்களைப் பாருங்கள்.'],
  WEBGL_FAILED: ['The 3D view could not start. Retry, or browse the list.', '3D காட்சி தொடங்கவில்லை. மீண்டும் முயற்சிக்கவும் அல்லது பட்டியலைப் பாருங்கள்.'],
  CONTEXT_LOST: ['The 3D view stopped working. Retry, or browse the list.', '3D காட்சி நின்றுவிட்டது. மீண்டும் முயற்சிக்கவும் அல்லது பட்டியலைப் பாருங்கள்.'],
};

export function createCityHUD(root, store, { onReset, onFilter }) {
  const { actions, landmarks } = store;
  let filter = '', group = null;
  const lang = () => store.getState().lang;

  // Brand
  const title = el('h1', { className: 'brand__title' }), sub = el('span'), tag = el('p', { className: 'brand__tag' });
  const meta = el('p', { className: 'brand__meta' }), status = el('p', { className: 'brand__status', attrs: { role: 'status', 'aria-live': 'polite' } });
  title.append(document.createTextNode(''), sub);
  const brand = el('header', { className: 'brand' }, [title, tag, meta, status]);
  const titleText = document.createTextNode(''); title.prepend(titleText);

  // Controls (top-right)
  const aboutBtn = el('button', { className: 'ctl', attrs: { type: 'button' } });
  const enBtn = el('button', { className: 'seg', text: 'EN', attrs: { type: 'button', lang: 'en', 'aria-label': 'English' } });
  const taBtn = el('button', { className: 'seg', text: 'தமிழ்', attrs: { type: 'button', lang: 'ta', 'aria-label': 'தமிழ்' } });
  const sw = el('button', { className: 'switch', attrs: { type: 'button', role: 'switch', 'aria-checked': 'false' } }, [el('span', { className: 'switch__ico', text: '☀' }), el('span', { className: 'switch__ico', text: '☾' }), el('span', { className: 'switch__knob' })]);
  const swLabel = el('span', { className: 'sr-only' });
  const resetBtn = el('button', { className: 'ctl ctl--icon', text: '↺', attrs: { type: 'button' } });
  const nav = el('nav', { className: 'topctl', attrs: { 'aria-label': 'Main' } }, [aboutBtn, el('div', { className: 'segs', attrs: { role: 'group', 'aria-label': 'Language' } }, [enBtn, taBtn]), sw, resetBtn]);
  sw.append(swLabel);

  // Legend (bottom-left) — also filters markers
  const legendHead = el('p', { className: 'legend__head' });
  const legend = el('aside', { className: 'legend panel', attrs: { 'aria-label': 'Legend' } }, [legendHead]);
  const legendBtns = {};
  Object.keys(GROUPS).forEach((g) => {
    const dot = el('span', { className: 'dot' }); dot.style.background = GROUPS[g].color;
    const name = el('span', { className: 'legend__name' }), cnt = el('span', { className: 'legend__cnt' });
    const b = el('button', { className: 'legend__row', attrs: { type: 'button', 'aria-pressed': 'false' } }, [dot, name, cnt]);
    b._name = name; b._cnt = cnt; cnt.textContent = String(landmarks.filter((l) => l.group === g).length).padStart(2, '0');
    b.addEventListener('click', () => { group = group === g ? null : g; onFilter(group); renderList(); syncLegend(); });
    legend.appendChild(b); legendBtns[g] = b;
  });
  function syncLegend() {
    Object.entries(legendBtns).forEach(([g, b]) => { b.setAttribute('aria-pressed', String(group === g)); b.classList.toggle('is-on', group === g); });
  }

  // Bottom explore button + hint
  const exploreBtn = el('button', { className: 'explore', attrs: { type: 'button', 'aria-expanded': 'false', 'aria-controls': 'landmark-menu' } });
  const exploreTxt = el('span'); const exploreIco = el('span', { className: 'explore__ico', text: '▴' });
  exploreBtn.append(exploreTxt, exploreIco);
  const hint = el('p', { className: 'hint' });

  // Menu (also the 2D fallback list)
  const search = el('input', { attrs: { type: 'search' } });
  const sections = el('div', { className: 'sections' });
  const emptyP = el('p'); const clearBtn = el('button', { className: 'btn', attrs: { type: 'button' } });
  const empty = el('div', { attrs: { hidden: '' } }, [emptyP, clearBtn]);
  const menuTitle = el('h2'); const menuCount = el('span', { className: 'menu__count' });
  const menuClose = el('button', { className: 'sheet-close', text: '\u2715', attrs: { type: 'button' } });
  const menuBody = el('div', { className: 'menu__body' }, [search, sections, empty]);
  const menu = el('nav', { className: 'panel menu', attrs: { id: 'landmark-menu', hidden: '' } }, [el('div', { className: 'sheet-grab', attrs: { 'aria-hidden': 'true' } }), el('div', { className: 'menu__head' }, [menuTitle, menuCount, menuClose]), menuBody]);

  // About dialog
  const closeAbout = el('button', { className: 'btn btn-primary', attrs: { type: 'button' } });
  const aboutT = el('h2', { attrs: { id: 'about-title' } }), aboutBody = el('p'); const aboutX = el('button', { className: 'sheet-close sheet-close--abs', text: '\u2715', attrs: { type: 'button' } });
  const rows = ['documented', 'tradition', 'simulated'].map((k) => ({ k, badge: el('span', { className: `badge badge--${k === 'documented' ? 'history' : k}` }), txt: document.createTextNode('') }));
  const rowTxt = { documented: 'aboutDoc', tradition: 'aboutTrad', simulated: 'aboutSim' };
  const about = el('section', { className: 'panel dialog', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'about-title', hidden: '' } }, [aboutX, aboutT, aboutBody, ...rows.map((r) => el('p', {}, [r.badge, r.txt])), closeAbout]);
  const scrim = el('div', { className: 'scrim', attrs: { hidden: '' } });

  // Fallback banner
  const bTitle = el('h2'), bMsg = el('p'), bNote = el('p'); const retryBtn = el('button', { className: 'btn btn-primary', attrs: { type: 'button' } });
  const banner = el('section', { className: 'banner', attrs: { role: 'alert', hidden: '' } }, [bTitle, bMsg, retryBtn, bNote]);

  const copy = copyrightEl(); const chrome = el('div', { className: 'chrome' }, [brand, nav, legend, hint, exploreBtn, copy]);
  root.append(chrome, menu, scrim, about, banner);

  aboutBtn.addEventListener('click', () => actions.openAbout());
  closeAbout.addEventListener('click', () => actions.closeTopOverlay());
  aboutX.addEventListener('click', () => actions.closeTopOverlay());
  menuClose.addEventListener('click', () => actions.closeTopOverlay());
  scrim.addEventListener('click', () => actions.closeTopOverlay());
  exploreBtn.addEventListener('click', () => actions.toggleMenu());
  enBtn.addEventListener('click', () => actions.setLang('en'));
  taBtn.addEventListener('click', () => actions.setLang('ta'));
  sw.addEventListener('click', () => actions.setDayNight(store.getState().dayNight === 'night' ? 'day' : 'night'));
  resetBtn.addEventListener('click', onReset);
  retryBtn.addEventListener('click', () => store.retryWebgl?.());
  search.addEventListener('input', () => { filter = search.value.trim().toLowerCase(); renderList(); });
  clearBtn.addEventListener('click', () => { search.value = ''; filter = ''; group = null; onFilter(null); syncLegend(); renderList(); search.focus(); });

  // Swipe down on the bottom sheet (phones) to close it.
  const mobile = window.matchMedia('(max-width: 767px)');
  let sy = null, dy = 0;
  menu.addEventListener('touchstart', (e) => {
    if (!mobile.matches || !store.getState().webglAvailable) return;
    if (menuBody.scrollTop <= 0 || e.target.closest('.menu__head, .sheet-grab')) { sy = e.touches[0].clientY; dy = 0; }
  }, { passive: true });
  menu.addEventListener('touchmove', (e) => {
    if (sy === null) return;
    dy = e.touches[0].clientY - sy;
    if (dy > 0) { menu.style.transition = 'none'; menu.style.transform = `translateY(${dy}px)`; if (e.cancelable) e.preventDefault(); }
    else { dy = 0; menu.style.transform = ''; }
  }, { passive: false });
  const endSwipe = () => {
    if (sy === null) return;
    const d = dy; sy = null; dy = 0; menu.style.transition = ''; menu.style.transform = '';
    if (d > 90) actions.closeTopOverlay();
  };
  menu.addEventListener('touchend', endSwipe); menu.addEventListener('touchcancel', endSwipe);

  function renderList() {
    clear(sections);
    const L = lang(); let shown = 0;
    Object.keys(GROUPS).forEach((g) => {
      if (group && group !== g) return;
      const items = landmarks.filter((l) => l.group === g && (!filter || [l.name.en, l.name.ta, l.type.en, l.type.ta].some((s) => s.toLowerCase().includes(filter))));
      if (!items.length) return;
      shown += items.length;
      const dot = el('span', { className: 'dot' }); dot.style.background = GROUPS[g].color;
      const ul = el('ul', { className: 'grid' });
      items.forEach((lm) => {
        const idx = landmarks.indexOf(lm) + 1;
        const b = el('button', { className: 'card-btn', attrs: { type: 'button' } }, [
          el('span', { className: 'card-btn__no', text: String(idx).padStart(2, '0') }), el('span', { className: 'card-btn__name', text: tx(lm.name, L) }), el('span', { className: 'card-btn__cat', text: tx(lm.type, L) }),
        ]);
        b.style.setProperty('--c', GROUPS[g].color);
        b.addEventListener('click', () => actions.selectLandmark(lm.id));
        ul.appendChild(el('li', {}, b));
      });
      sections.appendChild(el('section', { className: 'sec' }, [el('h3', { className: 'sec__head' }, [dot, document.createTextNode(tx(GROUPS[g].label, L) + ' '), el('span', { text: String(items.length).padStart(2, '0') })]), ul]));
    });
    empty.hidden = shown > 0;
  }

  function render(state, prev = {}) {
    const L = state.lang, detail = state.view === 'detail', fallback = !state.webglAvailable;
    document.documentElement.lang = L;
    chrome.hidden = detail;
    titleText.nodeValue = t('title', L) + ' '; sub.textContent = '/ ' + t('subtitle', L); tag.textContent = t('tagline', L);
    const d = new Date(), tm = d.toLocaleTimeString(L === 'ta' ? 'ta-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit' });
    meta.textContent = `${tm} · ${t(state.dayNight === 'night' ? 'night' : 'day', L)} · ${t('simulated', L)}`;
    const sm = STATUS[state.statusMessage] ? t(STATUS[state.statusMessage], L) : WEBGL_MSG[state.statusMessage] ? WEBGL_MSG[state.statusMessage][L === 'ta' ? 1 : 0] : state.statusMessage;
    status.textContent = !fallback ? sm || '' : '';
    aboutBtn.textContent = t('about', L); resetBtn.setAttribute('aria-label', t('reset', L)); resetBtn.title = t('reset', L);
    enBtn.setAttribute('aria-pressed', String(L === 'en')); taBtn.setAttribute('aria-pressed', String(L === 'ta'));
    sw.setAttribute('aria-checked', String(state.dayNight === 'night')); swLabel.textContent = t(state.dayNight === 'night' ? 'night' : 'day', L);
    sw.classList.toggle('is-night', state.dayNight === 'night');
    legendHead.textContent = t('legend', L);
    Object.entries(legendBtns).forEach(([g, b]) => { b._name.textContent = tx(GROUPS[g].label, L); });
    exploreTxt.textContent = t('explore', L); hint.textContent = t('hint', L);
    const open = state.overlay === 'menu';
    exploreBtn.setAttribute('aria-expanded', String(open)); exploreIco.textContent = open ? '▾' : '▴';
    search.placeholder = t('filterPh', L); search.setAttribute('aria-label', t('filterPh', L));
    menuTitle.textContent = t('explore', L); menuCount.textContent = `${landmarks.length} ${t('places', L)}`;
    emptyP.textContent = t('noMatch', L); clearBtn.textContent = t('clear', L);
    menu.hidden = detail || !(open || fallback); menu.classList.toggle('menu--fallback', fallback);
    menuClose.hidden = fallback; menuClose.setAttribute('aria-label', t('close', L)); aboutX.setAttribute('aria-label', t('close', L));
    bTitle.textContent = t('noWebgl', L); bMsg.textContent = sm || WEBGL_MSG.NO_WEBGL[L === 'ta' ? 1 : 0]; bNote.textContent = t('fallbackNote', L); retryBtn.textContent = t('retry', L);
    banner.hidden = !fallback; if (fallback) banner.after(menu);
    aboutT.textContent = t('aboutTitle', L); aboutBody.textContent = t('aboutBody', L); closeAbout.textContent = t('close', L);
    rows.forEach((r) => { r.badge.textContent = tx(NOTE_TYPES[r.k], L); r.txt.nodeValue = ' ' + t(rowTxt[r.k], L); });
    about.hidden = scrim.hidden = state.overlay !== 'info';
    renderList(); syncLegend();
    if (prev.overlay !== 'menu' && open) search.focus();
    if (prev.overlay === 'menu' && !open && !detail) exploreBtn.focus();
    if (prev.overlay !== 'info' && state.overlay === 'info') closeAbout.focus();
    if (prev.overlay === 'info' && state.overlay !== 'info') aboutBtn.focus();
    if (prev.view === 'detail' && !detail) exploreBtn.focus();
  }
  setInterval(() => render(store.getState(), store.getState()), 60000);
  return { render };
}
