import '@fontsource-variable/fraunces';
import '@fontsource-variable/fraunces/wght-italic.css';
import '@fontsource-variable/dm-sans';
import '@fontsource/noto-sans-tamil/400.css';
import '@fontsource/noto-sans-tamil/500.css';
import '@fontsource/noto-sans-tamil/600.css';
import '@fontsource/noto-sans-tamil/700.css';
import '@fontsource/noto-serif-tamil/400.css';
import '@fontsource/noto-serif-tamil/500.css';
import '@fontsource/noto-serif-tamil/600.css';
import './styles/tokens.css';
import './styles/layout.css';
import { createStore } from './state/appState.js';
import { CityScene } from './scene/CityScene.js';
import { createCityHUD } from './ui/CityHUD.js';
import { createDetailView } from './ui/LandmarkDetailView.js';

const store = createStore();
const { actions } = store;
let scene = null;
const sceneRoot = document.getElementById('scene-root');

const handleReset = () => { actions.resetState(); scene?.resetCamera(); };
const hud = createCityHUD(document.getElementById('hud-root'), store, { onReset: handleReset, onFilter: (g) => scene?.setGroupFilter(g) });
const detail = createDetailView(document.getElementById('detail-root'), store, { onReset: handleReset, getScene: () => scene });

function startScene() {
  if (scene) return;
  if (!CityScene.isWebGLAvailable()) {
    actions.setWebgl(false, 'NO_WEBGL');
    return;
  }
  try {
    scene = new CityScene(sceneRoot, {
      onSelectLandmark: (id) => actions.selectLandmark(id),
      onContextLost: () => { scene?.dispose(); scene = null; actions.setWebgl(false, 'CONTEXT_LOST'); },
    });
    actions.setWebgl(true, '');
    scene.setLabels(store.getState().lang);
    syncScene(store.getState(), {}, true);
  } catch {
    scene?.dispose(); scene = null;
    actions.setWebgl(false, 'WEBGL_FAILED');
  }
}
store.retryWebgl = startScene;

function syncScene(s, p, initial = false) {
  document.documentElement.dataset.theme = s.dayNight === 'night' ? 'night' : 'day';
  if (!scene) return;
  if (initial || s.dayNight !== p.dayNight) scene.setDayNight(s.dayNight, initial);
  if (s.lang !== p.lang) scene.setLabels(s.lang);
  const inDetail = s.view === 'detail' && !!s.selectedLandmarkId;
  const modeChanged = initial || s.view !== p.view || s.selectedLandmarkId !== p.selectedLandmarkId;
  if (modeChanged) {
    scene.setDetail(inDetail ? s.selectedLandmarkId : null);
    if (inDetail) scene.focusLandmark(s.selectedLandmarkId, { hero: true });
    else if (!initial) scene.resetCamera();
  }
  scene.setActiveHotspot(s.activeHotspotId);
  if (!initial && s.activeHotspotId !== p.activeHotspotId) {
    if (s.activeHotspotId) scene.focusHotspot(s.selectedLandmarkId, s.activeHotspotId);
    else if (inDetail && !modeChanged) scene.focusLandmark(s.selectedLandmarkId, { hero: true });
  }
}

store.subscribe((s, p) => { hud.render(s, p); detail.render(s, p); syncScene(s, p); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && actions.closeTopOverlay()) e.preventDefault(); });

hud.render(store.getState());
detail.render(store.getState());
startScene();
