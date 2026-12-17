import { el, clear, safeLink, safeUrl, copyrightEl } from './dom.js';
import { NOTE_TYPES, LANDMARKS, GROUPS, getLandmark, getHotspot, tx } from '../data/landmarks.js';
import { getExtras } from '../data/extras.js';
import { loadPhotos, commonsSearchUrl } from '../data/photos.js';
import { t } from '../i18n.js';

const MAP_HOSTS = ['www.google.com', 'www.openstreetmap.org'];
const FILE_HOSTS = ['commons.wikimedia.org', 'en.wikipedia.org'];
const firstSentence = (s) => { const m = s.match(/^.*?[.;](\s|$)/); return (m ? m[0] : s).trim(); };

export function createDetailView(root, store, { onReset, getScene }) {
  const { actions } = store;
  let shownKey = null, io = null, io2 = null, io3 = null, abort = null, L = 'en';

  const aside = el('aside', { className: 'detail', attrs: { 'aria-label': 'Landmark details', hidden: '' } });
  root.appendChild(aside);

  const reveal = (node, delay = 0) => { node.classList.add('reveal'); node.style.setProperty('--d', `${delay}ms`); return node; };
  const words = (text) => text.split(' ').map((w, i) => { const inner = el('span', { text: w + ' ' }); inner.style.setProperty('--i', String(i)); return el('span', { className: 'word' }, inner); });
  const badgeCls = (k) => `badge badge--${k === 'documented' ? 'history' : k}`;

  // Keep long names (e.g. Thiruparankundram) within the hero: shrink until every word fits and at most ~3 lines are used.
  const fitTitle = () => {
    const title = aside.querySelector('#detail-title'); if (!title) return;
    title.style.fontSize = '';
    const box = title.parentElement, cs = getComputedStyle(title);
    let size = parseFloat(cs.fontSize); const lh = parseFloat(cs.lineHeight) / size || 1;
    const words = [...title.querySelectorAll('.word')];
    for (let i = 0; i < 40 && size > 30; i++) {
      const wide = words.some((w) => w.offsetWidth > box.clientWidth), tall = title.getBoundingClientRect().height > size * lh * 3.3;
      if (!wide && !tall) break;
      size *= 0.93; title.style.fontSize = size.toFixed(1) + 'px';
    }
  };
  let fitTimer = null;
  window.addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitTitle, 120); });

  function build(lm, lang) {
    L = lang; abort?.abort(); io?.disconnect(); io2?.disconnect(); io3?.disconnect();
    abort = new AbortController();
    clear(aside);
    const X = getExtras(lm.id), idx = LANDMARKS.indexOf(lm) + 1, total = LANDMARKS.length, name = tx(lm.name, L);

    const back = el('button', { className: 'btn btn-dark', text: t('back', L), attrs: { type: 'button' } });
    back.addEventListener('click', () => actions.backToCity());
    const reset = el('button', { className: 'btn', text: t('resetBtn', L), attrs: { type: 'button' } });
    reset.addEventListener('click', onReset);
    const night = el('button', { className: 'btn', attrs: { type: 'button' } });
    night.addEventListener('click', () => actions.setDayNight(store.getState().dayNight === 'night' ? 'day' : 'night'));
    const lg = el('button', { className: 'btn', text: L === 'ta' ? 'EN' : 'தமிழ்', attrs: { type: 'button', lang: L === 'ta' ? 'en' : 'ta' } });
    lg.addEventListener('click', () => actions.setLang(L === 'ta' ? 'en' : 'ta'));
    const top = el('div', { className: 'topbar' }, [back, el('span', { className: 'topbar__brand', text: t('title', L) + ' / ' + t('subtitle', L) }), lg, night, reset]);

    const chapters = [['hero', 'chIntro'], ['about', 'chAbout'], ['read', 'chStruct'], ['story', 'chStory'], ['visit', 'chVisit'], ['photos', 'chPhotos'], ['where', 'chWhere'], ['more', 'chMore']];
    const dots = el('nav', { className: 'dots', attrs: { 'aria-label': t('nav', L) } });
    chapters.forEach(([id, key]) => {
      const b = el('button', { attrs: { type: 'button', 'aria-label': t(key, L), 'data-dot': id } });
      b.addEventListener('click', () => aside.querySelector(`#ch-${id}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
      dots.appendChild(b);
    });

    // Hero
    const title = el('h2', { className: 'hero__title', attrs: { tabindex: '-1', id: 'detail-title' } }, words(L === 'ta' ? name : name.toUpperCase()));
    const hero = el('section', { className: 'hero', attrs: { id: 'ch-hero' } }, [
      el('div', { className: 'hero__text' }, [
        el('p', { className: 'tag', text: `${String(idx).padStart(2, '0')} / ${String(total).padStart(2, '0')} · ${tx(GROUPS[lm.group].label, L)} · ${tx(lm.type, L)}` }),
        title, el('p', { className: 'hero__tagline', text: tx(lm.tagline, L) }), el('p', { className: 'hero__lead', text: tx(lm.overview, L) }),
        el('p', { className: 'tag', text: tx(X.era, L) }), el('span', { className: 'badge badge--simulated', text: t('simBadge', L) }),
      ]),
      el('p', { className: 'scroll-cue', text: t('scroll', L) }),
    ]);

    // 1. About: scrollable cards
    const card = (h, body, d) => {
      const b = el('div', { className: 'card__body', text: body, attrs: { tabindex: '0', role: 'region', 'aria-label': h } });
      return reveal(el('article', { className: 'card' }, [el('h3', { text: h }), b]), d);
    };
    const factsCard = X.facts.length ? (() => {
      const ul = el('ul', { className: 'facts' }); X.facts.forEach((f) => ul.appendChild(el('li', { text: tx(f, L) })));
      return reveal(el('article', { className: 'card' }, [el('h3', { text: t('facts', L) }), el('div', { className: 'card__body', attrs: { tabindex: '0', role: 'region', 'aria-label': t('facts', L) } }, ul)]), 0);
    })() : null;
    const about = el('section', { className: 'chapter', attrs: { id: 'ch-about' } }, [
      el('p', { className: 'tag', text: t('ch1', L) }), reveal(el('h2', { className: 'chapter__title', text: name })),
      el('div', { className: 'cards' }, [
        card(t('ov', L), tx(lm.overview, L), 0), card(t('period', L), tx(X.era, L), 80), card(t('matters', L), tx(X.matters, L), 160),
        card(t('arch', L), tx(lm.architectureNotes, L), 0), card(t('addressT', L), `${tx(X.address, L)}\n\n${tx(lm.locationContext, L)}`, 80), factsCard || card(t('hist', L), tx(lm.historyNotes, L), 160),
      ].filter(Boolean)),
    ]);

    // 2. Read the landmark (hotspots with one line of information each)
    const hsList = el('ul', { className: 'hs-list' });
    lm.hotspots.forEach((hs, i) => {
      const b = el('button', { className: 'hs', attrs: { type: 'button', 'data-hotspot': hs.id, 'aria-pressed': 'false' } }, [
        el('span', { className: 'hs__no', text: String(i + 1).padStart(2, '0') }),
        el('span', {}, [el('span', { className: 'hs__name', text: tx(hs.title, L) }), el('small', { text: firstSentence(tx(hs.summary, L)) })]),
      ]);
      b.addEventListener('click', () => actions.setHotspot(hs.id));
      hsList.appendChild(el('li', {}, b));
    });
    const hsCard = el('div', { className: 'hs-card', attrs: { hidden: '', 'aria-live': 'polite' } });
    const read = el('section', { className: 'read', attrs: { id: 'ch-read' } }, [
      el('div', { className: 'read__card panel' }, [el('p', { className: 'tag', text: t('ch2', L) }), el('h3', { className: 'read__title', text: t('readT', L) }), el('p', { className: 'muted', text: t('readP', L) }), hsList, hsCard]),
    ]);

    // 3. History vs tradition vs simulation
    const note = (cls, badge, h, text, d) => reveal(el('article', { className: `note ${cls}` }, [el('span', { className: badgeCls(cls === 'note--history' ? 'documented' : cls === 'note--sim' ? 'simulated' : 'tradition'), text: badge }), el('h3', { text: h }), el('div', { className: 'card__body', text, attrs: { tabindex: '0', role: 'region', 'aria-label': h } })]), d);
    const story = el('section', { className: 'chapter', attrs: { id: 'ch-story' } }, [
      el('p', { className: 'tag', text: t('ch3', L) }), reveal(el('h2', { className: 'chapter__title', text: t(lm.traditionAndLegendNotes ? 'ch3t' : 'hist', L) })),
      el('div', { className: lm.traditionAndLegendNotes ? 'cards cards--2' : 'cards cards--1' }, [
        note('note--history', tx(NOTE_TYPES.documented, L), t('hist', L), tx(lm.historyNotes, L), 0),
        lm.traditionAndLegendNotes && note('note--tradition', tx(NOTE_TYPES.tradition, L), t('trad', L), tx(lm.traditionAndLegendNotes, L), 120),
      ].filter(Boolean)),
      note('note--sim', tx(NOTE_TYPES.simulated, L), t('sim', L), tx(lm.simulationNote, L), 0),
    ]);

    // 4. Visitor guide
    const V = X.visit, vcard = (key, v, d) => card(t(key, L), tx(v, L), d);
    const visitCards = el('div', { className: 'cards' }, [vcard('timings', V.timings, 0), vcard('entry', V.entry, 80), vcard('best', V.best, 160), vcard('reach', V.reach, 0), vcard('rules', V.rules, 80), vcard('tipsT', V.tips, 160)]);
    const nearIds = X.nearby || [];
    const nearWrap = nearIds.length ? el('div', { className: 'near' }, [el('h3', { text: t('nearby', L) }), el('div', { className: 'chips' }, nearIds.map((id) => {
      const o = getLandmark(id), b = el('button', { className: 'chip', text: tx(o.name, L), attrs: { type: 'button' } });
      b.style.setProperty('--c', GROUPS[o.group].color); b.addEventListener('click', () => actions.selectLandmark(id)); return b;
    }))]) : null;
    const visit = el('section', { className: 'chapter', attrs: { id: 'ch-visit' } }, [
      el('p', { className: 'tag', text: t('ch4', L) }), reveal(el('h2', { className: 'chapter__title', text: t('visitT', L) })),
      el('p', { className: 'callout callout--warn', text: t('verify', L) }), visitCards, nearWrap,
    ].filter(Boolean));

    // 5. Photographs: shown only when at least four real photos load
    const grid = el('div', { className: 'photos' });
    const commons = safeLink(commonsSearchUrl(X.mapQuery), t('moreCommons', L), ['commons.wikimedia.org']);
    const photos = el('section', { className: 'chapter', attrs: { id: 'ch-photos', hidden: '' } }, [
      el('p', { className: 'tag', text: t('ch5', L) }), reveal(el('h2', { className: 'chapter__title', text: `${t('photosT', L)} ${name}` })),
      el('p', { className: 'muted', text: t('photosNote', L) }), grid, commons && el('p', { className: 'photos__more' }, commons),
    ].filter(Boolean));
    const dotPhotos = () => aside.querySelector('[data-dot="photos"]');
    const loadNow = async () => {
      try {
        const list = await loadPhotos({ wiki: X.wiki, query: X.mapQuery, re: X.photoRe }, abort.signal);
        const settled = await Promise.all(list.map((p) => new Promise((resolve) => {
          const img = new Image();
          img.alt = p.title; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
          const done = (ok) => resolve(ok ? { p, img } : null);
          img.onload = () => done(true); img.onerror = () => done(false);
          setTimeout(() => done(false), 9000);
          img.src = p.thumb;
        })));
        const ok = settled.filter(Boolean).slice(0, 6);
        if (ok.length < 4 || abort.signal.aborted) return;
        ok.forEach(({ p, img }, i) => {
          const a = safeLink(p.page, t('photoLabel', L), FILE_HOSTS);
          grid.appendChild(reveal(el('figure', { className: i === 0 ? 'ph ph--lead' : 'ph' }, [img, el('figcaption', {}, [el('span', { text: p.title }), a, p.license && el('small', { text: p.license })].filter(Boolean))]), i * 70));
        });
        photos.hidden = false; const d = dotPhotos(); if (d) d.hidden = false;
        grid.querySelectorAll('.reveal').forEach((n) => io.observe(n));
        io2.observe(photos);
      } catch { /* photos are optional: the section simply stays hidden */ }
    };

    // 6. Location + map
    const q = X.mapQuery;
    const gm = safeUrl('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q), MAP_HOSTS);
    const osm = safeUrl('https://www.openstreetmap.org/search?query=' + encodeURIComponent(q), MAP_HOSTS);
    const embed = new URL('https://www.google.com/maps'); embed.searchParams.set('q', q); embed.searchParams.set('output', 'embed'); embed.searchParams.set('hl', L);
    const frameSrc = safeUrl(embed.href, MAP_HOSTS);
    const frame = el('iframe', { attrs: { title: `${t('mapTitle', L)} ${name}`, loading: 'lazy', referrerpolicy: 'strict-origin-when-cross-origin', sandbox: 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox' } });
    const link = (u, label) => u && el('a', { className: 'btn btn-dark', text: label, attrs: { href: u.href, target: '_blank', rel: 'noopener noreferrer' } });
    const where = el('section', { className: 'chapter', attrs: { id: 'ch-where' } }, [
      el('p', { className: 'tag', text: t('ch6', L) }), reveal(el('h2', { className: 'chapter__title', text: t('whereT', L) })),
      el('div', { className: 'where' }, [
        el('div', { className: 'card' }, [el('h3', { text: t('address', L) }), el('p', { text: tx(X.address, L) }), el('div', { className: 'btnrow' }, [link(gm, t('openMaps', L)), link(osm, t('openOSM', L))].filter(Boolean)), el('p', { className: 'muted small', text: t('mapNote', L) })]),
        el('div', { className: 'mapbox' }, frame),
      ]),
    ]);
    let mapLoaded = false;
    const loadMap = () => { if (!mapLoaded && frameSrc) { mapLoaded = true; frame.src = frameSrc.href; } };

    // 7. Explore more + footer
    const more = el('div', { className: 'cards cards--4' });
    LANDMARKS.filter((l) => l.group === lm.group && l !== lm).concat(LANDMARKS.filter((l) => l.group !== lm.group)).slice(0, 6).forEach((o, i) => {
      const b = el('button', { className: 'more', attrs: { type: 'button' } }, [
        el('span', { className: 'tag', text: `${String(LANDMARKS.indexOf(o) + 1).padStart(2, '0')} · ${tx(GROUPS[o.group].label, L)}` }),
        el('span', { className: 'more__name', text: tx(o.name, L) }), el('span', { className: 'more__go', text: t('open', L) }),
      ]);
      b.style.setProperty('--c', GROUPS[o.group].color); b.addEventListener('click', () => actions.selectLandmark(o.id));
      more.appendChild(reveal(el('div', {}, b), i * 80));
    });
    const refs = el('ul', { className: 'refs' });
    (lm.references || []).forEach((r) => { const a = safeLink(r.url, r.label, ['en.wikipedia.org']); if (a) refs.appendChild(el('li', {}, a)); });
    const back2 = el('button', { className: 'btn btn-dark', text: t('back2', L), attrs: { type: 'button' } });
    back2.addEventListener('click', () => actions.backToCity());
    const moreSec = el('section', { className: 'chapter', attrs: { id: 'ch-more' } }, [
      el('p', { className: 'tag', text: t('ch7', L) }), reveal(el('h2', { className: 'chapter__title', text: t('keep', L) })), more, back2,
      el('footer', { className: 'foot' }, [el('p', { className: 'tag', text: t('further', L) }), refs, el('p', { className: 'muted', text: t('disclaimer', L) }), copyrightEl(t('rights', L))].filter(Boolean)),
    ]);

    aside.append(top, dots, hero, about, read, story, visit, photos, where, moreSec);
    aside._hsCard = hsCard; aside._night = night;

    io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('in')), { root: aside, threshold: 0.12 });
    aside.querySelectorAll('.reveal').forEach((n) => io.observe(n));
    io2 = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) aside.querySelectorAll('[data-dot]').forEach((d) => d.classList.toggle('is-on', d.dataset.dot === e.target.id.slice(3)));
    }), { root: aside, rootMargin: '-45% 0px -45% 0px' });
    aside.querySelectorAll('section[id^="ch-"]').forEach((s) => io2.observe(s));
    io3 = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { if (e.target.id === 'ch-where') loadMap(); } }), { root: aside, rootMargin: '300px 0px' });
    io3.observe(where);
    const pd = aside.querySelector('[data-dot="photos"]'); if (pd) pd.hidden = true;
    loadNow();
    requestAnimationFrame(() => { fitTitle(); hero.classList.add('in'); });
    document.fonts?.ready.then(() => { if (!aside.hidden) fitTitle(); });
  }

  aside.addEventListener('scroll', () => {
    const sc = getScene(), rd = aside.querySelector('#ch-read');
    sc?.setAutoRotate(aside.scrollTop < window.innerHeight * 0.7);
    if (rd) sc?.setHotspotsVisible(aside.scrollTop > rd.offsetTop - window.innerHeight * 0.6 && aside.scrollTop < rd.offsetTop + rd.offsetHeight);
  }, { passive: true });

  function renderHotspot(lm, state) {
    const card = aside._hsCard, hs = getHotspot(lm, state.activeHotspotId);
    aside.querySelectorAll('[data-hotspot]').forEach((b) => { const on = b.dataset.hotspot === state.activeHotspotId; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('is-on', on); });
    aside._night.textContent = state.dayNight === 'night' ? t('toDay', L) : t('toNight', L);
    card.hidden = !hs; clear(card);
    if (hs) card.append(el('span', { className: badgeCls(hs.noteType), text: tx(NOTE_TYPES[hs.noteType], L) }), el('h4', { text: tx(hs.title, L) }), el('p', { className: 'hs-card__p', text: tx(hs.summary, L) }));
  }

  function render(state) {
    const lm = state.view === 'detail' ? getLandmark(state.selectedLandmarkId) : null;
    aside.hidden = !lm;
    if (!lm) { shownKey = null; abort?.abort(); return; }
    const key = lm.id + state.lang;
    if (shownKey !== key) {
      const same = shownKey && shownKey.startsWith(lm.id), top = aside.scrollTop;
      shownKey = key; build(lm, state.lang);
      aside.scrollTop = same ? top : 0;
      if (!same) { getScene()?.setHotspotsVisible(false); aside.querySelector('#detail-title').focus({ preventScroll: true }); }
    }
    L = state.lang; renderHotspot(lm, state);
  }
  return { render };
}
