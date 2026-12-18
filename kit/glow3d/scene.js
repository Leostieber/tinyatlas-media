// glow3d – a glowing 3D figure on a bendable grid ("gravity well"), driven by a narration timeline.
// The page exposes init(cfg) and renderFrame(i) -> JPEG data URL. Driven by glow3d/render3d.py.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const W = 1080, H = 1920, FPS = 30;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const easeOut = k => 1 - Math.pow(1 - clamp(k), 3);
const easeIn = k => Math.pow(clamp(k), 2.2);
const easeOutBack = k => { k = clamp(k); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

let R, comp, scene, cam, out2d, o2, TL, SC, B = {}, beats = [], words = [];
let grid, surf, stars, fig, phone, phoneLight, phoneMini, cube, cubeLight, years = [], ring, brandText, sparks;

// ---------------------------------------------------------------- world layout
const PHONE = { x: 0, z: 0 };
const CUBE = { x: 5.4, z: 1.6 };
const A0 = 2.55;                                   // the figure's side of the phone well (angle around it)

// ---------------------------------------------------------------- materials
const glowMat = () => new THREE.MeshStandardMaterial({ color: 0xffb36b, emissive: 0xff6a18, emissiveIntensity: 0.55, roughness: 0.38, metalness: 0.05 });

// ---------------------------------------------------------------- timing helpers (filled in init)
const at = (id, k = 0) => B[id].start + k;          // seconds after the beat starts
let impacts = [];
let tLandPhone = 0.5, tCubeDrop = 0, tCubeLand = 0, growTicks = [];

function phoneDepth(t) {
  if (t < tLandPhone) return 0;
  const k = t - tLandPhone;
  let d = 1.45 * (1 - Math.exp(-k * 7)) + 0.35 * Math.exp(-k * 3.2) * Math.sin(k * 11);   // thump and settle
  d += 0.45 * smooth((t - at('pull')) / 2.2) + 0.45 * smooth((t - at('wins')) / 2.5);
  d -= 0.35 * smooth((t - at('grow')) / 4.0);
  d -= 1.55 * smooth((t - at('roll', -0.3)) / 2.6);
  return Math.max(0.25, d);
}
function cubeSize(t) {
  if (t < tCubeDrop) return 0;
  let s = 0.5;
  growTicks.forEach((tk, i) => { s += (0.95 / growTicks.length) * easeOutBack((t - tk) / 0.28); });
  return s;
}
function cubeDepth(t) {
  if (t < tCubeLand) return 0;
  const k = t - tCubeLand, s = cubeSize(t);
  return 0.3 * (1 - Math.exp(-k * 8)) + 0.15 * Math.exp(-k * 3) * Math.sin(k * 12) + 1.25 * (s - 0.5) / 0.95 + 0.25 * smooth((t - at('roll')) / 2);
}
function wells(t) {
  return [
    { x: PHONE.x, z: PHONE.z, d: phoneDepth(t), s: 1.75 },
    { x: CUBE.x, z: CUBE.z, d: cubeDepth(t), s: 0.9 + 0.55 * clamp((cubeSize(t) - 0.5) / 0.95) },
  ];
}
function height(x, z, t, W_ = wells(t)) {
  let y = 0;
  for (const w of W_) { const dx = x - w.x, dz = z - w.z; y -= w.d * Math.exp(-(dx * dx + dz * dz) / (2 * w.s * w.s)); }
  for (const im of impacts) {
    const k = t - im.t; if (k <= 0 || k > 3) continue;
    const dx = x - im.x, dz = z - im.z, r = Math.sqrt(dx * dx + dz * dz), front = k * 5.5;
    if (r > front) continue;
    y += im.a * Math.exp(-k * 1.8) * Math.sin(r * 3.2 - k * 14) * Math.exp(-r * 0.22) * smooth((front - r) / 1.2);
  }
  return y;
}

// ---------------------------------------------------------------- grid + floor
function makeGrid() {
  const half = 15, step = 0.5, seg = 150, n = Math.round(2 * half / step) + 1;
  const pos = [], base = [];
  for (const dir of [0, 1]) for (let j = 0; j < n; j++) {
    const c = -half + j * step;
    for (let i = 0; i < seg; i++) {
      const a = -half + (2 * half) * i / seg, b = -half + (2 * half) * (i + 1) / seg;
      if (dir === 0) base.push(a, c, b, c); else base.push(c, a, c, b);
    }
  }
  const N = base.length / 2;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const m = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
  const L = new THREE.LineSegments(g, m); L.userData.base = new Float32Array(base); L.frustumCulled = false;
  scene.add(L); return L;
}
function updateGrid(t) {
  const W_ = wells(t), b = grid.userData.base, P = grid.geometry.attributes.position.array, C = grid.geometry.attributes.color.array;
  const pc = phoneGlow(t), hc = clamp(cubeSize(t) / 1.4);
  for (let i = 0, n = b.length / 2; i < n; i++) {
    const x = b[2 * i], z = b[2 * i + 1], y = height(x, z, t, W_);
    P[3 * i] = x; P[3 * i + 1] = y + 0.006; P[3 * i + 2] = z;
    const r2p = (x - PHONE.x) ** 2 + (z - PHONE.z) ** 2, r2c = (x - CUBE.x) ** 2 + (z - CUBE.z) ** 2;
    const wp = Math.exp(-r2p / 9) * pc, wc = Math.exp(-r2c / 6) * hc, fall = Math.exp(-(x * x + z * z) / 260);
    let r = 0.36, g = 0.2, bl = 0.78;                              // violet grid
    r = lerp(r, 0.45, wp); g = lerp(g, 0.62, wp); bl = lerp(bl, 1.0, wp);        // cold phone light
    r = lerp(r, 0.2, wc); g = lerp(g, 0.95, wc); bl = lerp(bl, 0.8, wc);          // teal habit light
    const ant = t > at('reveal', -0.1) && t < tCubeLand ? Math.exp(-r2c / 1.2) * smooth((t - at('reveal', -0.1)) / 0.4) : 0;
    r = lerp(r, 0.3, ant); g = lerp(g, 1.0, ant); bl = lerp(bl, 0.85, ant);
    const k = (0.45 + 0.9 * Math.max(wp, wc, ant)) * (0.35 + 0.65 * fall);
    C[3 * i] = r * k; C[3 * i + 1] = g * k; C[3 * i + 2] = bl * k;
  }
  grid.geometry.attributes.position.needsUpdate = true; grid.geometry.attributes.color.needsUpdate = true;
  const sp = surf.geometry.attributes.position.array;
  for (let i = 0; i < sp.length; i += 3) sp[i + 1] = height(sp[i], sp[i + 2], t, W_);
  surf.geometry.attributes.position.needsUpdate = true; surf.geometry.computeVertexNormals();
}
function makeSurface() {
  const g = new THREE.PlaneGeometry(30, 30, 110, 110); g.rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({ color: 0x1a0d33, roughness: 0.75, metalness: 0.1, emissive: 0x0b0418 });
  const s = new THREE.Mesh(g, m); s.frustumCulled = false; scene.add(s); return s;
}

// ---------------------------------------------------------------- figure
function makeFigure() {
  const mat = glowMat(), M = (g, p = [0, 0, 0], s = [1, 1, 1], parent) => { const m = new THREE.Mesh(g, mat); m.position.set(...p); m.scale.set(...s); parent.add(m); return m; };
  const S = r => new THREE.SphereGeometry(r, 24, 16), C = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 16);
  const root = new THREE.Group(), pelvis = new THREE.Group(); root.add(pelvis);
  M(S(0.16), [0, 0, 0], [1.12, 0.72, 0.78], pelvis);
  const spine = new THREE.Group(); spine.position.set(0, 0.05, 0); pelvis.add(spine);
  const prof = [[0.001, 0], [0.15, 0.02], [0.155, 0.12], [0.148, 0.24], [0.18, 0.38], [0.19, 0.46], [0.15, 0.53], [0.06, 0.575], [0.001, 0.58]].map(p => new THREE.Vector2(p[0], p[1]));
  const torso = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), mat); torso.scale.set(1, 1, 0.62); spine.add(torso);
  const neck = new THREE.Group(); neck.position.set(0, 0.56, 0); spine.add(neck);
  M(new THREE.CylinderGeometry(0.048, 0.062, 0.12, 16), [0, 0.05, 0], [1, 1, 1], neck);
  M(S(0.112), [0, 0.2, 0.012], [0.93, 1.16, 1.05], neck);
  const sh = {}, el = {}, hip = {}, kn = {}, hand = {};
  for (const [k, sd] of [['L', 1], ['R', -1]]) {
    const s = new THREE.Group(); s.position.set(0.205 * sd, 0.49, 0); spine.add(s); sh[k] = s;
    M(S(0.068), [0, 0, 0], [1, 1, 1], s); M(C(0.056, 0.2), [0, -0.15, 0], [1, 1, 1], s);
    const e = new THREE.Group(); e.position.set(0, -0.3, 0); s.add(e); el[k] = e;
    M(S(0.05), [0, 0, 0], [1, 1, 1], e); M(C(0.046, 0.19), [0, -0.14, 0], [1, 1, 1], e);
    const h = new THREE.Group(); h.position.set(0, -0.29, 0); e.add(h); hand[k] = h;
    M(S(0.056), [0, -0.02, 0], [0.75, 1.15, 0.55], h);
    const hp = new THREE.Group(); hp.position.set(0.095 * sd, -0.04, 0); pelvis.add(hp); hip[k] = hp;
    M(S(0.08), [0, 0, 0], [1, 1, 1], hp); M(C(0.076, 0.3), [0, -0.22, 0], [1, 1, 1], hp);
    const kk = new THREE.Group(); kk.position.set(0, -0.44, 0); hp.add(kk); kn[k] = kk;
    M(S(0.063), [0, 0, 0], [1, 1, 1], kk); M(C(0.06, 0.3), [0, -0.21, 0], [1, 1, 1], kk);
    const f = M(C(0.048, 0.13), [0, -0.445, 0.065], [1, 1, 1], kk); f.rotation.x = Math.PI / 2;
  }
  scene.add(root);
  return { root, pelvis, spine, neck, sh, el, hip, kn, hand, mat };
}
const POSES = {
  stand: { ph: 0.98, spine: [0.04, 0, 0], neck: [0, 0, 0], shL: [0.05, 0, 0.13], shR: [0.05, 0, -0.13], elL: [-0.18, 0, 0], elR: [-0.18, 0, 0], hipL: [0, 0, 0.04], hipR: [0, 0, -0.04], knL: [0.04, 0, 0], knR: [0.04, 0, 0] },
  reach: { ph: 0.98, spine: [-0.1, 0, 0], neck: [-0.45, 0, 0], shL: [0.15, 0, 0.18], shR: [-2.95, 0, -0.12], elL: [-0.25, 0, 0], elR: [-0.12, 0, 0], hipL: [0.05, 0, 0.06], hipR: [-0.08, 0, -0.06], knL: [0.1, 0, 0], knR: [0.05, 0, 0] },
  sit: { ph: 0.17, spine: [0.62, 0, 0], neck: [0.55, 0, 0], shL: [-0.85, 0, 0.12], shR: [-0.85, 0, -0.12], elL: [-1.45, 0, 0], elR: [-1.45, 0, 0], hipL: [-1.7, 0, 0.18], hipR: [-1.7, 0, -0.18], knL: [2.05, 0, 0], knR: [2.05, 0, 0] },
  sitUp: { ph: 0.17, spine: [0.3, 0, 0], neck: [-0.25, 0, 0], shL: [-0.7, 0, 0.12], shR: [-0.7, 0, -0.12], elL: [-1.4, 0, 0], elR: [-1.4, 0, 0], hipL: [-1.7, 0, 0.18], hipR: [-1.7, 0, -0.18], knL: [2.05, 0, 0], knR: [2.05, 0, 0] },
  cheer: { ph: 0.98, spine: [-0.12, 0, 0], neck: [-0.35, 0, 0], shL: [-2.7, 0, 0.42], shR: [-2.7, 0, -0.42], elL: [-0.35, 0, 0], elR: [-0.35, 0, 0], hipL: [0, 0, 0.1], hipR: [0, 0, -0.1], knL: [0.05, 0, 0], knR: [0.05, 0, 0] },
};
function blendPose(a, b, k) {
  const o = {};
  for (const key in a) o[key] = Array.isArray(a[key]) ? a[key].map((v, i) => lerp(v, b[key][i], k)) : lerp(a[key], b[key], k);
  return o;
}
function walkPose(phase, lean = 0.08, amp = 1) {
  const s = Math.sin(phase), c = Math.cos(phase), p = JSON.parse(JSON.stringify(POSES.stand));
  p.hipL = [-0.5 * s * amp, 0, 0.04]; p.hipR = [0.5 * s * amp, 0, -0.04];
  p.knL = [0.15 + 0.75 * Math.max(0, -c) * amp, 0, 0]; p.knR = [0.15 + 0.75 * Math.max(0, c) * amp, 0, 0];
  p.shL = [0.45 * s * amp, 0, 0.12]; p.shR = [-0.45 * s * amp, 0, -0.12];
  p.elL = [-0.35 - 0.2 * Math.max(0, s), 0, 0]; p.elR = [-0.35 - 0.2 * Math.max(0, -s), 0, 0];
  p.spine = [lean, 0, 0]; p.ph = 0.98 - 0.03 * Math.abs(c);
  return p;
}
function applyPose(F, p, x, z, heading, t) {
  const set = (o, r) => o.rotation.set(r[0], r[1], r[2]);
  set(F.spine, p.spine); set(F.neck, p.neck); set(F.sh.L, p.shL); set(F.sh.R, p.shR); set(F.el.L, p.elL); set(F.el.R, p.elR);
  set(F.hip.L, p.hipL); set(F.hip.R, p.hipR); set(F.kn.L, p.knL); set(F.kn.R, p.knR);
  F.root.position.set(x, height(x, z, t) + p.ph, z); F.root.rotation.set(0, heading, 0);
}

// ---------------------------------------------------------------- props
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function makePhone() {
  const grp = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.12, 2.65, 4, 0.1), new THREE.MeshStandardMaterial({ color: 0x15151c, roughness: 0.3, metalness: 0.6 }));
  grp.add(body);
  const tex = canvasTex(512, 1040, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#16233f'); gr.addColorStop(1, '#0b1020'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0a0a0f'; rr(g, 196, 22, 120, 34, 17); g.fill();
    const cols = ['#ff5f8f', '#7a8cff', '#ffb547', '#38d1ff', '#c06bff'];
    for (let i = 0; i < 5; i++) {
      const y = 90 + i * 190; const gg = g.createLinearGradient(40, y, 470, y + 160); gg.addColorStop(0, cols[i]); gg.addColorStop(1, cols[(i + 2) % 5]);
      g.fillStyle = gg; rr(g, 36, y, 440, 150, 22); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(70, y + 118, 13, 0, 7); g.fill(); rr(g, 96, y + 108, 160, 18, 9); g.fill();
    }
    g.fillStyle = '#ff2d55'; g.beginPath(); g.arc(440, 120, 44, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('99+', 440, 122);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 2.5), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.rotation.x = -Math.PI / 2; screen.position.y = 0.062; grp.add(screen);
  grp.userData.screen = screen;
  scene.add(grp); return grp;
}
function makeMiniPhone() {
  const g = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.16, 0.012), new THREE.MeshBasicMaterial({ color: 0xbfd6ff, toneMapped: false }));
  return g;
}
function makeCube() {
  const tex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#14b8a6'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffffff'; g.lineWidth = 30; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(70, 132); g.lineTo(112, 176); g.lineTo(188, 86); g.stroke();
  });
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.4, roughness: 0.3 });
  const c = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 5, 0.14), m);
  scene.add(c); return c;
}
let font;
function makeText(str, size, depth, color = 0xffe2b5, emissive = 0xff9a3c, ei = 0.42) {
  const g = new TextGeometry(str, { font, size, depth, curveSegments: 8, bevelEnabled: true, bevelThickness: depth * 0.25, bevelSize: size * 0.035, bevelSegments: 4 });
  g.center();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: ei, roughness: 0.28, metalness: 0.1 }));
  scene.add(m); return m;
}
function makeRing() {
  const grp = new THREE.Group(), cols = [0xff6a3d, 0x8b5cf6, 0x14b8a6, 0x6366f1];
  cols.forEach((c, i) => {
    const g = new THREE.TorusGeometry(1.0, 0.045, 10, 80, Math.PI / 2 - 0.16);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
    m.rotation.z = i * Math.PI / 2 + 0.08; grp.add(m);
  });
  grp.rotation.x = -Math.PI / 2; scene.add(grp); return grp;
}
function makeSparks(n = 420) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 3);
  const seeds = []; const pal = [[1, 0.8, 0.45], [1, 0.62, 0.3], [1, 0.92, 0.7], [0.4, 1, 0.9]];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, sp = 2 + Math.random() * 4.5;
    seeds.push({ vx: Math.cos(a) * Math.sqrt(1 - u * u) * sp, vy: 3 + Math.random() * 5, vz: Math.sin(a) * Math.sqrt(1 - u * u) * sp, d: Math.random() * 0.35 });
    const c = pal[i % 4]; C.set(c, i * 3);
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.07, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  pts.userData.seeds = seeds; pts.frustumCulled = false; scene.add(pts); return pts;
}
function makeStars() {
  const n = 2200, P = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2 - 0.1, r = 30 + Math.random() * 25;
    P.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const s = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff1dc, size: 0.16, sizeAttenuation: true, transparent: true, opacity: 0.85, fog: false, depthWrite: false }));
  scene.add(s); return s;
}

// ---------------------------------------------------------------- state over time
function phoneGlow(t) { return 1 - 0.78 * smooth((t - at('roll', -0.2)) / 2.2); }
function figureState(t) {
  const out = { vis: t >= at('pull', -0.1) };
  const pa = (r, a) => [PHONE.x + Math.cos(a) * r, PHONE.z + Math.sin(a) * r];
  const outward = a => Math.atan2(Math.cos(a), Math.sin(a));
  const toward = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const sitR = 1.2, sitA = A0 + 0.32, [sx, sz] = pa(sitR, sitA);
  const tx = CUBE.x - 1.55, tz = CUBE.z + 0.95;                  // where he ends up, beside the habit
  if (t < at('years')) {                                           // walks away but slides back in
    const k = clamp((t - at('pull')) / (at('years') - at('pull'))), r = lerp(3.7, 1.75, easeIn(k));
    const [x, z] = pa(r, A0); out.pose = walkPose(t * 7.5, 0.42, 0.9); out.x = x; out.z = z; out.h = outward(A0);
  } else if (t < at('wins')) {                                     // "this year": one arm up
    const k = clamp((t - at('years')) / 0.5), [x, z] = pa(1.6, A0);
    out.pose = blendPose(walkPose(t * 7.5, 0.3, 0.6), POSES.reach, smooth(k)); out.x = x; out.z = z; out.h = outward(A0) + 0.5;
  } else if (t < at('grow', 0.4)) {                                // sitting in the hole, phone in hand
    const k = clamp((t - at('wins')) / 0.6), [x, z] = pa(lerp(1.6, sitR, smooth(k)), lerp(A0, sitA, smooth(k)));
    let p = blendPose(POSES.reach, POSES.sit, smooth(k));
    const look = smooth((t - at('reveal', 0.7)) / 0.5);              // looks up when the cube lands
    p = blendPose(p, POSES.sitUp, look);
    out.pose = p; out.x = x; out.z = z;
    out.h = lerp(toward(x, z, PHONE.x, PHONE.z), toward(x, z, CUBE.x, CUBE.z), look); out.mini = 1 - look;
  } else {
    const tUp = at('grow', 0.4), tGo = at('grow', 2.4), tArrive = at('roll') + (at('cta') - at('roll')) * 0.95;
    if (t < tGo) {
      const k = smooth((t - tUp) / 0.9);
      out.pose = blendPose(POSES.sitUp, POSES.stand, k); out.x = sx; out.z = sz; out.h = toward(sx, sz, CUBE.x, CUBE.z);
    } else if (t < tArrive) {
      const k = clamp((t - tGo) / (tArrive - tGo)), e = k < 0.15 ? k * k / 0.3 : k - 0.075, kk = clamp(e / 0.925);
      out.x = lerp(sx, tx, kk); out.z = lerp(sz, tz, kk); out.h = toward(sx, sz, tx, tz);
      const run = 0.6 + 0.5 * smooth(k * 3);
      out.pose = walkPose(t * (8 + 4 * run), 0.12 + 0.18 * run, run);
    } else {
      const k = smooth((t - tArrive) / 0.45), k2 = smooth((t - at('cta', 0.2)) / 0.5);
      out.x = tx; out.z = tz; out.h = lerp(toward(sx, sz, tx, tz), 0.35, k);
      let p = blendPose(walkPose(t * 12, 0.25, 1 - k), POSES.stand, k); p = blendPose(p, POSES.cheer, k2);
      if (k2 > 0.99) { const b = Math.sin((t - at('cta')) * 6) * 0.08; p.shL[2] += b; p.shR[2] -= b; }
      out.pose = p;
    }
  }
  return out;
}

// ---------------------------------------------------------------- cameras (one per beat, hard cuts like the reference)
function shotOf(t) { let s = beats[0]; for (const b of beats) if (t >= b.cut) s = b; return s; }
function camera(t) {
  const s = shotOf(t), u = clamp((t - s.cut) / (s.cutEnd - s.cut)), F = figureState(t);
  const fy = F.vis ? height(F.x, F.z, t) : 0;
  let pos, tgt, fov = 42, roll = 0;
  switch (s.shot) {
    case 'hook': { const k = easeOut(u); pos = v3(0.6 - 0.8 * k, 1.05 - 0.15 * k, 5.6 - 1.6 * k); tgt = v3(0, 0.75 - 0.6 * smooth(t / tLandPhone) - 0.5 * smooth((t - tLandPhone) / 1.2), 0); fov = 46; roll = 0.06 - 0.06 * k; break; }
    case 'pull': { const a = A0 - 0.32 + 0.12 * u, r = 7.4 - 0.6 * u; pos = v3(Math.cos(a) * r, 3.3 - 0.3 * u, Math.sin(a) * r); tgt = v3(Math.cos(A0) * 1.4, -1.0, Math.sin(A0) * 1.4); fov = 44; break; }
    case 'years': { const [x, z] = [F.x, F.z], a = A0 + 0.55 + 0.25 * u; pos = v3(x + Math.cos(a) * (4.6 - 0.7 * u), fy + 0.45, z + Math.sin(a) * (4.6 - 0.7 * u)); tgt = v3(x, fy + 1.45, z); fov = 50; roll = -0.05; break; }
    case 'wins': { const a = 0.2 + 0.45 * u; pos = v3(-0.6 + Math.cos(a) * 1.4, 6.4 - 1.5 * u, 0.2 + Math.sin(a) * 1.4); tgt = v3(-0.6, -2.0, 0.2); fov = 50; break; }
    case 'reveal': { const k = easeOut(u); pos = v3(CUBE.x + 2.6 - 0.5 * k, 1.25, CUBE.z + 3.1 - 0.6 * k); tgt = v3(CUBE.x, 0.0, CUBE.z); fov = 42; break; }
    case 'grow': { const dx = CUBE.x - PHONE.x, dz = CUBE.z - PHONE.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, a = 0.45 - 0.25 * u;
      const cx = ux * Math.cos(a) - uz * Math.sin(a), cz = ux * Math.sin(a) + uz * Math.cos(a);
      pos = v3(CUBE.x + cx * (5.2 - 0.8 * u), 2.3 - 0.3 * u, CUBE.z + cz * (5.2 - 0.8 * u)); tgt = v3(CUBE.x - ux * 1.6, -0.6, CUBE.z - uz * 1.6); fov = 44; break; }
    case 'roll': { const mx = (PHONE.x + CUBE.x) / 2, mz = (PHONE.z + CUBE.z) / 2; pos = v3(mx - 1.0 - 1.2 * u, 4.4 - 0.6 * u, mz + 8.6); tgt = v3(lerp(mx - 0.6, F.x, 0.5), -0.7, lerp(mz, F.z, 0.5)); fov = 46; break; }
    case 'cta': { const k = easeOut(u), cx = (CUBE.x + F.x) / 2, cz = (CUBE.z + F.z) / 2, cy = height(cx, cz, t);
      pos = v3(cx + 1.4 - 0.4 * k, cy + 3.6 - 0.3 * k, cz + 9.2 - 1.4 * k); tgt = v3(cx, cy + 1.35, cz); fov = 48; break; }
  }
  cam.fov = fov; cam.position.copy(pos); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(tgt); cam.updateProjectionMatrix();
}

// ---------------------------------------------------------------- update everything for time t
function update(t) {
  updateGrid(t);
  // phone
  const ph = height(PHONE.x, PHONE.z, t), fallK = clamp(t / tLandPhone);
  const py = t < tLandPhone ? lerp(1.45, ph + 0.06, easeIn(fallK)) : ph + 0.06;
  phone.position.set(PHONE.x, py, PHONE.z); phone.rotation.set(t < tLandPhone ? 1.05 * (1 - easeIn(fallK)) : 0, 0.5 + (t < tLandPhone ? 0.3 * (1 - fallK) : 0), t < tLandPhone ? 0.2 * (1 - fallK) : 0);
  const pg = phoneGlow(t); phone.userData.screen.material.color.setScalar(0.25 + 0.4 * pg);
  phoneLight.position.set(PHONE.x, py + 1.2, PHONE.z); phoneLight.intensity = 9 * pg;
  // figure
  const F = figureState(t); fig.root.visible = F.vis;
  if (F.vis) applyPose(fig, F.pose, F.x, F.z, F.h, t);
  phoneMini.visible = F.vis && (F.mini || 0) > 0.05;
  // years
  years.forEach((m, i) => {
    const t0 = at('years', [0.05, 0.85, 1.65][i]), tw = at('wins');
    if (t < t0 || t > tw + 2.6) { m.visible = false; return; }
    m.visible = true;
    const [fx, fz] = [F.x ?? 0, F.z ?? 0], fy = height(fx, fz, t);
    const a = i * 2.1 + (t - t0) * 0.9 + 0.6, k = easeOutBack((t - t0) / 0.45), sink = smooth((t - tw) / 2.4);
    const r = lerp(1.75 + 0.25 * i, 0.4, sink), y = lerp(fy + 1.55 + 0.35 * Math.sin(t * 1.4 + i), height(0, 0, t) + 0.2, sink);
    const cx = lerp(fx, PHONE.x, sink), cz = lerp(fz, PHONE.z, sink);
    m.position.set(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r);
    const s = (t < t0 + 0.05 ? 0 : k) * (1 - 0.75 * sink); m.scale.setScalar(Math.max(0.001, s));
    m.lookAt(cam.position); m.rotateZ(0.25 * Math.sin(t + i)); m.rotateY(0.35 * Math.sin(t * 0.7 + i * 2));
  });
  // habit cube
  const cs = cubeSize(t); cube.visible = cs > 0;
  if (cube.visible) {
    const ch = height(CUBE.x, CUBE.z, t), rest = ch + cs / 2 - 0.02;
    const y = t < tCubeLand ? lerp(4.6, rest, easeIn((t - tCubeDrop) / (tCubeLand - tCubeDrop))) : rest;
    cube.position.set(CUBE.x, y, CUBE.z); cube.scale.setScalar(cs); cube.rotation.set(0, -0.45 + (t < tCubeLand ? (tCubeLand - t) * 3 : 0), 0);
    cube.material.emissiveIntensity = 0.28 + 0.3 * Math.max(0, ...growTicks.map(tk => Math.exp(-Math.max(0, t - tk) * 6) * (t >= tk ? 1 : 0)), 0);
    cubeLight.position.set(CUBE.x, y + cs * 0.9, CUBE.z); cubeLight.intensity = 3 + 3 * clamp((cs - 0.5) / 0.9);
  } else cubeLight.intensity = 0;
  // ending: ring, brand, sparks
  const tc = at('cta');
  ring.visible = brandText.visible = t > tc - 0.05;
  if (ring.visible) {
    const k = easeOutBack((t - tc) / 0.6), cx = (CUBE.x + (F.x ?? CUBE.x)) / 2 + 0.15, cz = (CUBE.z + (F.z ?? CUBE.z)) / 2;
    const cy = Math.min(height(cx, cz, t), height(CUBE.x, CUBE.z, t) + 0.6) + 0.05;
    ring.position.set(cx, cy + 0.04, cz); ring.scale.setScalar(Math.max(0.001, 1.95 * k)); ring.rotation.z = (t - tc) * 0.6;
    const kb = easeOutBack((t - tc - 0.1) / 0.55);
    brandText.position.set(cx, cy + 3.25 + 0.06 * Math.sin(t * 2), cz); brandText.scale.setScalar(Math.max(0.001, kb)); brandText.lookAt(cam.position);
  }
  const ts = (B.cta.wordsT.free ?? tc + 1) - 0.05, ks = t - ts;
  sparks.visible = ks > 0 && ks < 3.2;
  if (sparks.visible) {
    const P = sparks.geometry.attributes.position.array, ox = F.x ?? 0, oz = F.z ?? 0, oy = height(ox, oz, t) + 2.0;
    sparks.userData.seeds.forEach((s, i) => { const k = Math.max(0, ks - s.d); P[3 * i] = ox + s.vx * k * 0.6; P[3 * i + 1] = oy + s.vy * k * 0.6 - 2.4 * k * k; P[3 * i + 2] = oz + s.vz * k * 0.6; });
    sparks.geometry.attributes.position.needsUpdate = true; sparks.material.opacity = 1 - smooth((ks - 2.2) / 1.0);
  }
  stars.rotation.y = t * 0.01;
}

// ---------------------------------------------------------------- 2D overlay: captions, day counter, end card
function chunksOf() {
  const out = [];
  for (const b of beats) {
    const ws = b.words || []; let cur = [];
    const acc = new Set((b.accent || []).map(s => s.toLowerCase()));
    const flush = () => { if (cur.length) out.push({ words: cur, t: cur[0].start }); cur = []; };
    ws.forEach(w => {
      const raw = (w.raw || w.w); cur.push({ txt: raw, start: w.start, acc: acc.has(raw.toLowerCase().replace(/[^a-z']/g, '')) });
      const len = cur.map(c => c.txt).join(' ').length;
      if (/[,.:?!]$/.test(raw) || cur.length >= 3 || len > 13) flush();
    });
    flush();
  }
  out.forEach((c, i) => { c.end = i + 1 < out.length ? out[i + 1].t : TL.duration; });
  return out;
}
let CH = [];
function caption(t) {
  const c = CH.find(c => t >= c.t - 0.02 && t < c.end); if (!c) return;
  const age = t - c.t, k = easeOutBack(age / 0.16);
  let size = 112; o2.font = `${size}px IDBlack`;
  const text = c.words.map(w => w.txt).join(' '); while (o2.measureText(text).width > 920 && size > 60) { size -= 4; o2.font = `${size}px IDBlack`; }
  const sp = o2.measureText(' ').width, total = o2.measureText(text).width;
  o2.save(); o2.translate(540, 1330); o2.scale(0.86 + 0.14 * k, 0.86 + 0.14 * k); o2.globalAlpha = clamp(age / 0.08);
  o2.textBaseline = 'middle'; o2.textAlign = 'left'; let x = -total / 2;
  c.words.forEach(w => {
    const ww = o2.measureText(w.txt).width;
    o2.shadowColor = 'rgba(10,4,20,0.7)'; o2.shadowBlur = 22; o2.lineWidth = 12; o2.strokeStyle = 'rgba(16,6,30,0.55)'; o2.lineJoin = 'round';
    o2.strokeText(w.txt, x, 0); o2.shadowBlur = 0;
    o2.fillStyle = w.acc ? '#FFC24D' : '#FFFFFF'; o2.fillText(w.txt, x, 0); x += ww + sp;
  });
  o2.restore();
}
function dayCounter(t) {
  if (t < at('grow') - 0.05 || t > at('roll') + 0.3) return;
  const days = [1, 2, 3, 5, 8, 12, 17, 23, 30, 39, 50, 66];
  let n = 0; growTicks.forEach((tk, i) => { if (t >= tk) n = i; });
  const kt = growTicks[n] ?? at('grow'), pop = 1 + 0.18 * Math.exp(-Math.max(0, t - kt) * 9);
  const fade = clamp((t - at('grow') + 0.05) / 0.2) * (1 - clamp((t - at('roll')) / 0.3));
  o2.save(); o2.globalAlpha = fade; o2.translate(540, 330); o2.scale(pop, pop);
  o2.font = '86px IDBlack'; o2.textAlign = 'center'; o2.textBaseline = 'middle';
  const label = `DAY ${days[n]}`, w = o2.measureText(label).width + 150;
  o2.fillStyle = 'rgba(10,30,30,0.55)'; rr(o2, -w / 2, -66, w, 132, 66); o2.fill();
  o2.fillStyle = '#14B8A6'; o2.beginPath(); o2.arc(-w / 2 + 66, 0, 40, 0, 7); o2.fill();
  o2.strokeStyle = '#fff'; o2.lineWidth = 11; o2.lineCap = 'round'; o2.lineJoin = 'round'; o2.beginPath(); o2.moveTo(-w / 2 + 48, 2); o2.lineTo(-w / 2 + 61, 16); o2.lineTo(-w / 2 + 86, -14); o2.stroke();
  o2.fillStyle = '#fff'; o2.fillText(label, 40, 4); o2.restore();
}
function endCard(t) {
  const tf = B.cta.wordsT.free, tF = B.cta.wordsT.follow;
  if (tf !== undefined && t >= tf - 0.05) {
    const k = easeOutBack((t - tf + 0.05) / 0.3);
    o2.save(); o2.translate(540, 770); o2.scale(k, k); o2.rotate(-0.05);
    o2.font = '92px IDBlack'; o2.textAlign = 'center'; o2.textBaseline = 'middle';
    const w = o2.measureText('FREE').width + 110;
    o2.shadowColor = 'rgba(255,106,61,0.7)'; o2.shadowBlur = 40; o2.fillStyle = '#FF6A3D'; rr(o2, -w / 2, -70, w, 140, 70); o2.fill(); o2.shadowBlur = 0;
    o2.fillStyle = '#fff'; o2.fillText('FREE', 0, 5); o2.restore();
  }
  if (tF !== undefined && t >= tF - 0.05) {
    const k = easeOutBack((t - tF + 0.05) / 0.3);
    o2.save(); o2.translate(540, 1505); o2.scale(k, k);
    o2.font = '54px IDBlack'; o2.textAlign = 'center'; o2.textBaseline = 'middle';
    const label = 'Follow @thenewme.app', w = o2.measureText(label).width + 90;
    o2.fillStyle = 'rgba(255,255,255,0.95)'; rr(o2, -w / 2, -52, w, 104, 52); o2.fill();
    o2.fillStyle = '#120a22'; o2.fillText(label, 0, 3); o2.restore();
  }
}
function flash(t) {           // white flash on each landing
  for (const im of impacts) { const k = t - im.t; if (k >= 0 && k < 0.25) { o2.fillStyle = `rgba(255,240,220,${0.35 * (1 - k / 0.25)})`; o2.fillRect(0, 0, W, H); } }
}

// ---------------------------------------------------------------- init + frame
window.init = async (cfg) => {
  TL = cfg.timeline; SC = cfg.script;
  beats = TL.beats.map((b, i) => { const sb = (SC.beats || []).find(x => x.id === b.id) || {}; return { ...sb, ...b, shot: sb.shot || b.id }; });
  beats.forEach((b, i) => { b.cut = i === 0 ? 0 : b.start - 0.06; });
  beats.forEach((b, i) => { b.cutEnd = i + 1 < beats.length ? beats[i + 1].cut : TL.duration; B[b.id] = b;
    b.wordsT = {}; (b.words || []).forEach(w => { const k = (w.raw || w.w).toLowerCase().replace(/[^a-z']/g, ''); if (!(k in b.wordsT)) b.wordsT[k] = w.start; }); });
  tLandPhone = Math.min(0.55, (B.hook.words?.[1]?.start ?? 0.4) + 0.05);
  tCubeLand = (B.reveal.wordsT.heavier ?? at('reveal', 0.6)) + 0.05; tCubeDrop = tCubeLand - 0.5;
  growTicks = (B.grow.words || []).map(w => w.start);
  impacts = [{ t: tLandPhone, x: PHONE.x, z: PHONE.z, a: 0.32 }, { t: tCubeLand, x: CUBE.x, z: CUBE.z, a: 0.22 }];
  CH = chunksOf();

  const ff = new FontFace('IDBlack', 'url(fonts/InterDisplay-Black.otf)'); await ff.load(); document.fonts.add(ff);
  font = await new FontLoader().loadAsync('../node_modules/three/examples/fonts/helvetiker_bold.typeface.json');

  R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H); R.setPixelRatio(1);
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; R.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(R.domElement);
  scene = new THREE.Scene();
  scene.background = canvasTex(4, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#05030a'); gr.addColorStop(0.55, '#0d0720'); gr.addColorStop(1, '#1d0e38'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.fog = new THREE.FogExp2(0x0c0619, 0.042);
  cam = new THREE.PerspectiveCamera(45, W / H, 0.05, 200);
  scene.add(new THREE.AmbientLight(0x6b4aa8, 0.55));
  scene.add(new THREE.HemisphereLight(0xb8a0ff, 0x12081f, 0.7));
  const key = new THREE.DirectionalLight(0xffd0a0, 1.7); key.position.set(4, 7, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9b7bff, 1.4); rim.position.set(-5, 3, -6); scene.add(rim);
  phoneLight = new THREE.PointLight(0x86aaff, 9, 9, 1.2); scene.add(phoneLight);
  cubeLight = new THREE.PointLight(0x2ee8cc, 6, 7, 1.2); scene.add(cubeLight);

  surf = makeSurface(); grid = makeGrid(); stars = makeStars();
  fig = makeFigure(); phone = makePhone(); phoneMini = makeMiniPhone(); fig.hand.R.add(phoneMini); phoneMini.position.set(0.03, -0.08, 0.05); phoneMini.rotation.set(-0.6, 0, 0.2);
  const ml = new THREE.PointLight(0xa8c4ff, 1.2, 1.2, 1.5); phoneMini.add(ml); ml.position.set(0, 0, 0.1);
  cube = makeCube(); ring = makeRing(); sparks = makeSparks();
  years = ['2024', '2025', '2026'].map(s => makeText(s, 0.46, 0.16, 0xffe2b5, 0xff9a3c, 0.5));
  brandText = makeText('NEW ME', 0.56, 0.2, 0xfff0dc, 0xffa24a, 0.38);

  comp = new EffectComposer(R); comp.setSize(W, H);
  comp.addPass(new RenderPass(scene, cam));
  comp.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.72, 0.5, 0.42));
  comp.addPass(new OutputPass());
  out2d = document.createElement('canvas'); out2d.width = W; out2d.height = H; o2 = out2d.getContext('2d');
  return { frames: Math.round(TL.duration * FPS), chunks: CH.length };
};
window.renderFrame = (i) => {
  const t = i / FPS;
  camera(t); update(t); camera(t);
  comp.render();
  o2.clearRect(0, 0, W, H); o2.drawImage(R.domElement, 0, 0);
  flash(t); dayCounter(t); caption(t); endCard(t);
  return out2d.toDataURL('image/jpeg', 0.92);
};
window.ready = true;
