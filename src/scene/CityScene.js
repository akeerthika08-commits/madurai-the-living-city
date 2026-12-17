import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import { LANDMARKS, GROUPS, getLandmark, getHotspot, tx } from '../data/landmarks.js';
import { createCameraMotion, reducedMotion } from '../motion/cameraMotion.js';

export const DEFAULT_VIEW = { position: { x: 150, y: 138, z: 140 }, target: { x: 3, y: -2, z: -3 } };
const ISL = { cx: 3, cz: -3, w: 172, d: 170 }; // square-ish floating island (stylized, not to scale)

const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y + h / 2, z);
  return o;
};
function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// Scale a box's UVs so a repeating texture keeps a constant world-size per cell.
function scaleUV(geo, w, h, d, tw, th) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < 24; i++) {
    const f = Math.floor(i / 4);
    if (f === 2 || f === 3) { uv.setXY(i, 0.03, 0.03); continue; } // roofs: plain wall colour
    const su = (f < 2 ? d : w) / tw, sv = h / th;
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  return geo;
}

export class CityScene {
  static isWebGLAvailable() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch { return false; }
  }

  constructor(container, handlers = {}) {
    Object.assign(this, {
      container, h: handlers, disposed: false, hoverId: null, detailId: null, activeHotspot: null,
      autoWanted: true, glowMats: [], bldMats: [], waters: [], traffic: [], clouds: [], groups: {},
      markerEls: {}, groupFilter: null, hotspotGroups: {}, tod: { t: 0 }, vo: { k: 0 }, clock: new THREE.Clock(),
      pointerDown: null, v3: new THREE.Vector3(), roads: [],
    });

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); // throws if no context
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.canvas = this.renderer.domElement;
    this.canvas.id = 'scene-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(this.canvas);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.5, 900);
    const v = DEFAULT_VIEW;
    this.camera.position.set(v.position.x, v.position.y, v.position.z);
    this.controls = new OrbitControls(this.camera, this.canvas);
    Object.assign(this.controls, {
      enableDamping: true, dampingFactor: 0.08, enablePan: false, autoRotateSpeed: 0.7,
      minDistance: 14, maxDistance: 300, minPolarAngle: 0.25, maxPolarAngle: 1.38,
    });
    this.controls.target.set(v.target.x, v.target.y, v.target.z);
    this.controls.update();
    this.motion = createCameraMotion(this.camera, this.controls);

    this.hemi = new THREE.HemisphereLight(0xcfe4ff, 0xf1dcb0, 1.1);
    this.sun = new THREE.DirectionalLight(0xffe2b8, 2.6);
    this.sun.position.set(-60, 90, 70);
    Object.assign(this.sun.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 10, far: 320 });
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.sun.shadow.bias = -0.0006;
    this.sun.target.position.set(ISL.cx, 0, ISL.cz);
    this.scene.add(this.hemi, this.sun, this.sun.target);

    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.markerLayer = document.createElement('div');
    this.markerLayer.className = 'markers';
    container.appendChild(this.markerLayer);

    this.build();
    this.bind();
    this.resize();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);

    if (!reducedMotion()) { // gentle intro sweep
      this.camera.position.set(v.position.x * 1.35, v.position.y * 1.5, v.position.z * 1.35);
      this.motion.flyTo(DEFAULT_VIEW, { duration: 2.4 });
    }
  }

  mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.02, ...o }); }
  glow(color = 0xe5b45b) {
    const m = this.mat(color, { emissive: 0xe5b45b, emissiveIntensity: 0.1, roughness: 0.45, metalness: 0.3 });
    this.glowMats.push(m); return m;
  }
  waterMat(rep) {
    const tex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#2f9fb0'; g.fillRect(0, 0, w, h);
      const r = rng(11);
      for (let i = 0; i < 70; i++) {
        g.strokeStyle = `rgba(255,255,255,${0.1 + r() * 0.18})`; g.lineWidth = 1 + r() * 2;
        const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y - 4, x + 30 + r() * 40, y); g.stroke();
      }
    }, true);
    tex.repeat.set(rep[0], rep[1]);
    this.waters.push(tex);
    return new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, roughness: 0.18, metalness: 0.1 });
  }

  // ---------- Build (SIMULATED / stylized, not to scale) ----------
  makeShared() {
    const M = (c, o) => this.mat(c, o);
    const stucco = canvasTex(384, 160, (c, W, H) => {
      const r = rng(7), pl = ['#f2d08a', '#d9503f', '#3f9a85', '#f4ead6', '#6b63c9', '#e88ac0', '#4aa3df'];
      c.fillStyle = '#b8573b'; c.fillRect(0, 0, W, H); c.fillStyle = '#e5b45b'; c.fillRect(0, 0, W, 9); c.fillRect(0, H - 9, W, 9);
      for (let i = 0; i < 12; i++) {
        const x = 6 + i * 31.5;
        c.fillStyle = '#6e2a1f'; c.fillRect(x, 22, 26, 118); c.fillStyle = '#8b3a29'; c.beginPath(); c.arc(x + 13, 22, 13, Math.PI, 0); c.fill();
        c.fillStyle = pl[Math.floor(r() * 7)]; c.beginPath(); c.arc(x + 13, 60, 8, 0, 7); c.fill();
        c.fillStyle = pl[Math.floor(r() * 7)]; c.fillRect(x + 6, 70, 14, 46);
        c.fillStyle = pl[Math.floor(r() * 7)]; c.fillRect(x + 2, 118, 22, 8);
      }
    }, true);
    const glass = new THREE.MeshStandardMaterial({ color: 0x86b8d6, roughness: 0.15, metalness: 0.5, emissive: 0xffd28a, emissiveIntensity: 0 });
    this.glassMats = [glass];
    this.S = {
      stone: M(0xdbc8a4), dark: M(0x5e3f2b), band: M(0xb7613f), cornice: M(0xe0b568), gold: this.glow(), glass,
      white: M(0xf3efe6), red: M(0xc9774e), rock: M(0x9d927f, { flatShading: true }), rock2: M(0x7f9a68, { flatShading: true }),
      road: M(0x4d5963, { roughness: 0.95 }), wood: M(0x9a6b3f), brick: M(0xb9573a), sand: M(0xdac69b), green: M(0x5f9446, { flatShading: true }),
      stucco: new THREE.MeshStandardMaterial({ map: stucco, roughness: 0.8 }),
    };
  }

  build() {
    const M = (c, o) => this.mat(c, o);
    const add = (o) => { this.scene.add(o); return o; };
    const { cx, cz, w, d } = ISL;
    this.makeShared();
    const S = this.S;

    // island body
    add(box(w, 1.4, d, M(0xf1e6c8), cx, -1.4, cz));
    add(box(w - 3, 0.08, d - 3, M(0xd6dfb8), cx, 0, cz));
    const under = new THREE.ConeGeometry(1, 40, 4); under.rotateY(Math.PI / 4);
    const earth = new THREE.Mesh(under, M(0xc79f78, { flatShading: true }));
    earth.scale.set(w * 0.7071, 1, d * 0.7071); earth.rotation.x = Math.PI; earth.position.set(cx, -1.4 - 20, cz);
    add(earth);
    [[-60, -30, 40, 6], [70, -26, 60, 5], [10, -40, -64, 4]].forEach(([x, y, z, r]) => {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), M(0xb99372, { flatShading: true }));
      rock.position.set(x, y, z); add(rock);
    });

    // roads
    const line = M(0xf2e6c8);
    const road = (x, z, rw, rd) => { add(box(rw, 0.06, rd, S.road, x, 0.08, z)); this.roads.push({ x, z, w: rw, d: rd }); };
    const frame = (fw, fd, t) => { road(0, fd / 2, fw + t, t); road(0, -fd / 2, fw + t, t); road(fw / 2, 0, t, fd); road(-fw / 2, 0, t, fd); };
    frame(32, 30, 2.2); frame(42, 40, 2.2);
    road(6, -23, 2.2, 6); road(6, -48, 2.2, 44); road(0, 46.5, 2.2, 53); road(37.5, 14, 33, 2.2); road(-52, 0, 62, 2.2);
    for (let x = 22; x < 54; x += 6) add(box(2.2, 0.02, 0.18, line, x, 0.14, 14));

    this.zones = LANDMARKS.map((l) => ({ x: l.position.x, z: l.position.z, hx: l.hx, hz: l.hz }));
    const free = (x, z, r, withRoads = true) => {
      if (z > -39 && z < -22) return false;
      for (const zn of this.zones) if (zn.hx && Math.abs(x - zn.x) < zn.hx + r + 1 && Math.abs(z - zn.z) < zn.hz + r + 1) return false;
      if (x < cx - w / 2 + 3 || x > cx + w / 2 - 3 || z < cz - d / 2 + 3 || z > cz + d / 2 - 3) return false;
      if (withRoads) for (const rd of this.roads) if (Math.abs(x - rd.x) < rd.w / 2 + r + 0.4 && Math.abs(z - rd.z) < rd.d / 2 + r + 0.4) return false;
      return true;
    };

    // city fabric textures
    const winTex = canvasTex(64, 64, (g, W, H) => {
      g.fillStyle = '#f6efe3'; g.fillRect(0, 0, W, H); g.fillStyle = '#d9cdb8'; g.fillRect(0, H - 6, W, 6);
      g.fillStyle = '#5f7f94'; g.fillRect(16, 12, 32, 34); g.fillStyle = '#8fb0c4'; g.fillRect(16, 12, 32, 12);
      g.fillStyle = '#fff'; g.fillRect(31, 12, 2, 34);
    }, true);
    const litTex = canvasTex(64, 64, (g, W, H) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffc46b'; g.fillRect(16, 12, 32, 34); }, true);
    const bld = new THREE.MeshStandardMaterial({ map: winTex, emissiveMap: litTex, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.9 });
    this.bldMats.push(bld);

    const R = rng(42), heights = [2.2, 3.4, 4.8, 6.4, 8.6], lists = heights.map(() => []);
    const pal = [0xf2e6d0, 0xe8c9a8, 0xd99b7c, 0xe9d49b, 0xbfd0d6, 0xf6f1e8, 0xcfa58a].map((c) => new THREE.Color(c));
    for (let x = cx - w / 2 + 3; x < cx + w / 2 - 2; x += 4.2) for (let z = cz - d / 2 + 3; z < cz + d / 2 - 2; z += 4.2) {
      const px = x + (R() - 0.5), pz = z + (R() - 0.5), fw = 2.4 + R() * 0.8, fd = 2.4 + R() * 0.8;
      if (!free(px, pz, 1.8)) continue;
      const rel = Math.max(Math.abs(px) / 21, Math.abs(pz) / 20), q = R();
      const far = Math.hypot(px, pz) > 60;
      const bi = rel < 1.15 ? (q < 0.7 ? 0 : 1) : far ? (q < 0.6 ? 0 : q < 0.9 ? 1 : 2) : q < 0.4 ? 1 : q < 0.78 ? 2 : q < 0.95 ? 3 : 4;
      lists[bi].push({ px, pz, sx: fw / 2.8, sz: fd / 2.8, c: pal[Math.floor(R() * pal.length)] });
    }
    const mtx = new THREE.Matrix4();
    heights.forEach((hh, i) => {
      const L = lists[i]; if (!L.length) return;
      const geo = scaleUV(new THREE.BoxGeometry(2.8, hh, 2.8).translate(0, hh / 2, 0), 2.8, hh, 2.8, 1.3, 1.2);
      const im = new THREE.InstancedMesh(geo, bld, L.length);
      L.forEach((b, k) => { mtx.compose(new THREE.Vector3(b.px, 0.08, b.pz), new THREE.Quaternion(), new THREE.Vector3(b.sx, 1, b.sz)); im.setMatrixAt(k, mtx); im.setColorAt(k, b.c); });
      im.castShadow = im.receiveShadow = true; add(im);
    });

    const trees = [];
    this.roads.forEach((rd) => {
      const along = rd.w > rd.d, len = along ? rd.w : rd.d, off = (along ? rd.d : rd.w) / 2 + 1.2;
      for (let t = -len / 2 + 2; t < len / 2; t += 5.5) for (const sgn of [-1, 1]) {
        const px = rd.x + (along ? t : sgn * off), pz = rd.z + (along ? sgn * off : t);
        if (R() < 0.6 && free(px, pz, 0.7, false)) trees.push([px, pz, 0.8 + R() * 0.6]);
      }
    });
    const tg = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), M(0x6f9a4e, { flatShading: true }), trees.length);
    trees.forEach(([px, pz, s], k) => {
      mtx.compose(new THREE.Vector3(px, 0.08 + s * 1.1, pz), new THREE.Quaternion(), new THREE.Vector3(s, s * 1.15, s));
      tg.setMatrixAt(k, mtx); tg.setColorAt(k, new THREE.Color().setHSL(0.25 + R() * 0.07, 0.4, 0.3 + R() * 0.1));
    });
    tg.castShadow = true; add(tg);

    // landmarks
    const B = {
      temple: (g) => this.buildTemple(g), palace: (g) => this.buildMahal(g), river: (g) => this.buildRiver(g), tank: (g) => this.buildTank(g),
      hillTemple: (g, lm) => this.buildHillTemple(g, lm), shrine: (g, lm) => this.buildShrine(g, lm), library: (g, lm) => this.buildLibrary(g, lm),
      hospital: (g, lm) => this.buildHospital(g, lm), market: (g, lm) => this.buildMarket(g, lm), mandapam: (g, lm) => this.buildMandapam(g, lm),
      station: (g, lm) => this.buildStation(g, lm), bus: (g, lm) => this.buildBus(g, lm), airport: (g, lm) => this.buildAirport(g, lm),
      hill: (g, lm) => this.buildHill(g, lm), itpark: (g, lm) => this.buildIT(g, lm), excavation: (g, lm) => this.buildDig(g, lm),
      museum: (g, lm) => { const inner = new THREE.Group(); inner.scale.setScalar(0.75); this.buildMahal(inner); g.add(inner); },
    };
    LANDMARKS.forEach((lm) => {
      const g = new THREE.Group();
      g.position.set(lm.position.x, lm.position.y, lm.position.z);
      B[lm.kind](g, lm);
      g.traverse((o) => { o.userData.landmarkId = lm.id; if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      add(g); this.groups[lm.id] = g;
    });

    // simulated vehicles
    const colors = [0xe5b45b, 0xd9503f, 0xf4ead6, 0x3f8f9b, 0x2c3e50, 0xc0794a];
    const lane = (axis, fixed, a, b, n, base) => {
      for (let i = 0; i < n; i++) {
        const car = new THREE.Group();
        car.add(box(1.5, 0.45, 0.75, this.mat(colors[((i + Math.abs(a)) % 6)], { roughness: 0.4 }), 0, 0, 0), box(0.8, 0.35, 0.65, this.mat(0x1f2f3a, { roughness: 0.2 }), -0.1, 0.45, 0));
        car.traverse((o) => { o.castShadow = true; });
        add(car);
        const dir = i % 2 ? 1 : -1;
        this.traffic.push({ car, axis, fixed: fixed + dir * 0.55, min: a, max: b, v: dir * (3 + i * 0.5), p: a + ((b - a) / n) * i, base });
      }
    };
    lane('x', 14, 21, 54, 6, 0.1); lane('z', 0, 21, 73, 6, 0.1); lane('z', 6, -36, -24, 3, 0.9);

    // clouds (simulated drift)
    for (let i = 0; i < 5; i++) {
      const c = new THREE.Group(), cm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 1, transparent: true, opacity: 0.85 });
      for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(2.4 + (k % 3) * 0.7, 12, 8), cm); s.position.set(k * 4, (k % 2) * 1.3, (k % 3) * 1.6); c.add(s); }
      c.position.set(-150 + i * 70, 48 + (i % 2) * 6, -70 + i * 30); c.userData.speed = 1.2 + i * 0.3;
      add(c); this.clouds.push(c);
    }

    // single hover light + disc + ring (tinted by category)
    this.hoverLight = new THREE.PointLight(0xffffff, 0, 70, 2); add(this.hoverLight);
    this.hoverDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    this.hoverDisc.rotation.x = -Math.PI / 2; this.hoverDisc.position.y = 0.3; add(this.hoverDisc);
    this.hoverRing = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0 }));
    this.hoverRing.rotation.x = -Math.PI / 2; this.hoverRing.position.y = 0.32; add(this.hoverRing);
    this.hoverK = 0;

    // markers + hotspots
    LANDMARKS.forEach((lm, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'marker'; b.style.setProperty('--c', GROUPS[lm.group].color);
      const n = document.createElement('span'); n.className = 'marker__num'; n.textContent = String(i + 1);
      const tip = document.createElement('span'); tip.className = 'marker__tip';
      const nm = document.createElement('span'); const sub = document.createElement('small');
      tip.append(nm, sub); b.append(n, tip);
      b._nm = nm; b._sub = sub;
      b.addEventListener('click', () => this.h.onSelectLandmark?.(lm.id));
      b.addEventListener('pointerenter', () => { this.hoverId = lm.id; });
      b.addEventListener('pointerleave', () => { if (this.hoverId === lm.id) this.hoverId = null; });
      this.markerLayer.appendChild(b); this.markerEls[lm.id] = b;

      const hg = new THREE.Group(); hg.visible = false;
      lm.hotspots.forEach((hs) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), new THREE.MeshBasicMaterial({ color: 0x19a7b8, depthTest: false }));
        m.position.set(lm.position.x + hs.offset.x, lm.position.y + hs.offset.y + 1, lm.position.z + hs.offset.z);
        m.renderOrder = 9; m.userData.hotspotId = hs.id;
        const halo = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.09, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false }));
        halo.rotation.x = Math.PI / 2; halo.renderOrder = 9; m.add(halo); hg.add(m);
      });
      add(hg); this.hotspotGroups[lm.id] = hg;
    });
    this.setLabels('en');
  }

  setLabels(lang) {
    LANDMARKS.forEach((lm, i) => {
      const b = this.markerEls[lm.id], name = tx(lm.name, lang);
      b._nm.textContent = name; b._sub.textContent = `${tx(GROUPS[lm.group].label, lang)} · ${tx(lm.type, lang)}`;
      b.setAttribute('aria-label', `${i + 1}. ${name}`);
    });
  }
  setGroupFilter(g) { this.groupFilter = g; }

  // ----- landmark builders (all simplified & stylized) -----
  gopuram(parent, x, z, rot, s, tiers) {
    const S = this.S, t = new THREE.Group(), h = 1.25 * s;
    t.add(box(9 * s, 2 * s, 6.4 * s, S.stone, 0, 0, 0));
    t.add(box(2.2 * s, 1.5 * s, 6.6 * s, S.dark, 0, 0, 0));
    let y = 2 * s;
    for (let i = 0; i < tiers; i++) {
      const k = i / (tiers - 1), tw = (8.2 - 4.6 * k) * s, td = (5.4 - 3 * k) * s;
      const geo = scaleUV(new THREE.BoxGeometry(tw, h, td).translate(0, h / 2, 0), tw, h, td, 3 * s, h);
      const m = new THREE.Mesh(geo, S.stucco); m.position.y = y; t.add(m);
      t.add(box(tw + 0.5 * s, 0.16 * s, td + 0.4 * s, S.cornice, 0, y + h, 0));
      y += h + 0.16 * s;
      if (i === tiers - 1) {
        const vault = new THREE.Mesh(new THREE.CylinderGeometry(td * 0.55, td * 0.55, tw * 1.1, 16), S.gold);
        vault.rotation.z = Math.PI / 2; vault.position.y = y + td * 0.12; t.add(vault);
        [-0.4, 0, 0.4].forEach((f) => { const fin = new THREE.Mesh(new THREE.ConeGeometry(0.28 * s, 1.1 * s, 8), S.gold); fin.position.set(f * tw, y + td * 0.65 + 0.4 * s, 0); t.add(fin); });
      }
    }
    t.position.set(x, 0.6, z); t.rotation.y = rot; parent.add(t);
  }
  vimana(parent, x, y, z, s) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(2.9 * s, 3 * s, 4), this.S.gold); c.position.set(x, y + 1.5 * s, z); c.rotation.y = Math.PI / 4; parent.add(c);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.35 * s, 10, 8), this.S.gold); f.position.set(x, y + 3.3 * s, z); parent.add(f);
  }

  buildTemple(g) {
    const S = this.S, P = 0.6;
    g.add(box(30, P, 28, this.mat(0xe6d7b4), 0, 0, 0));
    const wall = (ww, dd, x, z, hh = 2.4) => { g.add(box(ww, hh, dd, S.stone, x, P, z)); g.add(box(ww + 0.3, 0.3, dd + 0.3, S.band, x, P + hh, z)); };
    wall(28, 0.9, 0, 13); wall(28, 0.9, 0, -13); wall(0.9, 26, 14, 0); wall(0.9, 26, -14, 0);
    wall(18, 0.6, 0, 8, 1.6); wall(18, 0.6, 0, -8, 1.6); wall(0.6, 16, 9, 0, 1.6); wall(0.6, 16, -9, 0, 1.6);
    this.gopuram(g, 0, 13, 0, 1.25, 9); this.gopuram(g, 0, -13, 0, 1.05, 8); this.gopuram(g, 14, 0, Math.PI / 2, 1.05, 8); this.gopuram(g, -14, 0, Math.PI / 2, 1.05, 8);
    this.gopuram(g, 0, 8, 0, 0.55, 6); this.gopuram(g, 0, -8, 0, 0.55, 6); this.gopuram(g, 9, 0, Math.PI / 2, 0.55, 6); this.gopuram(g, -9, 0, Math.PI / 2, 0.55, 6);
    g.add(box(5, 2.6, 4, S.stone, 3.5, P, -3)); this.vimana(g, 3.5, P + 2.6, -3, 1);
    g.add(box(3, 2.2, 3, S.stone, -4.5, P, -4.5)); this.vimana(g, -4.5, P + 2.2, -4.5, 0.66);
    g.add(box(8.6, 0.3, 6.6, this.mat(0xb8a98a), -4, P, 2.5));
    g.add(box(7, 0.12, 5, this.waterMat([2, 2]), -4, P + 0.2, 2.5));
    for (let i = 0; i < 9; i++) for (const zz of [-0.2, 5.2]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.3, 8), S.stone); p.position.set(-8 + i * 0.5, P + 0.95, zz); g.add(p); }
    const fountain = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.8, 10), S.gold); fountain.position.set(-4, P + 1, 2.5); g.add(fountain);
    g.add(box(6, 0.3, 4, S.stone, 5.5, P, 5.5));
    for (let i = 0; i < 6; i++) for (const zz of [4.2, 6.8]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 1.8, 8), S.stone); p.position.set(3 + i, P + 1.2, zz); g.add(p); }
    g.add(box(6.4, 0.35, 4.4, S.band, 5.5, P + 2.1, 5.5));
  }

  buildMahal(g) {
    const stone = this.mat(0xf0e6d0), shade = this.mat(0xd8c7a4), accent = this.mat(0xc9774e);
    g.add(box(15, 0.5, 18, shade, 0, 0, 0));
    for (const x of [-5.5, 5.5]) for (let i = 0; i < 5; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 5.5, 14), stone); c.position.set(x, 0.5 + 2.75, -4 + i * 3.2); g.add(c);
      if (i < 4) { const a = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.12, 6, 16, Math.PI), stone); a.rotation.y = Math.PI / 2; a.position.set(x, 4.6, -4 + i * 3.2 + 1.6); g.add(a); }
    }
    g.add(box(1, 0.7, 14.5, stone, -5.5, 6, 0)); g.add(box(1, 0.7, 14.5, stone, 5.5, 6, 0)); g.add(box(12, 0.7, 1, stone, 0, 6, 7));
    g.add(box(13, 5.5, 4, stone, 0, 0.5, -6.5)); g.add(box(13.4, 0.4, 4.4, accent, 0, 6, -6.5));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), this.mat(0xe0d2b4)); dome.position.set(0, 6.4, -6.5); g.add(dome);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.2, 8), this.glow()); fin.position.set(0, 9.9, -6.5); g.add(fin);
  }

  buildRiver(g) {
    const len = ISL.w - 1, lx = ISL.cx + 4; // local origin is (-4, 0, -30)
    g.add(box(len, 0.12, 16, this.mat(0xd5c49b), lx, 0, 0));
    g.add(box(len, 0.16, 8, this.waterMat([len / 8, 1]), lx, 0, 0));
    for (const zz of [-4.4, 4.4]) g.add(box(len, 0.5, 0.6, this.mat(0xcdb99a), lx, 0, zz));
    g.add(box(4.4, 0.6, 14, this.mat(0xcdbfa3), 10, 0.9, 0));
    for (const xx of [8, 12]) g.add(box(0.25, 0.6, 14, this.mat(0xb7a98a), xx, 1.5, 0));
    for (let i = 0; i < 4; i++) g.add(box(1.2, 1, 1.4, this.mat(0xb7a98a), 10, 0, -5 + i * 3.3));
  }

  buildTank(g) {
    const stone = this.mat(0xe4d6b6), stone2 = this.mat(0xd2c19d), gold = this.S.gold, red = this.mat(0xc9774e), lamp = this.glow(0xffd98a);
    g.add(box(22, 0.3, 22, stone, 0, 0, 0)); g.add(box(20, 0.25, 20, stone2, 0, 0.3, 0));
    g.add(box(17, 0.1, 17, this.waterMat([3, 3]), 0, 0.5, 0));
    g.add(box(6, 1, 6, stone, 0, 0.35, 0));
    for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) g.add(box(0.8, 3, 0.8, red, x, 1.35, z));
    g.add(box(5.4, 0.4, 5.4, stone, 0, 4.35, 0));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2, 4), gold); roof.position.set(0, 5.95, 0); roof.rotation.y = Math.PI / 4; g.add(roof);
    for (const [x, z] of [[-9.4, -9.4], [9.4, -9.4], [-9.4, 9.4], [9.4, 9.4]]) {
      g.add(box(2.2, 2, 2.2, stone, x, 0.3, z));
      const r = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.3, 4), red); r.position.set(x, 2.95, z); r.rotation.y = Math.PI / 4; g.add(r);
    }
    for (let i = -9; i <= 9; i += 2) for (const [x, z] of [[i, -10.2], [i, 10.2], [-10.2, i], [10.2, i]]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), lamp); l.position.set(x, 0.75, z); g.add(l); }
  }

  buildHillTemple(g, lm) {
    const S = this.S, r = lm.r, big = lm.id === 'alagar-kovil';
    const dome = (sx, sy, sz, x, z, m) => { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m); h.scale.set(sx, sy, sz); h.position.set(x, 0.05, z); g.add(h); };
    dome(r * 0.95, r * 0.95, r * 0.7, 0, -r * 0.35, S.rock);
    if (big) { dome(r * 0.97, r * 1.1, r * 0.72, 0, -r * 0.35, S.rock2); }
    g.add(box(r * 0.9, 1.4, 0.6, S.stone, 0, 0, r * 0.5)); g.add(box(0.6, 1.4, r * 0.5, S.stone, -r * 0.45, 0, r * 0.25)); g.add(box(0.6, 1.4, r * 0.5, S.stone, r * 0.45, 0, r * 0.25));
    this.gopuram(g, 0, r * 0.5, 0, big ? 0.75 : 0.6, big ? 6 : 5);
    g.add(box(5, 2.2, 4, S.stone, 0, 0.05, r * 0.2)); this.vimana(g, 0, 2.25, r * 0.2, 0.8);
    g.add(box(2.4, 1.6, 2.4, S.stone, 0, r * 0.93, -r * 0.35)); this.vimana(g, 0, r * 0.93 + 1.6, -r * 0.35, 0.45);
    if (big) { g.add(box(2, 1.4, 2, S.stone, r * 0.35, r * 0.5, -r * 0.2)); this.vimana(g, r * 0.35, r * 0.5 + 1.4, -r * 0.2, 0.38); }
  }

  buildShrine(g, lm) {
    const S = this.S, r = lm.r;
    g.add(box(r * 1.5, 0.4, r * 1.4, this.mat(0xe6d7b4), 0, 0, 0));
    g.add(box(r * 1.4, 1.6, 0.5, S.stone, 0, 0.4, -r * 0.65)); g.add(box(0.5, 1.6, r * 1.3, S.stone, -r * 0.7, 0.4, 0)); g.add(box(0.5, 1.6, r * 1.3, S.stone, r * 0.7, 0.4, 0));
    this.gopuram(g, 0, r * 0.65, 0, 0.7, 6);
    g.add(box(4, 2.2, 3.4, S.stone, 0, 0.4, -r * 0.2)); this.vimana(g, 0, 2.6, -r * 0.2, 0.7);
    const horse = this.mat(0xc9774e);
    for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) {
      const hx = sx * (r * 0.38), hz = -r * 0.45 + i * 1.5 + r * 0.3;
      const body = box(0.9, 0.9, 0.4, horse, hx, 0.4, hz); const neck = box(0.3, 0.9, 0.3, horse, hx + 0.4 * sx, 1.1, hz); const head = box(0.5, 0.3, 0.3, horse, hx + 0.6 * sx, 1.8, hz);
      g.add(body, neck, head);
    }
    for (const [x, z] of [[-r * 0.6, r * 0.5], [r * 0.6, r * 0.5]]) { const t = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), S.green); t.position.set(x, 2.2, z); g.add(t); }
  }

  buildLibrary(g, lm) {
    const S = this.S, r = lm.r;
    g.add(box(r * 1.7, 0.8, r * 1.7, S.white, 0, 0, 0));
    [[r * 1.0, 6, 0.8], [r * 0.8, 6, 6.8], [r * 0.6, 6, 12.8]].forEach(([s, hh, y]) => { g.add(box(s, hh, s, S.glass, 0, y, 0)); g.add(box(s + 0.8, 0.5, s + 0.8, S.white, 0, y + hh, 0)); });
    g.add(box(r * 0.45, 1.2, r * 0.45, S.red, 0, 19.3, 0));
  }

  buildHospital(g, lm) {
    const S = this.S, s = lm.r / 10;
    g.add(box(24 * s, 0.4, 22 * s, this.mat(0xe2dcc8), 0, 0, 0));
    g.add(box(8 * s, 9 * s, 6 * s, S.white, 0, 0.4, 0)); g.add(box(6 * s, 8 * s, 0.3, S.glass, 0, 0.8, 3.1 * s));
    for (const sx of [-1, 1]) { g.add(box(7 * s, 6 * s, 5 * s, S.white, sx * 8.5 * s, 0.4, 2 * s)); g.add(box(6 * s, 1 * s, 0.3, S.glass, sx * 8.5 * s, 2 * s, 4.6 * s)); g.add(box(6 * s, 1 * s, 0.3, S.glass, sx * 8.5 * s, 4 * s, 4.6 * s)); }
    g.add(box(1.8 * s, 0.5, 0.3, S.red, 0, 9.6 * s, 3.2 * s)); g.add(box(0.5, 1.8 * s, 0.3, S.red, 0, 8.9 * s, 3.2 * s));
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(2 * s, 2 * s, 0.2, 20), this.mat(0x6f7a84)); pad.position.set(0, 9.6 * s, 0); g.add(pad);
    for (const [x, z] of [[-9 * s, -8 * s], [9 * s, -8 * s]]) { const t = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), S.green); t.position.set(x, 1.6, z); g.add(t); }
  }

  buildMarket(g, lm) {
    const S = this.S, r = lm.r, cols = [0xe0524a, 0xf2c14e, 0x3f9a85, 0xf0f0f0, 0xe88ac0];
    g.add(box(r * 2, 0.15, r * 2, this.mat(0xd9cdb0), 0, 0, 0));
    const R = rng(5), flow = [0xfff8e6, 0xf6d24a, 0xf08a3c, 0xf4b6cf];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
      const x = -r * 0.6 + i * (r * 0.42), z = -r * 0.55 + row * (r * 0.55);
      g.add(box(2.4, 1, 1.6, S.wood, x, 0.15, z));
      g.add(box(2.9, 0.15, 2.2, this.mat(cols[(row + i) % 5]), x, 2.1, z));
      for (const [px, pz] of [[-1.3, -1], [1.3, -1], [-1.3, 1], [1.3, 1]]) g.add(box(0.1, 1.9, 0.1, S.wood, x + px, 0.15, z + pz));
      for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.45 + R() * 0.15, 8, 6), this.mat(flow[Math.floor(R() * 4)])); f.position.set(x - 0.8 + k * 0.8, 1.3, z); g.add(f); }
    }
  }

  buildMandapam(g, lm) {
    const S = this.S;
    g.add(box(11, 0.4, 7, S.stone, 0, 0, 0));
    for (let i = 0; i < 9; i++) for (const zz of [-2.4, 2.4]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 2.4, 8), S.stone); p.position.set(-4.6 + i * 1.15, 1.6, zz); g.add(p); }
    g.add(box(11.4, 0.4, 7.4, S.band, 0, 2.8, 0));
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 5, 10), S.stone); col.position.set(7, 2.5, 0); g.add(col);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), this.glow(0xffd98a)); lamp.position.set(7, 5.4, 0); g.add(lamp);
  }

  buildStation(g, lm) {
    const S = this.S, r = lm.r, rail = this.mat(0x2e343a), tie = this.mat(0x6b5a46);
    g.add(box(r * 2, 0.15, r * 1.6, this.mat(0xcfc7b0), 0, 0, 0));
    for (const z of [-3.2, -1.6, 4.2]) { g.add(box(r * 2, 0.08, 0.25, rail, 0, 0.15, z)); }
    for (let i = 0; i < 30; i++) for (const z of [-2.4, 3.4]) g.add(box(0.3, 0.06, 1.8, tie, -r + 0.8 + i * (r * 2 / 30), 0.15, z + 0.0));
    g.add(box(r * 1.7, 0.8, 4, S.stone, 0, 0.15, 0.9));
    for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.4, 8), S.dark); p.position.set(-r * 0.8 + i * (r * 1.6 / 7), 2.5, 0.9); g.add(p); }
    g.add(box(r * 1.8, 0.3, 4.4, S.band, 0, 4.2, 0.9));
    const car = [0x3f6f9b, 0xd9503f, 0x3f6f9b, 0xd9503f];
    car.forEach((c, i) => { g.add(box(5, 2, 1.8, this.mat(c, { roughness: 0.4 }), -r * 0.6 + i * 5.3, 0.3, -2.4)); g.add(box(4.6, 0.5, 1.82, S.glass, -r * 0.6 + i * 5.3, 1.3, -2.4)); });
    g.add(box(6, 4, 4, S.stone, r * 0.9, 0.15, 5)); g.add(box(2, 8, 2, S.stone, r * 0.9, 4, 5));
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.2, 16), this.glow(0xffe9b0)); face.rotation.x = Math.PI / 2; face.position.set(r * 0.9, 10.2, 6.1); g.add(face);
    g.add(box(2.6, 0.5, 2.6, S.band, r * 0.9, 12, 5));
  }

  buildBus(g, lm) {
    const S = this.S, r = lm.r, cols = [0xf2c14e, 0x3f9a85, 0xf4ead6, 0xd9503f];
    g.add(box(r * 2, 0.15, r * 1.8, this.mat(0xcfc7b0), 0, 0, 0));
    g.add(box(r * 1.9, 3, 3.6, S.stone, 0, 0.15, -r * 0.7));
    for (let i = 0; i < 6; i++) g.add(box(r * 0.28, 2.1, 1.6, this.mat(cols[i % 4], { roughness: 0.5 }), -r * 0.75 + i * (r * 0.3), 0.3, 0.5));
    for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.4, 8), S.dark); p.position.set(-r * 0.9 + i * (r * 0.3), 1.9, 0.5); g.add(p); }
    g.add(box(r * 1.9, 0.3, 4.2, S.band, 0, 3.6, 0.5));
  }

  buildAirport(g, lm) {
    const S = this.S, plane = this.mat(0xf8f8f8, { roughness: 0.35 });
    g.add(box(52, 0.08, 6, this.mat(0x3d454c), 0, 0.08, 6));
    for (let i = 0; i < 12; i++) g.add(box(2, 0.04, 0.25, S.white, -23 + i * 4.2, 0.18, 6));
    g.add(box(32, 0.08, 8, this.mat(0x59626a), 0, 0.08, -2));
    g.add(box(16, 3.6, 5, S.white, -4, 0.1, -9)); g.add(box(15, 2.2, 0.3, S.glass, -4, 0.6, -6.4)); g.add(box(16.6, 0.4, 5.6, S.band, -4, 3.7, -9));
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 9, 12), S.white); tw.position.set(8, 4.6, -9); g.add(tw);
    g.add(box(3, 1.6, 3, S.glass, 8, 9.1, -9));
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 9, 12), plane); body.rotation.z = Math.PI / 2; body.position.set(4, 1.4, -1.6); g.add(body);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), plane); nose.position.set(8.5, 1.4, -1.6); g.add(nose);
    g.add(box(1.8, 0.15, 9, plane, 4.5, 1.2, -1.6)); g.add(box(1.2, 1.8, 0.2, this.mat(0x3f6f9b), -0.2, 2.2, -1.6)); g.add(box(1.2, 0.12, 3.4, plane, -0.1, 1.9, -1.6));
  }

  buildHill(g, lm) {
    const S = this.S, r = lm.r, rockM = S.rock;
    const dome = (sx, sy, sz, x, z, m = rockM) => { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m); h.scale.set(sx, sy, sz); h.position.set(x, 0.05, z); g.add(h); return h; };
    if (lm.id === 'yanaimalai') {
      dome(r * 1.0, r * 0.62, r * 0.55, 2, 0); dome(r * 0.45, r * 0.5, r * 0.4, -r * 0.8, 1.5); dome(r * 0.6, r * 0.7, r * 0.5, 4, -1, S.rock2).scale.y *= 0.9;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, r * 0.5, 10), rockM); trunk.rotation.z = Math.PI / 2.4; trunk.position.set(-r * 1.0, 1.4, 2); g.add(trunk);
      g.add(box(3, 2.2, 2.4, S.stone, -r * 0.45, 0.05, r * 0.45)); this.vimana(g, -r * 0.45, 2.25, r * 0.45, 0.5);
    } else {
      dome(r * 0.8, r * 0.7, r * 0.7, 0, 0); dome(r * 0.5, r * 0.55, r * 0.5, -r * 0.65, r * 0.35, S.rock2); dome(r * 0.45, r * 0.45, r * 0.4, r * 0.6, r * 0.4);
      g.add(box(2.4, 2.6, 1, this.mat(0x2a2420), -r * 0.2, 0.1, r * 0.62));
      for (let i = 0; i < 3; i++) g.add(box(1.2, 0.9, 0.12, S.white, r * 0.2 + i * 1.6, 1.4, r * 0.68));
      for (const [x, z, s] of [[r * 0.2, r * 0.8, 1.2], [-r * 0.6, r * 0.8, 1.5], [r * 0.8, r * 0.1, 1]]) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockM); b.position.set(x, s * 0.5, z); g.add(b); }
    }
  }

  buildIT(g, lm) {
    const S = this.S, r = lm.r;
    g.add(box(r * 2, 0.8, r * 2, S.white, 0, 0, 0));
    [[-r * 0.45, -r * 0.4, 7, 14], [r * 0.4, -r * 0.35, 6, 10], [-r * 0.3, r * 0.4, 6, 18], [r * 0.45, r * 0.45, 5, 8]].forEach(([x, z, s, hh]) => {
      g.add(box(s, hh, s, S.glass, x, 0.8, z)); g.add(box(s + 0.5, 0.4, s + 0.5, S.white, x, hh + 0.8, z));
    });
    for (const [x, z] of [[0, 0], [-r * 0.85, r * 0.85], [r * 0.85, -r * 0.85]]) { const t = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), S.green); t.position.set(x, 1.9, z); g.add(t); }
  }

  buildDig(g, lm) {
    const S = this.S, r = lm.r, pit = this.mat(0x7b6244), R = rng(9);
    g.add(box(r * 2, 0.12, r * 2, S.sand, 0, 0, 0));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = -r * 0.75 + i * (r * 0.5), z = -r * 0.75 + j * (r * 0.5);
      if ((i + j) % 3 === 2) continue;
      g.add(box(r * 0.36, 0.06, r * 0.36, pit, x, 0.12, z));
      if (R() > 0.35) { g.add(box(r * 0.28, 0.5, 0.3, S.brick, x, 0.14, z - r * 0.08)); if (R() > 0.5) g.add(box(0.3, 0.5, r * 0.22, S.brick, x + r * 0.1, 0.14, z)); }
    }
    g.add(box(8, 3, 6, this.mat(0xe8dcc0), r * 0.55, 0.12, -r * 0.55)); const roof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 1.8, 4), S.band); roof.position.set(r * 0.55, 3.9, -r * 0.55); roof.rotation.y = Math.PI / 4; g.add(roof);
    for (const [x, z] of [[-r * 0.2, r * 0.9], [r * 0.2, r * 0.9]]) g.add(box(0.2, 2.2, 0.2, S.wood, x, 0.1, z));
    g.add(box(r * 0.5, 0.15, 2.4, this.mat(0xe0524a), 0, 2.3, r * 0.9));
  }

  // ---------- Events ----------
  bind() {
    this.onDown = (e) => { this.pointerDown = { x: e.clientX, y: e.clientY }; };
    this.onUp = (e) => {
      if (!this.pointerDown) return;
      const moved = Math.hypot(e.clientX - this.pointerDown.x, e.clientY - this.pointerDown.y);
      this.pointerDown = null;
      if (moved > 6 || this.detailId) return;
      const id = this.pick(e);
      if (id) this.h.onSelectLandmark?.(id);
    };
    this.onMove = (e) => {
      if (e.pointerType === 'touch' || this.detailId) return;
      const id = this.pick(e);
      if (id !== this.hoverId) { this.hoverId = id; this.canvas.style.cursor = id ? 'pointer' : 'grab'; }
    };
    this.onCtrlStart = () => this.motion.cancel();
    this.onLost = (e) => { e.preventDefault(); this.h.onContextLost?.(); };
    this.canvas.addEventListener('pointerdown', this.onDown);
    this.canvas.addEventListener('pointerup', this.onUp);
    this.canvas.addEventListener('pointermove', this.onMove);
    this.canvas.addEventListener('webglcontextlost', this.onLost);
    this.controls.addEventListener('start', this.onCtrlStart);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.container);
  }

  pick(e) {
    const r = this.canvas.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hit = this.raycaster.intersectObjects(Object.values(this.groups), true)[0];
    return hit ? hit.object.userData.landmarkId : null;
  }

  resize() {
    const W = this.container.clientWidth || window.innerWidth, H = this.container.clientHeight || window.innerHeight;
    this.W = W; this.H = H;
    this.renderer.setSize(W, H, false);
    this.camera.aspect = W / H;
    this.camera.fov = W / H < 1 ? 64 : 38;
    this.camera.updateProjectionMatrix();
    this.applyViewOffset();
  }
  applyViewOffset() {
    if (Math.abs(this.vo.k) < 1e-3) this.camera.clearViewOffset();
    else this.camera.setViewOffset(this.W, this.H, this.vo.k * this.W, 0, this.W, this.H);
  }

  // ---------- Public API (driven by app state) ----------
  setDetail(id) {
    this.detailId = id;
    this.markerLayer.hidden = !!id;
    this.controls.enabled = !id;
    this.hoverId = null;
    this.showHotspots(id);
    this.refreshAuto();
    this.clouds.forEach((c) => { c.visible = !id; });
    const to = id && window.innerWidth >= 900 ? -0.2 : 0;
    this.voTween?.kill();
    if (reducedMotion()) { this.vo.k = to; this.applyViewOffset(); }
    else this.voTween = gsap.to(this.vo, { k: to, duration: 1, ease: 'power2.inOut', onUpdate: () => this.applyViewOffset() });
  }
  refreshAuto() { this.controls.autoRotate = !!this.detailId && this.autoWanted && !this.activeHotspot && !reducedMotion(); }
  setAutoRotate(on) { this.autoWanted = on; this.refreshAuto(); }
  showHotspots(id) { this.hsId = id; this.setHotspotsVisible(this.hsOn !== false); }
  setHotspotsVisible(v) { this.hsOn = v; Object.entries(this.hotspotGroups).forEach(([k, g]) => { g.visible = v && k === this.hsId; }); }
  setActiveHotspot(id) { this.activeHotspot = id; this.refreshAuto(); }

  focusLandmark(id, { hero = false } = {}) {
    const lm = getLandmark(id); if (!lm) return;
    let { position: p, target: t } = lm.cameraFocus;
    if (hero) p = { x: t.x + (p.x - t.x) * 0.9, y: t.y + (p.y - t.y) * 0.55, z: t.z + (p.z - t.z) * 0.9 };
    this.motion.flyTo({ position: p, target: t });
  }
  focusHotspot(landmarkId, hotspotId) {
    const lm = getLandmark(landmarkId), hs = getHotspot(lm, hotspotId); if (!hs) return;
    const t = { x: lm.position.x + hs.offset.x, y: lm.position.y + hs.offset.y, z: lm.position.z + hs.offset.z };
    this.motion.flyTo({ position: { x: t.x + hs.cameraOffset.x, y: t.y + hs.cameraOffset.y, z: t.z + hs.cameraOffset.z }, target: t }, { duration: 0.9 });
  }
  resetCamera() { this.motion.flyTo(DEFAULT_VIEW, { duration: 1.2 }); }

  setDayNight(mode, immediate = false) {
    const to = mode === 'night' ? 1 : 0;
    this.todTween?.kill();
    if (immediate || reducedMotion()) { this.tod.t = to; this.applyTod(); return; }
    this.todTween = gsap.to(this.tod, { t: to, duration: 1.2, ease: 'power2.inOut', onUpdate: () => this.applyTod() });
  }
  applyTod() {
    const t = this.tod.t;
    this.sun.color.setHex(0xffe2b8).lerp(new THREE.Color(0x8fb0ff), t);
    this.sun.intensity = 2.6 - 2.0 * t;
    this.hemi.intensity = 1.1 - 0.5 * t;
    this.hemi.color.setHex(0xcfe4ff).lerp(new THREE.Color(0x3a5a8a), t);
    this.glowMats.forEach((m) => { m.emissiveIntensity = 0.1 + 1.1 * t; });
    this.bldMats.forEach((m) => { m.emissiveIntensity = 1.3 * t; });
    this.glassMats.forEach((m) => { m.emissiveIntensity = 0.8 * t; });
  }

  // ---------- Loop ----------
  loop() {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.05), still = reducedMotion();
    if (!still) {
      this.traffic.forEach((c) => {
        c.p += c.v * dt; if (c.p > c.max) c.p = c.min; if (c.p < c.min) c.p = c.max;
        if (c.axis === 'x') { c.car.position.set(c.p, c.base, c.fixed); c.car.rotation.y = c.v < 0 ? Math.PI : 0; }
        else { c.car.position.set(c.fixed, c.base, c.p); c.car.rotation.y = c.v < 0 ? Math.PI / 2 : -Math.PI / 2; }
      });
      this.waters.forEach((tx) => { tx.offset.x -= dt * 0.03; });
      this.clouds.forEach((c) => { c.position.x += dt * c.userData.speed; if (c.position.x > 130) c.position.x = -130; });
    }
    const hovLm = !this.detailId && this.hoverId ? getLandmark(this.hoverId) : null;
    this.hoverK += ((hovLm ? 1 : 0) - this.hoverK) * 0.18;
    if (hovLm) {
      const col = GROUPS[hovLm.group].hex, rr = hovLm.r * 0.85;
      this.hoverLight.color.setHex(col); this.hoverLight.position.set(hovLm.position.x, 16, hovLm.position.z);
      [this.hoverDisc, this.hoverRing].forEach((m) => { m.material.color.setHex(col); m.scale.set(rr, rr, 1); m.position.x = hovLm.position.x; m.position.z = hovLm.position.z; });
    }
    this.hoverLight.intensity = 1600 * this.hoverK;
    this.hoverDisc.material.opacity = 0.38 * this.hoverK; this.hoverRing.material.opacity = 0.9 * this.hoverK;
    LANDMARKS.forEach((lm) => {
      const hov = lm.id === this.hoverId && !this.detailId, tgt = hov ? 1.015 : 1;
      this.groups[lm.id].scale.lerp(this.v3.set(tgt, tgt, tgt), 0.15);
      const el = this.markerEls[lm.id];
      el.classList.toggle('is-hover', hov);
      if (!this.detailId) {
        this.v3.set(lm.position.x, lm.pinH, lm.position.z).project(this.camera);
        const hide = this.v3.z > 1 || (this.groupFilter && this.groupFilter !== lm.group);
        el.style.visibility = hide ? 'hidden' : 'visible';
        el.style.transform = `translate(${(this.v3.x * 0.5 + 0.5) * this.W}px, ${(-this.v3.y * 0.5 + 0.5) * this.H}px) translate(-50%, calc(-100% - 22px))`;
      }
    });
    const time = this.clock.elapsedTime;
    Object.values(this.hotspotGroups).forEach((hg) => hg.visible && hg.children.forEach((m) => {
      const active = m.userData.hotspotId === this.activeHotspot, s = active ? 1.7 + (still ? 0 : Math.sin(time * 4) * 0.12) : 1;
      m.scale.set(s, s, s); m.material.color.set(active ? 0xe5b45b : 0x19a7b8); m.children[0].visible = active;
    }));
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.todTween?.kill(); this.voTween?.kill();
    this.motion.dispose(); this.ro.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onDown);
    this.canvas.removeEventListener('pointerup', this.onUp);
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.controls.removeEventListener('start', this.onCtrlStart);
    this.controls.dispose();
    this.scene.traverse((o) => {
      o.geometry?.dispose(); o.dispose?.();
      (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []).forEach((m) => { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); });
    });
    this.renderer.dispose(); this.renderer.forceContextLoss?.();
    this.markerLayer.remove(); this.canvas.remove();
  }
}
