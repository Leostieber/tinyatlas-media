// world3d – 3D stage for Tiny Atlas reels (since 27 Dec 2026). Scenes: planet.js, dive.js, crowd.js.
// The picture is driven by the voice: script.keys move named parameters exactly on spoken words.
//
//   "scene3d": "planet",  "title": "All the water\n*on Earth*",  "accent": "#7FD6FF",
//   "start": { "drain": 0, "shot": "earth" },                      state at frame 0 (= Instagram cover: must look striking)
//   "keys": [ { "at": "roll",      "dur": 2.0, "set": { "drain": 1 } },      starts on the word marked {roll}
//             { "hit": "ball",     "dur": 1.2, "set": { "shot": "ball" } },  ENDS on the word (camera has arrived when it is spoken)
//             { "at": "ball+0.3",  "dur": 0.4, "set": { "size1": 1 } } ],
//   "marks": [ { "at": "km", "until": "fresh", "type": "measure", "on": "ball1", "text": "1,385 km" }, … ]   text tied to 3D objects
// The last `loop` seconds (default 0.8) bring every parameter back to the start, so the reel loops without a jump.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const W = 1080, H = 1920, FPS = 30;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const EASE = {
  inOut: k => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
  out: k => 1 - Math.pow(1 - clamp(k), 3), in: k => Math.pow(clamp(k), 2.4), linear: k => clamp(k),
  back: k => { k = clamp(k); const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
  soft: smooth,
};

let R, composer, scene, camera, bloom, out, g2, TL, SC, S, keys = [], words = [], chunks = [], used = new Set();

// ------------------------------------------------------------------ time: cues are spoken words
export function when(x) {
  if (typeof x === 'number') return x;
  const m = String(x).match(/^([\w-]+?)(?:\.(end))?\s*([+-]\s*[\d.]+)?$/);
  if (!m) throw new Error('bad time: ' + x);
  const off = m[3] ? parseFloat(m[3].replace(/\s/g, '')) : 0;
  if (m[1] === 'start') return off;
  if (m[1] === 'end') return TL.duration + off;
  if (m[2]) { const b = TL.beats.find(q => q.id === m[1]); if (!b) throw new Error('no beat ' + m[1]); return b.end + off; }
  if (!(m[1] in TL.cues)) throw new Error(`unknown cue "${m[1]}" – have: ${Object.keys(TL.cues).join(', ')}`);
  used.add(m[1]); return TL.cues[m[1]] + off;
}
const isNum = v => typeof v === 'number';
function mix(a, b, k) {
  if (isNum(a) && isNum(b)) return lerp(a, b, k);
  if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => lerp(x, b[i], k));
  return k < 0.5 ? a : b;
}
// value of a parameter at time t. Text values (shot names) come back as {a, b, k} so scenes can blend them.
export function P(name, t, dflt = 0) {
  let v = name in SC.start ? SC.start[name] : dflt;
  const text = typeof v === 'string'; let seg = { a: v, b: v, k: 1 };
  for (const q of keys) {
    if (!(name in q.set) || t <= q.t0) continue;
    const k = EASE[q.ease](q.dur ? (t - q.t0) / q.dur : 1), b = q.set[name];
    if (text) seg = k >= 1 ? { a: b, b, k: 1 } : { a: seg.k >= 0.5 ? seg.b : seg.a, b, k };
    else v = mix(v, b, k);
  }
  const lt = (t - (TL.duration - (SC.loop ?? 0.8))) / (SC.loop ?? 0.8);
  if (lt > 0) { const k = EASE.inOut(lt), s0 = name in SC.start ? SC.start[name] : dflt; if (text) { if (seg.b !== s0) seg = { a: seg.b, b: s0, k }; } else v = mix(v, s0, k); }
  return text ? seg : v;
}
// camera shots {focus:[x,y,z], dist, az, el, fov}: blended so a zoom over several orders of magnitude feels even
export function shotAt(shots, t, name = 'shot') {
  const s = P(name, t, Object.keys(shots)[0]), a = shots[s.a], b = shots[s.b], k = s.k;
  if (!a || !b) throw new Error('unknown shot: ' + (a ? s.b : s.a));
  const d = Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), k)), wk = Math.abs(a.dist - b.dist) < 0.02 * a.dist ? k : (d - a.dist) / (b.dist - a.dist);
  const L = (q, z = 0) => lerp(a[q] ?? z, b[q] ?? z, k);
  return { focus: a.focus.map((x, i) => lerp(x, b.focus[i], wk)), dist: d, az: L('az'), el: L('el'), fov: L('fov', 28), dx: L('dx'), dy: L('dy') };
}
export function aim(cam, q, t, sway = 1) {
  const az = q.az + 0.018 * sway * Math.sin(t * 0.7), el = q.el + 0.012 * sway * Math.sin(t * 0.53 + 1);
  const f = new THREE.Vector3(...q.focus);
  cam.position.set(f.x + q.dist * Math.cos(el) * Math.sin(az), f.y + q.dist * Math.sin(el), f.z + q.dist * Math.cos(el) * Math.cos(az));
  cam.fov = q.fov; cam.near = q.dist * 0.02; cam.far = q.dist * 60 + 50; cam.lookAt(f);
  cam.setViewOffset(W, H, -(q.dx || 0), -(q.dy || 0), W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
export const project = v => { const p = v.clone().project(camera); return [(p.x + 1) * W / 2, (1 - p.y) * H / 2, p.z]; };

// ------------------------------------------------------------------ 2D layer
const F = (w, s) => `${w} ${s}px "Inter Display"`;
function shadow(c, b, y = 0) { g2.shadowColor = c; g2.shadowBlur = b; g2.shadowOffsetY = y; }
export function text(s, x, y, { size = 60, w = 800, color = '#fff', align = 'center', a = 1, sh = 'rgba(0,0,0,.55)', max = 0, ls = 0 } = {}) {
  if (a <= 0) return 0; g2.save(); g2.globalAlpha = clamp(a); g2.textAlign = align; g2.textBaseline = 'middle'; g2.letterSpacing = ls + 'px'; g2.font = F(w, size);
  if (max) while (g2.measureText(s).width > max && size > 12) { size -= 2; g2.font = F(w, size); }
  shadow(sh, size * 0.32, size * 0.05); g2.fillStyle = color; g2.fillText(s, x, y); const wd = g2.measureText(s).width; g2.restore(); return wd;
}
export function pill(s, x, y, { size = 34, bg = 'rgba(8,12,24,.72)', color = '#fff', a = 1, w = 700, pad = 0.62 } = {}) {
  if (a <= 0) return; g2.save(); g2.globalAlpha = clamp(a); g2.font = F(w, size); const tw = g2.measureText(s).width, h = size * 1.62, bw = tw + size * pad * 2;
  g2.fillStyle = bg; g2.beginPath(); g2.roundRect(x - bw / 2, y - h / 2, bw, h, h / 2); g2.fill(); g2.fillStyle = color; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(s, x, y + size * 0.03); g2.restore();
}
const NUM = /^(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|point)$/i;
const WEAK = /^(a|an|the|of|to|in|on|at|and|or|for|from|is|are|was|by|with|its|it's|your|every|only|just|that|this|as|than)$/i;
// captions: 1–4 words that belong together. Never split a number, never leave "the / of / and" hanging at the end of a line.
function makeChunks() {
  const phrases = []; let cur = [];
  words.forEach(w => { if (w.cd && cur.length) { phrases.push(cur); cur = []; } cur.push(w); if (/[.,!?;:]$/.test(w.raw) || w.cd) { phrases.push(cur); cur = []; } }); if (cur.length) phrases.push(cur);
  const len = ws => ws.reduce((a, q) => a + q.txt.length + 1, -1);
  for (const p of phrases) {
    const n = p.length, best = Array(n + 1).fill(1e9), from = Array(n + 1).fill(0); best[0] = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j <= Math.min(n, i + 5); j++) {
      const ws = p.slice(i, j), L = len(ws); if (L > 22 && j > i + 1) break;
      let c = Math.pow((L - 14) / 7, 2) + 0.6 + (j - i === 1 && n > 1 && L < 6 ? 1.2 : 0);
      if (j < n) { const a = p[j - 1].txt, b = p[j].txt; if (WEAK.test(a)) c += 1.6; if (NUM.test(a) && (NUM.test(b) || /^(kilometers|meters|percent|people|years|times|degrees)$/i.test(b))) c += 3; }
      if (best[i] + c < best[j]) { best[j] = best[i] + c; from[j] = i; }
    }
    const cuts = []; for (let j = n; j > 0; j = from[j]) cuts.unshift([from[j], j]); cuts.forEach(([i, j]) => chunks.push(p.slice(i, j)));
  }
  chunks = chunks.map(c => ({ w: c, s: c[0].start, e: 0 })); chunks.forEach((c, i) => { const n = chunks[i + 1], end = c.w[c.w.length - 1].end; c.e = n && n.s - end < 0.7 ? n.s : end + 0.35; });
}
function captions(t) {
  const c = chunks.find(q => t >= q.s - 0.04 && t < q.e - 0.04); if (!c || c.w[0].cd) return;
  const y = SC.caption_y ?? 1370, age = t - c.s + 0.04; let size = 82; g2.save(); g2.font = F(900, size); g2.textBaseline = 'middle'; g2.textAlign = 'left';
  const sp = () => size * 0.26, W_ = () => c.w.map(w => g2.measureText(w.txt).width), tot = ws => ws.reduce((a, b) => a + b, 0) + sp() * (ws.length - 1);
  let ws = W_(); while (tot(ws) > 900) { size -= 2; g2.font = F(900, size); ws = W_(); }
  if (SC.caption_box) { const tw = tot(ws); g2.save(); g2.globalAlpha = clamp(age / 0.08); g2.fillStyle = SC.caption_box; g2.beginPath(); g2.roundRect(530 - tw / 2 - 34, y - size * 0.74, tw + 68, size * 1.46, 30); g2.fill(); g2.restore(); }
  let x = 530 - tot(ws) / 2; const rise = (1 - EASE.out(age / 0.16)) * 26; g2.globalAlpha = clamp(age / 0.08);
  c.w.forEach((w, i) => {
    const on = t >= w.start - 0.04, em = w.emph && on, act = on && t < (c.w[i + 1] ? c.w[i + 1].start - 0.04 : c.e);
    const k = act ? 1 + 0.06 * EASE.back((t - w.start + 0.04) / 0.14) : 1;
    g2.save(); g2.translate(x + ws[i] / 2, y + rise); g2.scale(k, k); shadow('rgba(0,0,0,.75)', 22, 5); g2.fillStyle = em || act ? SC.accent : on ? '#fff' : 'rgba(255,255,255,.55)';
    g2.fillText(w.txt, -ws[i] / 2, 0); shadow('rgba(0,0,0,.5)', 5, 2); g2.fillText(w.txt, -ws[i] / 2, 0); g2.restore(); x += ws[i] + sp();
  });
  g2.restore();
}
function title(t) {
  const end = when(SC.title_until ?? TL.beats[0].id + '.end'), L = SC.loop ?? 0.8, back = clamp((t - (TL.duration - L)) / L * 1.6 - 0.6);
  const a = Math.max(1 - smooth((t - end + 0.35) / 0.35), back); if (a <= 0 || !SC.title) return;
  const lines = SC.title.split('\n'), size = SC.title_size ?? 128, y0 = (SC.title_y ?? 330) - (1 - a) * 30;
  if (SC.chip) pill(SC.chip, W / 2, y0 - size * 1.12, { size: 30, bg: SC.accent, color: '#0A0F1F', a, w: 800 });
  lines.forEach((ln, i) => {
    const parts = ln.split('*'); let s = size; g2.save(); g2.font = F(900, s); g2.letterSpacing = '-2px'; while (g2.measureText(parts.join('')).width > 960) { s -= 2; g2.font = F(900, s); }
    let x = W / 2 - g2.measureText(parts.join('')).width / 2; g2.globalAlpha = a; g2.textBaseline = 'middle'; shadow('rgba(0,0,0,.6)', 30, 6);
    parts.forEach((p, j) => { g2.fillStyle = j % 2 ? SC.accent : '#fff'; g2.fillText(p, x, y0 + i * size * 1.02); x += g2.measureText(p).width; }); g2.restore();
  });
}
function follow(t) {
  if (!SC.follow) return; const s = when(SC.follow.at), L = SC.loop ?? 0.8, a = EASE.back((t - s) / 0.4) * (1 - smooth((t - TL.duration + L) / 0.3)); if (t < s || a <= 0) return;
  const y = 1500, w = 760, h = 118; g2.save(); g2.translate(520, y + (1 - a) * 90); g2.globalAlpha = clamp(a); shadow('rgba(0,0,0,.5)', 30, 8); g2.fillStyle = '#fff'; g2.beginPath(); g2.roundRect(-w / 2, -h / 2, w, h, h / 2); g2.fill(); shadow('transparent', 0);
  g2.fillStyle = '#0B1020'; g2.font = F(800, 38); g2.textAlign = 'left'; g2.textBaseline = 'middle'; g2.fillText('@tinyatlas.daily', -w / 2 + 48, -18); g2.font = F(500, 27); g2.fillStyle = '#5b6478'; g2.fillText(SC.follow.line, -w / 2 + 48, 24, 440);
  const pk = 1 + 0.035 * Math.sin((t - s) * 8); g2.translate(w / 2 - 128, 0); g2.scale(pk, pk); g2.fillStyle = '#0B1020'; g2.beginPath(); g2.roundRect(-96, -38, 192, 76, 38); g2.fill(); g2.fillStyle = '#fff'; g2.font = F(800, 32); g2.textAlign = 'center'; g2.fillText('Follow', 0, 2); g2.restore();
}
function marks(t) {
  for (const m of SC.marks || []) {
    const a0 = when(m.at), a1 = when(m.until ?? 'end-0.8'), a = clamp((t - a0) / 0.22) * clamp((a1 - t) / 0.2); if (a <= 0) continue;
    const k = EASE.out((t - a0) / 0.5);
    if (m.type === 'measure') {        // dimension line across an object
      const [l, r] = S.span(m.on, t).map(project), y = m.side === 'above' ? Math.min(l[1], r[1]) - (m.gap ?? 60) : Math.max(l[1], r[1]) + (m.gap ?? 60), cx = (l[0] + r[0]) / 2, hw = (r[0] - l[0]) / 2 * k;
      g2.save(); g2.globalAlpha = a; g2.strokeStyle = m.color || '#fff'; g2.lineWidth = 5; g2.lineCap = 'round'; shadow('rgba(0,0,0,.6)', 12, 2);
      g2.beginPath(); g2.moveTo(cx - hw, y); g2.lineTo(cx + hw, y); g2.moveTo(cx - hw, y - 18); g2.lineTo(cx - hw, y + 18); g2.moveTo(cx + hw, y - 18); g2.lineTo(cx + hw, y + 18); g2.stroke(); g2.restore();
      text(m.text, clamp(cx, 200, 880), y + (m.side === 'above' ? -56 : 62), { size: m.size ?? 68, w: 900, a, color: m.color || '#fff', max: 860 });
    } else if (m.type === 'tag') {     // name with a short leader line, beside an object
      const p = project(S.anchor(m.on, t)), dx = m.dx ?? 0, dy = m.dy ?? -120, x = p[0] + dx, y = p[1] + dy;
      if (m.line !== false) { g2.save(); g2.globalAlpha = a; g2.strokeStyle = 'rgba(255,255,255,.85)'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(p[0] + dx * 0.12, p[1] + dy * 0.12); g2.lineTo(lerp(p[0], x, 0.82 * k), lerp(p[1], y, 0.82 * k)); g2.stroke(); g2.restore(); }
      pill(m.text, clamp(x, 170, 910), y, { size: m.size ?? 38, a: a * k, bg: m.bg, color: m.color });
    } else if (m.type === 'count') {   // number and name on a plate in the group's colour, standing above the figures
      const p = project(S.anchor(m.on, t)), n = isNum(m.n) ? Math.round(lerp(0, m.n, EASE.out((t - a0) / (m.dur ?? 0.6)))) : m.n, q = (0.7 + 0.3 * EASE.back((t - a0) / 0.35)) * (m.scale ?? 1), sz = 150;
      g2.save(); g2.font = F(900, sz); g2.letterSpacing = '-4px'; const w1 = g2.measureText(isNum(m.n) ? String(m.n) : n).width; g2.font = F(800, 46); g2.letterSpacing = '0px'; const w2 = g2.measureText(m.text).width, bw = Math.max(w1, w2) + 84, bh = 236;
      g2.globalAlpha = clamp(a * 1.4); g2.translate(clamp(p[0] + (m.dx ?? 0), bw * q / 2 + 24, W - bw * q / 2 - 24), p[1] + (m.dy ?? 0)); g2.scale(q, q); shadow('rgba(60,12,0,.35)', 34, 12); g2.fillStyle = m.bg || '#1D2B53'; g2.beginPath(); g2.roundRect(-bw / 2, -bh, bw, bh, 44); g2.fill(); shadow('transparent', 0); g2.beginPath(); g2.moveTo(-24, -2); g2.lineTo(24, -2); g2.lineTo(0, 30); g2.fill();
      g2.fillStyle = m.ink || '#fff'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.font = F(900, sz); g2.letterSpacing = '-4px'; g2.fillText(String(n), 0, -bh + 92); g2.font = F(800, 46); g2.letterSpacing = '0px'; g2.fillText(m.text, 0, -48); g2.restore();
    } else if (m.type === 'big') {     // hero number: fixed place, counts up if `from` is given; shade 0..1 = dark spot behind it
      const n = m.from == null ? null : lerp(m.from, m.to, EASE.out((t - a0) / (m.dur ?? 1))), s = n == null ? m.text : Math.round(n).toLocaleString('en-US') + (m.suffix || '');
      const q = 0.8 + 0.2 * EASE.back((t - a0) / 0.35); g2.save(); g2.translate(W / 2, m.y ?? 420); g2.scale(q, q);
      if (m.shade) { const sz = m.size ?? 170, cy = sz * 0.28 / 0.42, R0 = 600; g2.save(); g2.globalAlpha = a; g2.scale(1, 0.42); const gr = g2.createRadialGradient(0, cy, 0, 0, cy, R0); gr.addColorStop(0, `rgba(4,8,20,${m.shade})`); gr.addColorStop(0.5, `rgba(4,8,20,${m.shade * 0.65})`); gr.addColorStop(1, 'rgba(4,8,20,0)'); g2.fillStyle = gr; g2.fillRect(-R0, cy - R0, 2 * R0, 2 * R0); g2.restore(); }   // shade: soft dark spot behind the number on a bright picture
      text(s, 0, 0, { size: m.size ?? 170, w: 900, a, color: m.color || '#fff', max: 960, ls: -3 }); if (m.sub) text(m.sub, 0, (m.size ?? 170) * 0.74, { size: 46, w: 700, a, color: 'rgba(255,255,255,.85)' }); g2.restore();
    }
  }
}

// spoken countdown (quiz): big digit in a ring that empties with every number
function countdown(t) {
  const cd = words.filter(w => w.cd), i = cd.findIndex((w, k) => t >= w.start - 0.05 && t < (cd[k + 1] && cd[k + 1].start - w.start < 2.5 ? cd[k + 1].start - 0.05 : w.start + 0.95)); if (i < 0) return;
  const w = cd[i], a = clamp((t - w.start + 0.05) / 0.95), k = 1 + 0.35 * (1 - EASE.out((t - w.start + 0.05) / 0.25)), y = SC.countdown_y ?? 1330, d = { one: 1, two: 2, three: 3, four: 4, five: 5 }[w.raw.toLowerCase().replace(/[^a-z]/g, '')];
  g2.save(); g2.translate(W / 2, y); g2.fillStyle = 'rgba(6,12,28,.66)'; g2.beginPath(); g2.arc(0, 0, 122, 0, 6.2832); g2.fill(); g2.lineWidth = 15; g2.strokeStyle = 'rgba(255,255,255,.18)'; g2.beginPath(); g2.arc(0, 0, 122, 0, 6.2832); g2.stroke(); g2.strokeStyle = SC.accent; g2.lineCap = 'round'; g2.beginPath(); g2.arc(0, 0, 122, -1.5708, -1.5708 + 6.2832 * (1 - a)); g2.stroke(); g2.scale(k, k); text(String(d), 0, 6, { size: 168, w: 900 }); g2.restore();
}

// ------------------------------------------------------------------ set-up and frames
window.init = async cfg => {
  TL = cfg.timeline; SC = { start: {}, keys: [], accent: '#FFC83D', ...cfg.script };
  words = TL.beats.flatMap(b => b.words.map(w => ({ ...w, txt: w.raw.replace(/[“”"]/g, '').replace(/[.,;:]+$/, '') })));
  words.forEach(w => { const c = (SC.caption_words || {})[w.txt]; if (c) w.txt = c; }); makeChunks();
  keys = SC.keys.map(q => { const d = q.dur ?? 0.9, t0 = q.hit != null ? when(q.hit) - d : when(q.at); return { t0, dur: d, ease: q.ease || 'inOut', set: q.set }; }).sort((a, b) => a.t0 - b.t0);
  R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); R.setSize(W, H); R.setPixelRatio(1); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = SC.exposure ?? 1.0;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(28, W / H, 0.01, 100);
  await document.fonts.load('900 40px "Inter Display"').catch(() => 0);
  S = await (await import(`./${SC.scene3d}.js`)).build({ THREE, scene, camera, R, SC, TL, W, H });
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: cfg.samples ?? 4 });
  composer = new EffectComposer(R, rt); composer.addPass(new RenderPass(scene, camera));
  const bl = S.bloom || { strength: 0.35, radius: 0.6, threshold: 0.85 }; bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), bl.strength, bl.radius, bl.threshold); composer.addPass(bloom); bloom.setSize(W / 2, H / 2); composer.addPass(new OutputPass());
  out = document.createElement('canvas'); out.width = W; out.height = H; g2 = out.getContext('2d'); window.__out = out;
  (SC.marks || []).forEach(m => { when(m.at); if (m.until) when(m.until); }); if (SC.follow) when(SC.follow.at);
  const unused = Object.keys(TL.cues).filter(c => !used.has(c) && !TL.beats.some(b => b.id === c));
  return { frames: TL.frames, unused };
};
window.renderFrame = i => {
  const t = i / FPS; S.update(t, { P, shotAt, aim, clamp, lerp, smooth, EASE, when });
  if (bloom) bloom.strength = P('bloom', t, (S.bloom || {}).strength ?? 0.35);
  composer.render(); g2.setTransform(1, 0, 0, 1, 0, 0); g2.globalAlpha = 1; g2.drawImage(R.domElement, 0, 0);
  const top = g2.createLinearGradient(0, 0, 0, 260); top.addColorStop(0, 'rgba(0,0,0,.35)'); top.addColorStop(1, 'rgba(0,0,0,0)'); g2.fillStyle = top; g2.fillRect(0, 0, W, 260);
  if (S.hud) S.hud(g2, t, { P, text, pill, project, clamp, lerp, smooth, EASE, when });
  marks(t); text('@tinyatlas.daily', W / 2, 96, { size: 28, w: 600, color: 'rgba(255,255,255,.62)' }); title(t); captions(t); countdown(t); follow(t);
  return out.toDataURL('image/jpeg', 0.94);
};
window.ready = true;
