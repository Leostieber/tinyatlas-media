// Mobility Minute: an animated mannequin demonstrates one mobility drill. Voice-first like engine.js:
// timing comes from the narration timeline, visuals from the script's per-beat "show".
//
// Script top level: name, module: "figure.js", brand {name, handle, accent, logo}, title, chip, cover_at, music, voice, speed
// Beat show keys:
//   pose: 'name' (figure_poses.js) | {…}      the pose for this beat (persists until changed; morphs in over ~10 frames)
//   to: 'name', reps: n                       move from pose to `to` once (no reps) or n times there and back
//   hold: true                                breathing hold (tiny chest/head motion)
//   focus: {seg:'nearThigh', from, to, color} | {at:'glute'|'hip'|…, color}   glowing target area
//   cue: {n, text, at, side, dy, x, y}        numbered cue pill with a leader line to a joint (side 'left'|'right' forces the pill's side; x/y = fixed pill centre)
//   verdict: 'good' | 'bad' | {kind, x, y}    big check / cross badge (default centre 860, 560)
//   timer: {secs, label, x, y}                ring that counts the hold down (sped up); default centre (840, 570)
//   arrow: {from:[dx,h], to:[dx,h], color}    curved motion arrow (dx from centre, h above the floor)
//   props: {stool | stool:{x}, door:{x}, wall:{x, side:'right'}, desk:{x0,x1,h}}   simple props (persist until a beat sets props again);
//                                             stool x shifts the stool (dx), wall side 'right' = wall in front of the figure
//   big: {text, y, size, color}               hero text
//   follow: {line}                            follow card from this beat on
//   flash: true
const fs = require('fs');
const L = require('./lib');
const X = require('./fx');
const POSES = require('./figure_poses');
const { W, H, clamp, lerp, easeOut, easeInOut, easeOutBack } = L;

const FLOOR = 1150, CX = 540, PIVOT = [540, 1150];
const SEG = { thigh: 178, shin: 172, foot: 64, torso: 218, neck: 30, head: 46, upper: 138, fore: 128 };
const TH = { thigh: 62, shin: 46, foot: 30, torso: 116, upper: 40, fore: 33, neck: 36 };
const NEAR = { base: '#EEF3F8', shade: '#9FAEC2', hi: 'rgba(255,255,255,0.55)' };
const FAR = { base: '#8796AE', shade: '#5B6981', hi: 'rgba(255,255,255,0.22)' };
const ACC = { mint: '#5CFFD2', coral: '#FF6B6B', yellow: '#FFC83D', ice: '#8FD8FF', green: '#46E08A', red: '#FF4D5E' };
const col = c => ACC[c] || c || ACC.mint;

// ---------------------------------------------------------------- geometry
const rad = d => d * Math.PI / 180;
const dir = a => [Math.sin(rad(a)), Math.cos(rad(a))];   // 0 = down, 90 = forward (+x), 180 = up, -90 = back
const P = p => [CX + p[0], FLOOR - p[1]];                 // pose coords: [dx from centre, height above floor]
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = v => Math.hypot(v[0], v[1]);
const norm = v => { const l = len(v) || 1; return [v[0] / l, v[1] / l]; };
const lerpP = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

// two-bone IK from a toward target t; bend picks which of the two solutions: fwd (+x), back (-x), up, down
function ik(a, t, l1, l2, bend) {
  const d0 = sub(t, a), u = norm(d0), d = clamp(len(d0), Math.abs(l1 - l2) + 1, l1 + l2 - 0.5);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const rot = s => [u[0] * Math.cos(s * A) - u[1] * Math.sin(s * A), u[0] * Math.sin(s * A) + u[1] * Math.cos(s * A)];
  const k1 = add(a, rot(1), l1), k2 = add(a, rot(-1), l1);
  const score = k => (bend === 'fwd' ? k[0] : bend === 'back' ? -k[0] : bend === 'up' ? -k[1] : k[1]);
  const mid = score(k1) >= score(k2) ? k1 : k2;
  return [mid, add(mid, norm(sub(t, mid)), l2)];
}

// pose → joint positions (screen px)
function solve(p) {
  const hip = P(p.pelvis);
  const lean = p.torso || 0, td = dir(180 - lean), back = [td[1], -td[0]];
  const neck = add(hip, td, SEG.torso);
  const ctrl = add(add(hip, td, SEG.torso / 2), back, (p.curve || 0) * 70);
  const shoulder = add(neck, td, -20);
  const head = add(neck, dir(180 - lean - (p.head || 0)), SEG.neck + SEG.head * 0.85);
  const legs = {}, arms = {};
  ['near', 'far'].forEach(side => {
    const s = (p.legs || {})[side] || {};
    let knee, ankle;
    if (s.ankle) [knee, ankle] = ik(hip, P(s.ankle), SEG.thigh, SEG.shin, s.bend || 'fwd');
    else if (s.knee) { knee = add(hip, norm(sub(P(s.knee), hip)), SEG.thigh); ankle = add(knee, dir(s.shin != null ? s.shin : 0), SEG.shin); }
    else { const h = s.hip || 0; knee = add(hip, dir(h), SEG.thigh); ankle = add(knee, dir(h - (s.knee || 0)), SEG.shin); }
    const toe = add(ankle, dir(s.foot != null ? s.foot : 96), SEG.foot), heel = add(ankle, dir((s.foot != null ? s.foot : 96) + 180), 14);
    legs[side] = { hip, knee, ankle, toe, heel };
    const a = (p.arms || {})[side] || {};
    let elbow, wrist;
    if (a.hand) [elbow, wrist] = ik(shoulder, P(a.hand), SEG.upper, SEG.fore, a.bend || 'back');
    else { const sh = a.shoulder || 0; elbow = add(shoulder, dir(sh), SEG.upper); wrist = add(elbow, dir(sh + (a.elbow || 0)), SEG.fore); }
    arms[side] = { shoulder, elbow, wrist };
  });
  return { hip, neck, ctrl, shoulder, head, legs, arms, td, back, lean, chin: p.chin || 0 };
}

// pose blending (numbers and points lerp; anything else switches halfway)
function blend(a, b, t) {
  if (t <= 0) return a; if (t >= 1) return b;
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, t);
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => blend(v, b[i], t));
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const o = {}; new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => { o[k] = k in a && k in b ? blend(a[k], b[k], t) : (t < 0.5 ? (k in a ? a[k] : b[k]) : (k in b ? b[k] : a[k])); });
    return o;
  }
  return t < 0.5 ? a : b;
}
const poseOf = p => (typeof p === 'string' ? (POSES[p] || (() => { throw new Error('unknown pose ' + p); })()) : p);

// ---------------------------------------------------------------- drawing the figure
const lighten = (c, t) => X.mix(c, '#ffffff', t);
const LIGHT = [-0.6, -0.8];

// ---------------------------------------------------------------- anatomical body
// Every bone gets a local frame; the body outline and each muscle are drawn in that frame, so they follow any pose.
// Muscles are always visible (subtle relief); the target muscle of a beat turns red, glows and shows strain marks.
const SKIN = {
  near: { base: '#E8ECF2', shade: '#A6B1C1', hi: '#FFFFFF', muscle: '#DCE2EA', edge: 'rgba(96,110,134,0.55)', fiber: 'rgba(140,152,174,0.38)' },
  far: { base: '#8A96AA', shade: '#5C677C', hi: '#AEB9CA', muscle: '#818DA2', edge: 'rgba(38,48,66,0.5)', fiber: 'rgba(55,65,85,0.28)' },
};
function frame(a, b, sgn = 1) {
  const L = len(sub(b, a)), u = norm(sub(b, a)), fr = [sgn * u[1], -sgn * u[0]];
  return { L, u, f: fr, at: (t, d) => [a[0] + u[0] * t * L + fr[0] * d, a[1] + u[1] * t * L + fr[1] * d] };
}
function curveFrame(pts, sgn = 1) {
  const n = pts.length - 1, cum = [0];
  for (let i = 0; i < n; i++) cum.push(cum[i] + len(sub(pts[i + 1], pts[i])));
  const L = cum[n];
  const loc = t => { const s = clamp(t) * L; let i = 0; while (i < n - 1 && cum[i + 1] < s) i++; return [i, (s - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i])]; };
  return {
    L,
    u: norm(sub(pts[n], pts[0])),
    f: (() => { const u = norm(sub(pts[n], pts[0])); return [sgn * u[1], -sgn * u[0]]; })(),
    at: (t, d) => { const [i, k] = loc(t), p = lerpP(pts[i], pts[i + 1], k), u = norm(sub(pts[i + 1], pts[i])); return [p[0] + sgn * u[1] * d, p[1] - sgn * u[0] * d]; },
  };
}
const PROF = {   // [t along the bone, front half-width, back half-width] in px
  thigh: [[0, 33, 40], [0.15, 37, 40], [0.5, 34, 31], [0.85, 26, 25], [1, 22, 23]],
  shin: [[0, 23, 24], [0.2, 21, 35], [0.42, 18, 30], [0.72, 14, 17], [1, 11, 12]],
  upper: [[0, 26, 25], [0.22, 25, 22], [0.55, 21, 20], [0.9, 16, 16], [1, 14, 15]],
  fore: [[0, 16, 17], [0.25, 18, 18], [0.7, 13, 12], [1, 11, 10]],
  torso: [[0, 44, 60], [0.12, 44, 55], [0.3, 39, 40], [0.5, 45, 42], [0.7, 57, 47], [0.86, 52, 52], [1, 28, 34]],
  neck: [[0, 20, 22], [1, 18, 19]],
};
const profAt = (P, t) => {
  for (let i = 0; i < P.length - 1; i++) if (t <= P[i + 1][0]) { const k = (t - P[i][0]) / (P[i + 1][0] - P[i][0]); return [lerp(P[i][1], P[i + 1][1], k), lerp(P[i][2], P[i + 1][2], k)]; }
  const l = P[P.length - 1]; return [l[1], l[2]];
};
function outlinePath(ctx, fr, P, n = 18) {
  ctx.beginPath();
  for (let i = 0; i <= n; i++) { const t = i / n, w = profAt(P, t), p = fr.at(t, w[0]); if (i) ctx.lineTo(...p); else ctx.moveTo(...p); }
  const cap = (t, dirU) => {   // half-round end around the bone end
    const w = profAt(P, t), r = (w[0] + w[1]) / 2, c = fr.at(t, (w[0] - w[1]) / 2), u = fr.u, fv = fr.f;
    for (let k = 1; k < 10; k++) { const th = Math.PI * k / 10, s = dirU * Math.sin(th), co = Math.cos(th) * (dirU > 0 ? 1 : -1);
      ctx.lineTo(c[0] + (fv[0] * co + u[0] * s * 0.75) * r, c[1] + (fv[1] * co + u[1] * s * 0.75) * r); }
  };
  cap(1, 1);
  for (let i = n; i >= 0; i--) { const t = i / n, w = profAt(P, t); ctx.lineTo(...fr.at(t, -w[1])); }
  cap(0, -1);
  ctx.closePath();
}
function shadeFill(ctx, fr, w, pal) {   // gradient across the limb, lit side toward the upper left
  const m = fr.at(0.5, 0), lit = fr.f[0] * LIGHT[0] + fr.f[1] * LIGHT[1] > 0 ? 1 : -1;
  const p0 = [m[0] - fr.f[0] * w * lit, m[1] - fr.f[1] * w * lit], p1 = [m[0] + fr.f[0] * w * lit, m[1] + fr.f[1] * w * lit];
  const g = ctx.createLinearGradient(p0[0], p0[1], p1[0], p1[1]);
  g.addColorStop(0, pal.shade); g.addColorStop(0.45, pal.base); g.addColorStop(0.8, lighten(pal.base, 0.3)); g.addColorStop(1, pal.base);
  return g;
}
function jointCap(ctx, p, r, pal) {
  const g = ctx.createRadialGradient(p[0] - r * 0.3, p[1] - r * 0.35, r * 0.1, p[0], p[1], r);
  g.addColorStop(0, lighten(pal.base, 0.25)); g.addColorStop(1, pal.shade);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.283); ctx.fill();
}
// muscles per bone: side +1 front / -1 back, t0..t1 along the bone, inner = how deep toward the bone (fraction of width)
const MUSC = {
  thigh: [{ id: 'quad', side: 1, t0: 0.06, t1: 0.94, inner: 0.0 }, { id: 'hamstring', side: -1, t0: 0.1, t1: 0.9, inner: 0.0 }, { id: 'hipFlexor', side: 1, t0: 0.0, t1: 0.36, inner: 0.3, only: true }],
  shin: [{ id: 'calf', side: -1, t0: 0.04, t1: 0.64, inner: 0.0 }, { id: 'shinFront', side: 1, t0: 0.08, t1: 0.74, inner: 0.15 }],
  torso: [{ id: 'glute', side: -1, t0: 0.0, t1: 0.26, inner: 0.05 }, { id: 'lowerBack', side: -1, t0: 0.24, t1: 0.54, inner: 0.35 }, { id: 'lats', side: -1, t0: 0.5, t1: 0.86, inner: 0.15 },
    { id: 'abs', side: 1, t0: 0.2, t1: 0.62, inner: 0.3 }, { id: 'chest', side: 1, t0: 0.64, t1: 0.93, inner: 0.1 }, { id: 'hipFlexor', side: 1, t0: 0.0, t1: 0.24, inner: 0.45, only: true }],
  upper: [{ id: 'deltoid', side: 1, t0: 0.0, t1: 0.36, inner: -0.9 }, { id: 'biceps', side: 1, t0: 0.34, t1: 0.9, inner: 0.0 }, { id: 'triceps', side: -1, t0: 0.28, t1: 0.9, inner: 0.0 }],
  fore: [{ id: 'forearm', side: 1, t0: 0.04, t1: 0.64, inner: -0.5 }],
  neck: [{ id: 'neck', side: 1, t0: 0.0, t1: 1.0, inner: 0.0, only: true }],   // back of the neck (neck frame: +1 = back)
};
MUSC.torso.push({ id: 'neck', side: -1, t0: 0.86, t1: 1.0, inner: 0.25, only: true });   // upper trapezius
function musclePath(ctx, fr, P, m, n = 12) {
  const pts = (k) => { const arr = []; for (let i = 0; i <= n; i++) { const t = lerp(m.t0, m.t1, i / n), w = profAt(P, t), ws = m.side > 0 ? w[0] : w[1], wo = m.side > 0 ? w[1] : w[0];
    const dout = m.side * (ws - 3), din = m.inner >= 0 ? m.side * ws * m.inner : -m.side * wo * -m.inner, mid = (dout + din) / 2;
    const bb = Math.pow(Math.sin(Math.PI * i / n), 0.55), d = k === 'out' ? mid + (dout - mid) * bb : mid + (din - mid) * bb * 0.9;
    arr.push(fr.at(t, d)); } return arr; };
  const o = pts('out'), inn = pts('in').reverse();
  ctx.beginPath(); ctx.moveTo(...o[0]); o.forEach(p => ctx.lineTo(...p)); inn.forEach(p => ctx.lineTo(...p)); ctx.closePath();
  return { o, inn: inn.reverse() };
}
const RED = { fill0: '#FF5A4E', fill1: '#D3122A', edge: '#7A0A14', fiber: 'rgba(255,190,180,0.55)' };
function drawMuscle(ctx, fr, P, m, pal, target, f) {
  const geo = musclePath(ctx, fr, P, m);
  if (target) {
    const c = fr.at((m.t0 + m.t1) / 2, 0), g = ctx.createRadialGradient(c[0], c[1], 4, c[0], c[1], 70);
    g.addColorStop(0, RED.fill0); g.addColorStop(1, RED.fill1); ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.25 * Math.sin(f / 4); ctx.shadowColor = '#FF2A2A'; ctx.shadowBlur = 36; ctx.fillStyle = '#FF3030'; ctx.fill();
    const rg = ctx.createRadialGradient(c[0], c[1], 10, c[0], c[1], 120); rg.addColorStop(0, 'rgba(255,40,40,0.45)'); rg.addColorStop(1, 'rgba(255,40,40,0)');
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(f / 4); ctx.shadowBlur = 0; ctx.fillStyle = rg; ctx.fillRect(c[0] - 120, c[1] - 120, 240, 240); ctx.restore();
    musclePath(ctx, fr, P, m);
    ctx.strokeStyle = RED.edge; ctx.lineWidth = 2; ctx.stroke();
  } else {
    const c = fr.at((m.t0 + m.t1) / 2, 0), lit = fr.f[0] * LIGHT[0] + fr.f[1] * LIGHT[1] > 0 ? m.side : -m.side;
    const g = ctx.createLinearGradient(c[0] - fr.f[0] * 30 * lit, c[1] - fr.f[1] * 30 * lit, c[0] + fr.f[0] * 30 * lit, c[1] + fr.f[1] * 30 * lit);
    g.addColorStop(0, X.mix(pal.muscle, pal.shade, 0.35)); g.addColorStop(1, lighten(pal.muscle, 0.25));
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = pal.edge; ctx.lineWidth = 1.2; ctx.stroke();
  }
  // fibres
  ctx.strokeStyle = target ? RED.fiber : pal.fiber; ctx.lineWidth = target ? 1.8 : 1;
  (target ? [0.3, 0.55, 0.8] : [0.5]).forEach(k => { ctx.beginPath(); geo.o.forEach((p, i) => { const q = geo.inn[i], x = lerp(q[0], p[0], k), y = lerp(q[1], p[1], k); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); });
  return geo;
}
function strainMarks(ctx, fr, P, m, f) {     // little red zigzags pulsing outward from a stretched muscle
  const t = (m.t0 + m.t1) / 2, w = profAt(P, t), ws = m.side > 0 ? w[0] : w[1];
  ctx.save(); ctx.strokeStyle = '#FF3B3B'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = '#FF3B3B'; ctx.shadowBlur = 16;
  [-0.32, 0, 0.32].forEach((dt, j) => {
    const ph = ((f / 22) + j * 0.33) % 1, a = 1 - ph, base = fr.at(t + dt * (m.t1 - m.t0), m.side * (ws + 14 + ph * 26));
    const n = [fr.f[0] * m.side, fr.f[1] * m.side], u = fr.u;
    ctx.globalAlpha = a; ctx.beginPath();
    for (let i = 0; i <= 5; i++) { const s = i * 9, z = (i % 2 ? 8 : -8); ctx.lineTo(base[0] + n[0] * s + u[0] * z, base[1] + n[1] * s + u[1] * z); }
    ctx.stroke();
  });
  ctx.restore();
}
function headFrame(sk) {
  let up = norm(sub(sk.head, sk.neck));
  if (sk.chin) { const c = rad(sk.chin); up = [up[0] * Math.cos(c) - up[1] * Math.sin(c), up[0] * Math.sin(c) + up[1] * Math.cos(c)]; }   // chin: nod the face (+ down) without moving the head
  let fw = [-up[1], up[0]]; if (fw[0] < 0) fw = [up[1], -up[0]];
  const dn = [-up[0], -up[1]], c = sk.head, K = 0.86;
  return { up, c, P: (x, y) => [c[0] + (fw[0] * x + dn[0] * y) * K, c[1] + (fw[1] * x + dn[1] * y) * K] };
}
function headPath(ctx, sk) {
  const { P } = headFrame(sk), q = (cx, cy, x, y) => { const a = P(cx, cy), b = P(x, y); ctx.quadraticCurveTo(a[0], a[1], b[0], b[1]); };
  ctx.beginPath(); ctx.moveTo(...P(-6, -52));
  q(-54, -50, -50, -6); q(-48, 26, -24, 42); ctx.lineTo(...P(14, 56)); q(38, 60, 44, 44); ctx.lineTo(...P(46, 35)); ctx.lineTo(...P(43, 29));
  ctx.lineTo(...P(47, 22)); ctx.lineTo(...P(47, 14)); ctx.lineTo(...P(58, 8)); ctx.lineTo(...P(46, -8)); q(47, -22, 40, -32); q(26, -56, -6, -52); ctx.closePath();
}
function headFill(ctx, sk, pal) { const c = sk.head, g = ctx.createRadialGradient(c[0] - 14, c[1] - 18, 6, c[0], c[1], 58); g.addColorStop(0, lighten(pal.base, 0.6)); g.addColorStop(0.6, pal.base); g.addColorStop(1, pal.shade); return g; }
function headDetails(ctx, sk, pal) {
  const { up, P } = headFrame(sk);
  const e = P(-8, 4); ctx.fillStyle = X.mix(pal.shade, pal.base, 0.3); ctx.beginPath(); ctx.ellipse(e[0], e[1], 8, 12, Math.atan2(up[1], up[0]) + Math.PI / 2, 0, 6.283); ctx.fill();
  ctx.strokeStyle = pal.edge; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...P(28, -12)); ctx.lineTo(...P(42, -11)); ctx.stroke();
}
function footPath(ctx, g) {
  const u = norm(sub(g.toe, g.ankle)), n = [-u[1], u[0]], a = g.ankle, P = (x, y) => [a[0] + u[0] * x + n[0] * y, a[1] + u[1] * x + n[1] * y];
  const pts = [[-18, 2], [-16, 20], [6, 24], [56, 22], [70, 14], [62, 4], [22, -10], [2, -15], [-14, -10]];
  ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...P(...p)) : ctx.moveTo(...P(...p)))); ctx.closePath();
}
function handPath(ctx, a) {
  const u = norm(sub(a.wrist, a.elbow)), n = [-u[1], u[0]], c = add(a.wrist, u, 16), ang = Math.atan2(u[1], u[0]);
  ctx.beginPath(); ctx.ellipse(c[0], c[1], 24, 14, ang, 0, 6.283);
  const th = add(add(a.wrist, u, 6), n, 12); ctx.moveTo(th[0] + 11, th[1]); ctx.ellipse(th[0], th[1], 11, 6, ang + 0.6, 0, 6.283);
}
// target spec: {muscle:'hipFlexor', side:'near'|'far'} (side only for limbs), or a list of them
function isTarget(fc, id, side) {
  if (!fc) return false;
  const list = Array.isArray(fc) ? fc : [fc];
  return list.some(x => x.muscle === id && (!x.side || !side || x.side === side));
}
function drawFigure(ctx, sk, fc = null, f = 0, opts = {}) {
  const marks = [];
  // each group: a stroke pass (outline of the union), a fill pass, then muscles – so joints blend without seams
  const group = (items) => {
    items.forEach(it => { it.path(); ctx.strokeStyle = it.pal.edge; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke(); });
    items.forEach(it => { it.path(); ctx.fillStyle = it.fill(); ctx.fill(); });
    if (!opts.plain) items.forEach(it => it.muscles && it.muscles());
  };
  const boneItem = (a, b, P, pal, kind, side, sgn = 1) => {
    const fr = frame(a, b, sgn), w = profAt(P, 0.5);
    return { pal, path: () => outlinePath(ctx, fr, P), fill: () => shadeFill(ctx, fr, Math.max(w[0], w[1]), pal),
      muscles: () => (MUSC[kind] || []).forEach(m => { const tg = isTarget(fc, m.id, side); if (m.only && !tg) return; drawMuscle(ctx, fr, P, m, pal, tg, f); if (tg) marks.push([fr, P, m]); }) };
  };
  const shapeItem = (pal, pathFn, fillFn) => ({ pal, path: pathFn, fill: fillFn });
  const legItems = side => { const g = sk.legs[side], pal = SKIN[side];
    return [boneItem(g.knee, g.ankle, PROF.shin, pal, 'shin', side), shapeItem(pal, () => footPath(ctx, g), () => pal.base), boneItem(g.hip, g.knee, PROF.thigh, pal, 'thigh', side)]; };
  const armItems = side => { const a = sk.arms[side], pal = SKIN[side];
    return [boneItem(a.elbow, a.wrist, PROF.fore, pal, 'fore', side), shapeItem(pal, () => handPath(ctx, a), () => pal.base), boneItem(a.shoulder, a.elbow, PROF.upper, pal, 'upper', side)]; };
  group(armItems('far'));
  group(legItems('far'));
  // torso along the spine curve (front = belly/chest side), pelvis mass, neck, head
  const tp = torsoPath(sk, 20), tf = curveFrame(tp, -1), pal = SKIN.near;
  const hn = norm(sub(sk.head, sk.neck)), nf = frame(add(sk.neck, hn, -6), add(sk.neck, hn, 36), 1);
  group([
    { pal, path: () => outlinePath(ctx, nf, PROF.neck), fill: () => pal.base,
      muscles: () => MUSC.neck.forEach(m => { const tg = isTarget(fc, m.id, null); if (m.only && !tg) return; drawMuscle(ctx, nf, PROF.neck, m, pal, tg, f); if (tg) marks.push([nf, PROF.neck, m]); }) },
    { pal, path: () => outlinePath(ctx, tf, PROF.torso, 24), fill: () => shadeFill(ctx, tf, 56, pal),
      muscles: () => MUSC.torso.forEach(m => { const tg = isTarget(fc, m.id, null); if (m.only && !tg) return; drawMuscle(ctx, tf, PROF.torso, m, pal, tg, f); if (tg) marks.push([tf, PROF.torso, m]); }) },
    shapeItem(pal, () => headPath(ctx, sk), () => headFill(ctx, sk, pal)),
  ]);
  if (!opts.plain) headDetails(ctx, sk, pal);
  group([shapeItem(pal, () => { ctx.beginPath(); const c = add(sk.hip, sk.back, 6); ctx.ellipse(c[0], c[1], 40, 44, 0, 0, 6.283); }, () => pal.base), ...legItems('near')]);
  group(armItems('near'));
  if (!opts.plain) marks.forEach(([fr, P, m]) => strainMarks(ctx, fr, P, m, f));
}
function torsoPath(sk, n = 14) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([(1 - t) * (1 - t) * sk.hip[0] + 2 * (1 - t) * t * sk.ctrl[0] + t * t * sk.neck[0], (1 - t) * (1 - t) * sk.hip[1] + 2 * (1 - t) * t * sk.ctrl[1] + t * t * sk.neck[1]]); } return pts; }

// cue anchors
function jointAt(sk, at) {
  const back = sk.back;
  switch (at) {
    case 'glute': return add(add(sk.hip, back, 52), [0, 10]);
    case 'hip': return sk.hip;
    case 'hipFront': return add(sk.hip, back, -40);
    case 'lowerBack': return add(lerpP(sk.hip, sk.neck, 0.3), back, 46);
    case 'upperBack': return add(lerpP(sk.hip, sk.neck, 0.8), back, 50);
    case 'chest': return add(lerpP(sk.hip, sk.neck, 0.78), back, -52);
    case 'knee': return sk.legs.near.knee;
    case 'frontKnee': return sk.legs.far.knee;
    case 'ankle': return sk.legs.near.ankle;
    case 'hand': return sk.arms.near.wrist;
    case 'elbow': return sk.arms.near.elbow;
    case 'frontAnkle': return sk.legs.far.ankle;
    case 'shoulder': return sk.shoulder;
    case 'head': return sk.head;
    default: return Array.isArray(at) ? P(at) : sk.hip;
  }
}

// ---------------------------------------------------------------- scene pieces
function background(ctx, f) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0A1E28'); g.addColorStop(0.55, '#0D2B33'); g.addColorStop(1, '#06141A');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = ctx.createRadialGradient(540, 760, 40, 540, 800, 760); r.addColorStop(0, 'rgba(92,255,210,0.16)'); r.addColorStop(1, 'rgba(92,255,210,0)');
  ctx.fillStyle = r; ctx.fillRect(0, 0, W, H);
  // slow light rays
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const a = -1.2 + i * 0.32 + Math.sin(f / 70 + i) * 0.05, x = 200 + i * 230;
    const lg = ctx.createLinearGradient(x, 0, x + Math.cos(a) * 900, Math.sin(-a) * 900);
    lg.addColorStop(0, 'rgba(160,255,230,0.05)'); lg.addColorStop(1, 'rgba(160,255,230,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x - 40, -10); ctx.lineTo(x + 60, -10); ctx.lineTo(x + 320, 1200); ctx.lineTo(x + 140, 1200); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function floorAndMat(ctx, sk) {
  // floor line glow
  const fg = ctx.createLinearGradient(0, FLOOR, 0, FLOOR + 240); fg.addColorStop(0, 'rgba(92,255,210,0.10)'); fg.addColorStop(1, 'rgba(92,255,210,0)');
  ctx.fillStyle = fg; ctx.fillRect(0, FLOOR, W, 240);
  // mat
  ctx.save(); ctx.fillStyle = '#10343A'; L.roundRect(ctx, 110, FLOOR - 4, 860, 30, 15); ctx.fill();
  ctx.fillStyle = 'rgba(92,255,210,0.55)'; L.roundRect(ctx, 110, FLOOR - 4, 860, 5, 3); ctx.fill(); ctx.restore();
  // contact shadow under the figure
  const xs = [sk.legs.near.toe[0], sk.legs.near.heel[0], sk.legs.far.toe[0], sk.legs.far.heel[0], sk.hip[0], sk.arms.near.wrist[0]];
  const x0 = Math.min(...xs) - 30, x1 = Math.max(...xs) + 30;
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.filter = 'blur(14px)'; ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, FLOOR + 6, (x1 - x0) / 2, 16, 0, 0, 6.283); ctx.fill(); ctx.restore();
}
function stool(ctx, a, dx = 0) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#29505A'; ctx.strokeStyle = 'rgba(92,255,210,0.35)'; ctx.lineWidth = 3;
  const x0 = CX - 175 + dx, top = FLOOR - 205;
  L.roundRect(ctx, x0, top, 190, 30, 10); ctx.fill(); ctx.stroke();
  ctx.fillRect(x0 + 18, top + 30, 18, 175); ctx.fillRect(x0 + 154, top + 30, 18, 175);
  ctx.restore();
}
// door frame post (x = centre dx), wall (x = face dx, wall extends to the left), desk (x0..x1 dx, h = top height)
function propsExtra(ctx, pr, a) {
  if (!pr) return;
  ctx.save();
  if (pr.door && a.door > 0) {
    ctx.globalAlpha = a.door; const x = CX + pr.door.x;
    const g = ctx.createLinearGradient(x - 22, 0, x + 22, 0); g.addColorStop(0, '#1E434B'); g.addColorStop(0.5, '#2E5C66'); g.addColorStop(1, '#1E434B');
    ctx.fillStyle = g; L.roundRect(ctx, x - 22, FLOOR - 1000, 44, 1000, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(92,255,210,0.35)'; ctx.lineWidth = 3; ctx.stroke();
  }
  if (pr.wall && a.wall > 0) {
    ctx.globalAlpha = a.wall; const x = CX + pr.wall.x, r = pr.wall.side === 'right', x2 = r ? x + 120 : x - 120;
    const g = ctx.createLinearGradient(x2, 0, x, 0); g.addColorStop(0, 'rgba(30,67,75,0)'); g.addColorStop(1, '#25505A');
    ctx.fillStyle = g; ctx.fillRect(Math.min(x, x2), FLOOR - 1100, 120, 1100);
    ctx.fillStyle = 'rgba(92,255,210,0.45)'; ctx.fillRect(x - 1, FLOOR - 1100, 4, 1100);
  }
  if (pr.desk && a.desk > 0) {
    ctx.globalAlpha = a.desk; const d = pr.desk, x0 = CX + d.x0, x1 = CX + d.x1, top = FLOOR - d.h;
    ctx.fillStyle = '#29505A'; ctx.strokeStyle = 'rgba(92,255,210,0.35)'; ctx.lineWidth = 3;
    L.roundRect(ctx, x0, top, x1 - x0, 26, 8); ctx.fill(); ctx.stroke();
    ctx.fillRect(x1 - 40, top + 26, 18, d.h - 26);
  }
  ctx.restore();
}
function cuePill(ctx, sk, cue, f, s0, accent, T = p => p) {
  const t = easeOutBack(clamp((f - s0) / 9)), a = clamp((f - s0) / 5);
  if (a <= 0) return;
  const j = T(jointAt(sk, cue.at)), right = cue.side ? cue.side === 'right' : j[0] < 540, px = cue.x || (right ? 770 : 310), py = cue.y || clamp(j[1] - 170 + (cue.dy || 0), 470, 1000);
  ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.setLineDash([2, 10]); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(px + (right ? -150 : 150) * 0.6, py + 20); ctx.lineTo(j[0], j[1]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = 20; ctx.beginPath(); ctx.arc(j[0], j[1], 10, 0, 6.283); ctx.fill();
  ctx.translate(px, py); ctx.scale(t, t);
  ctx.font = '38px IDBlack'; const tw = ctx.measureText(cue.text).width, w = tw + 120;
  ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(6,16,22,0.92)'; L.roundRect(ctx, -w / 2, -38, w, 76, 38); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(-w / 2 + 38, 0, 26, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#06141A'; ctx.font = '34px IDBlack'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(cue.n), -w / 2 + 38, 2);
  ctx.fillStyle = '#fff'; ctx.font = '38px IDBlack'; ctx.textAlign = 'left'; ctx.fillText(cue.text, -w / 2 + 76, 2);
  ctx.restore();
}
function verdictBadge(ctx, v, f, s0) {
  const t = easeOutBack(clamp((f - s0) / 8)), a = clamp((f - s0) / 4); if (a <= 0) return;
  const kind = typeof v === 'object' ? v.kind : v, good = kind === 'good', c = good ? ACC.green : ACC.red;
  const x = (typeof v === 'object' && v.x) || 860, y = (typeof v === 'object' && v.y) || 560;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(t, t);
  ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 40; ctx.beginPath(); ctx.arc(0, 0, 84, 0, 6.283); ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = 20; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  if (good) { ctx.moveTo(-36, 2); ctx.lineTo(-10, 28); ctx.lineTo(38, -26); } else { ctx.moveTo(-30, -30); ctx.lineTo(30, 30); ctx.moveTo(30, -30); ctx.lineTo(-30, 30); }
  ctx.stroke(); ctx.restore();
}
function timerRing(ctx, tm, f, b, accent) {
  const t = clamp((f - b.s) / Math.max(8, b.next - b.s - 4)), a = clamp((f - b.s) / 5); if (a <= 0) return;
  const x = tm.x || 840, y = tm.y || 570, R = 92, left = Math.ceil((1 - t) * tm.secs);
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(6,16,22,0.8)'; ctx.beginPath(); ctx.arc(x, y, R + 18, 0, 6.283); ctx.fill();
  ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.arc(x, y, R, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = 24; ctx.beginPath(); ctx.arc(x, y, R, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - t)); ctx.stroke();
  ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '72px IDBlack'; ctx.fillText(String(left), x, y - 6); ctx.font = '26px IDBlack'; ctx.fillStyle = accent; ctx.fillText('SEC', x, y + 44);
  if (tm.label) { ctx.font = '30px IDBlack'; ctx.fillStyle = '#fff'; ctx.fillText(tm.label, x, y + R + 50); }
  ctx.restore();
}
function arrow(ctx, ar, f, s0) {
  const t = easeInOut(clamp((f - s0) / 14)); if (t <= 0) return;
  const a = P(ar.from), b = P(ar.to), mid = add(lerpP(a, b, 0.5), [0, -70]), c = col(ar.color);
  const n = 24, pts = [];
  for (let i = 0; i <= n * t; i++) { const u = i / n; pts.push([(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * mid[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * mid[1] + u * u * b[1]]); }
  if (pts.length < 2) return;
  ctx.save(); ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.shadowColor = c; ctx.shadowBlur = 20;
  ctx.beginPath(); ctx.moveTo(...pts[0]); pts.slice(1).forEach(p => ctx.lineTo(...p)); ctx.stroke();
  const e = pts[pts.length - 1], d = norm(sub(e, pts[pts.length - 2])), nn = [-d[1], d[0]];
  ctx.beginPath(); ctx.moveTo(e[0] + d[0] * 26, e[1] + d[1] * 26); ctx.lineTo(e[0] + nn[0] * 20, e[1] + nn[1] * 20); ctx.lineTo(e[0] - nn[0] * 20, e[1] - nn[1] * 20); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- reel
function makeReel(scriptFile, timelineFile) {
  const script = JSON.parse(fs.readFileSync(scriptFile, 'utf8'));
  const tl = X.loadTimeline(timelineFile);
  const byId = Object.fromEntries((script.beats || []).map(b => [b.id, b]));
  tl.beats.forEach(b => { const sb = byId[b.id]; if (sb) { b.show = sb.show || {}; b.reveal = sb.reveal; b.sfx = sb.sfx; } else b.show = {}; });
  const accent = L.BRAND.accent || ACC.mint;
  const starts = tl.beats.slice(1).map(b => b.s);
  const last = tl.beats[tl.beats.length - 1];
  const loop = script.loop !== false;

  // per-beat state (pose persists, props persist, follow persists)
  const states = []; let prev = { pose: null, to: null, props: {}, follow: null };
  tl.beats.forEach(b => {
    const sh = b.show;
    const s = { beat: b, pose: sh.pose ? poseOf(sh.pose) : (prev.to || prev.pose), to: sh.to ? poseOf(sh.to) : null, reps: sh.reps || 0,
      hold: !!sh.hold, props: sh.props || prev.props, follow: sh.follow ? { ...sh.follow, s: b.s } : prev.follow,
      focus: sh.focus || null, cue: sh.cue || null, verdict: sh.verdict || null, timer: sh.timer || null, arrow: sh.arrow || null, big: sh.big || null, flash: !!sh.flash,
      zoom: sh.zoom || prev.zoom || script.zoom || 1.22 };
    if (!s.pose) throw new Error(`beat ${b.id}: no pose yet`);
    states.push(s); prev = s;
  });
  const stateAt = f => { let i = 0; tl.beats.forEach((b, j) => { if (f >= b.s - 2) i = j; }); return i; };

  function rawPose(si, f) {   // the pose a beat shows at frame f, before the morph-in from the previous beat
    const s = states[si], b = s.beat, t = clamp((f - b.s) / Math.max(1, b.next - b.s));
    let p = s.pose;
    if (s.to && s.reps) p = blend(s.pose, s.to, (1 - Math.cos(2 * Math.PI * s.reps * t)) / 2);
    else if (s.to) p = blend(s.pose, s.to, easeInOut(clamp((f - b.s) / Math.max(8, (b.e - b.s) * 0.8))));
    return p;
  }
  const endCache = {};
  function poseAt(si, f) {
    const s = states[si], b = s.beat;
    let p = rawPose(si, f);
    if (si > 0) {
      const pe = endCache[si - 1] || (endCache[si - 1] = poseAt(si - 1, states[si - 1].beat.next - 1));
      const m = easeInOut(clamp((f - b.s + 3) / 11));
      p = blend(pe, p, m);
    }
    if (s.hold || !s.to) {   // breathing: the figure is never a statue
      const br = Math.sin(f / 11) * 1.2;
      p = { ...p, torso: (p.torso || 0) + br * 0.6, head: (p.head || 0) + br };
    }
    return p;
  }

  const coverF = script.cover_at != null ? Math.round(script.cover_at * 30) : 0;
  function draw(ctx, f0) {
    const isCover = f0 === 0 && coverF > 0, f = isCover ? coverF : f0;
    const si = stateAt(f), s = states[si], b = s.beat;
    let pose = poseAt(si, f);
    const tail0 = last.e + 2;
    let loopT = 0;
    if (loop && f > tail0) { loopT = easeInOut(clamp((f - tail0) / Math.max(1, tl.frames - 1 - tail0))); pose = blend(pose, poseAt(0, coverF || 0), loopT); }
    const sk = solve(pose);

    background(ctx, f);
    // camera: push-in through each beat, beat kick, slow drift
    const len_ = Math.max(1, b.next - b.s), z0 = si > 0 ? states[si - 1].zoom : s.zoom, Z = lerp(z0, s.zoom, easeInOut(clamp((f - b.s + 3) / 14)));
    const k = Z * X.punch(f, starts, 0.03, 12) * (1.0 + 0.05 * easeOut(clamp((f - b.s) / len_)));
    const [dx, dy] = X.drift(f, 10);
    ctx.save(); ctx.translate(PIVOT[0] + dx, PIVOT[1] + dy); ctx.scale(k, k); ctx.translate(-PIVOT[0], -PIVOT[1]);
    const stoolOn = (s.props && s.props.stool) ? 1 : 0, stoolWas = si > 0 && states[si - 1].props && states[si - 1].props.stool ? 1 : 0;
    let stoolA = lerp(stoolWas, stoolOn, clamp((f - b.s + 2) / 8));
    if (loopT > 0 && states[0].props && states[0].props.stool) stoolA = Math.max(stoolA, loopT);
    floorAndMat(ctx, sk);
    const stSpec = (s.props && s.props.stool) || (si > 0 && states[si - 1].props && states[si - 1].props.stool) || (states[0].props && states[0].props.stool);
    stool(ctx, stoolA, stSpec && typeof stSpec === 'object' ? stSpec.x || 0 : 0);
    const pa = {}, prSpec = {};
    ['door', 'wall', 'desk'].forEach(key => {
      const on = s.props && s.props[key] ? 1 : 0, was = si > 0 && states[si - 1].props && states[si - 1].props[key] ? 1 : 0;
      pa[key] = lerp(was, on, clamp((f - b.s + 2) / 8));
      if (loopT > 0) pa[key] = states[0].props && states[0].props[key] ? Math.max(pa[key], loopT) : pa[key] * (1 - loopT);
      prSpec[key] = (s.props && s.props[key]) || (si > 0 && states[si - 1].props && states[si - 1].props[key]) || (states[0].props && states[0].props[key]);
    });
    propsExtra(ctx, prSpec, pa);
    ctx.save(); ctx.beginPath(); ctx.rect(0, FLOOR + 4, W, 400); ctx.clip();
    ctx.translate(0, 2 * FLOOR + 8); ctx.scale(1, -1); ctx.globalAlpha = 0.13; drawFigure(ctx, sk, null, f, { plain: true }); ctx.restore();
    const rf = ctx.createLinearGradient(0, FLOOR, 0, FLOOR + 230); rf.addColorStop(0, 'rgba(8,24,30,0)'); rf.addColorStop(1, 'rgba(8,24,30,1)');
    ctx.fillStyle = rf; ctx.fillRect(0, FLOOR + 4, W, 230); ctx.fillStyle = 'rgb(8,24,30)'; ctx.fillRect(0, FLOOR + 233, W, 1200);
    drawFigure(ctx, sk, isCover ? states[0].focus : s.focus, f);
    if (s.arrow && !isCover) arrow(ctx, s.arrow, f, b.s);
    ctx.restore();
    // screen-space overlays that point at the (zoomed) body
    const T = p => [PIVOT[0] + dx + (p[0] - PIVOT[0]) * k, PIVOT[1] + dy + (p[1] - PIVOT[1]) * k];
    if (s.cue && !isCover) cuePill(ctx, sk, s.cue, f, b.s, accent, T);

    if (s.verdict && !isCover) verdictBadge(ctx, s.verdict, f, b.s);
    if (s.timer && !isCover) timerRing(ctx, s.timer, f, b, accent);
    if (s.big) X.heroText(ctx, s.big.text, s.big.x || 540, s.big.y || 560, { size: s.big.size || 130, color: col(s.big.color || accent), pop: 0.6 + 0.4 * easeOutBack(clamp((f - b.s) / 7)), alpha: clamp((f - b.s) / 3), sweep: clamp((f - b.s - 5) / 16) });

    const g = ctx.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, 'rgba(4,10,14,0.92)'); g.addColorStop(1, 'rgba(4,10,14,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 420);
    L.watermark(ctx, 0.7);
    const collapse = Math.max(12, Math.min(tl.beats[0].e, 30));
    let titleF = f; if (loop && loopT > 0) titleF = Math.round(lerp(f, 0, loopT));
    X.titleCard(ctx, isCover || (loop && loopT > 0.5) ? 0 : titleF, { title: script.title, chip: script.chip, collapse });
    if (!isCover && !(loop && loopT > 0.6)) X.captions(ctx, f, tl, { accent });
    const fol = s.follow; if (!isCover && fol && !(loop && loopT > 0.5)) X.followChip(ctx, f, fol.s, { line: fol.line });
    X.vignette(ctx, 0.45);
    X.grain(ctx, f, 0.04);
    if (s.flash) X.flash(ctx, 0.5 * (1 - clamp((f - b.s) / 6)));
  }
  return { script, tl, frames: tl.frames, draw, states };
}

module.exports = { makeReel, solve, POSES, drawFigure, background, floorAndMat, stool, propsExtra };
