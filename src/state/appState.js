// Single source of truth. UI and scene both subscribe to this store.
import { LANDMARKS, getLandmark, getHotspot } from '../data/landmarks.js';

const initial = () => ({
  view: 'city', selectedLandmarkId: null, overlay: 'none', activeHotspotId: null,
  dayNight: 'day', webglAvailable: true, statusMessage: '', lang: 'en',
});

export function createStore() {
  let state = initial();
  const subs = new Set();
  const set = (patch) => {
    if (Object.keys(patch).every((k) => state[k] === patch[k])) return;
    const prev = state;
    state = { ...state, ...patch };
    subs.forEach((fn) => fn(state, prev));
  };
  const base = () => (state.webglAvailable ? 'none' : 'fallback');

  const actions = {
    // Clicking a marker / list item goes straight to that landmark's detail page.
    selectLandmark(id) {
      if (!getLandmark(id)) { set({ statusMessage: 'NOT_FOUND' }); return; }
      set({ selectedLandmarkId: id, view: 'detail', activeHotspotId: null, overlay: base(), statusMessage: '' });
    },
    backToCity() {
      set({ view: 'city', selectedLandmarkId: null, activeHotspotId: null, overlay: base() });
    },
    toggleMenu() {
      if (!state.webglAvailable) return;
      set({ overlay: state.overlay === 'menu' ? 'none' : 'menu' });
    },
    openAbout() { set({ overlay: 'info' }); },
    setHotspot(id) {
      const lm = getLandmark(state.selectedLandmarkId);
      if (id !== null && !getHotspot(lm, id)) return;
      set({ activeHotspotId: id === state.activeHotspotId ? null : id });
    },
    // Escape: hotspot → overlay (menu/about) → detail → city
    closeTopOverlay() {
      if (state.activeHotspotId) { set({ activeHotspotId: null }); return true; }
      if (state.overlay === 'menu' || state.overlay === 'info') { set({ overlay: base() }); return true; }
      if (state.view === 'detail') { actions.backToCity(); return true; }
      return false;
    },
    resetState() {
      set({ view: 'city', selectedLandmarkId: null, activeHotspotId: null, overlay: base(), statusMessage: '' });
    },
    setLang(l) { set({ lang: l === 'ta' ? 'ta' : 'en' }); },
    setDayNight(mode) { set({ dayNight: mode === 'night' ? 'night' : 'day' }); },
    setWebgl(available, message = '') {
      set({ webglAvailable: available, overlay: available ? (state.overlay === 'fallback' ? 'none' : state.overlay) : 'fallback', statusMessage: message });
    },
  };

  return { getState: () => state, subscribe: (fn) => { subs.add(fn); return () => subs.delete(fn); }, actions, landmarks: LANDMARKS };
}
