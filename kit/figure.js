// Mobility Minute: an animated mannequin demonstrates one mobility drill. Voice-first like engine.js:
// timing comes from the narration timeline, visuals from the script's per-beat "show".
//
// Script top level: name, module: "figure.js", brand {name, handle, accent, logo}, title, chip, cover_at, music, voice, speed
// Beat show keys:
//   pose: 'name' (figure_poses.js) | {…}      the pose for this beat (persists until changed; morphs in over ~10 frames)
//   to: 'name', reps: n                       move from pose to `to` once (no reps) or n times there and back
//   hold: true                                breathing hold (tiny chest/head motion)
//   focus: {seg:'nearThigh', from, to, color} | {at:'glute'|'hip'|…, color}   glowing target area
//   cue: {n, text, at}                        numbered cue pill with a leader line to a joint
//   verdict: 'good' | 'bad'                   big check / cross badge
//   timer: {secs, label}                      ring that counts the hold down (sped up)
//   arrow: {from:[dx,h], to:[dx,h], color}    curved motion arrow (dx from centre, h above the floor)
//   props: {stool:true}                       simple props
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
  return { hip, neck, ctrl, shoulder, head, legs, arms, td, back, lean };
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
const towardLight = n => (n[0] * -0.6 + n[1] * -0.8 < 0 ? [-n[0], -n[1]] : n);
// a tapered limb with rounded ends, shaded across its width (light from the upper left)
function limb(ctx, a, b, w0, w1, pal) {
  const d = norm(sub(b, a)), n = towardLight([-d[1], d[0]]);
  const an = Math.atan2(n[1], n[0]), side = Math.sign(n[0] * d[1] - n[1] * d[0]) || 1;
  ctx.beginPath();
  ctx.moveTo(a[0] + n[0] * w0 / 2, a[1] + n[1] * w0 / 2);
  ctx.lineTo(b[0] + n[0] * w1 / 2, b[1] + n[1] * w1 / 2);
  ctx.arc(b[0], b[1], w1 / 2, an, an + Math.PI, side < 0);
  ctx.lineTo(a[0] - n[0] * w0 / 2, a[1] - n[1] * w0 / 2);
  ctx.arc(a[0], a[1], w0 / 2, an + Math.PI, an + 2 * Math.PI, side < 0);
  ctx.closePath();
  const m = lerpP(a, b, 0.5), wm = Math.max(w0, w1) / 2;
  const g = ctx.createLinearGradient(m[0] - n[0] * wm, m[1] - n[1] * wm, m[0] + n[0] * wm, m[1] + n[1] * wm);
  g.addColorStop(0, pal.shade); g.addColorStop(0.5, pal.base); g.addColorStop(0.82, lighten(pal.base, 0.35)); g.addColorStop(1, pal.base);
  ctx.fillStyle = g; ctx.fill();
}
function torsoPath(sk, n = 14) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([(1 - t) * (1 - t) * sk.hip[0] + 2 * (1 - t) * t * sk.ctrl[0] + t * t * sk.neck[0], (1 - t) * (1 - t) * sk.hip[1] + 2 * (1 - t) * t * sk.ctrl[1] + t * t * sk.neck[1]]); } return pts; }
// torso as one shaped body: pelvis → waist → chest → shoulders, following the spine curve
const TORSO_W = t => (t < 0.35 ? lerp(108, 94, t / 0.35) : t < 0.8 ? lerp(94, 124, (t - 0.35) / 0.45) : lerp(124, 96, (t - 0.8) / 0.2));
function torso(ctx, sk, pal) {
  const n = 18, pts = torsoPath(sk, n), L1 = [], R1 = [];
  pts.forEach((p, i) => {
    const q = pts[Math.min(n, i + 1)], r = pts[Math.max(0, i - 1)], d = norm(sub(q, r)), nn = [-d[1], d[0]], w = TORSO_W(i / n) / 2;
    L1.push(add(p, nn, w)); R1.push(add(p, nn, -w));
  });
  ctx.beginPath(); ctx.moveTo(...L1[0]); L1.forEach(p => ctx.lineTo(...p));
  const top = pts[n], dt = norm(sub(pts[n], pts[n - 1])), at = Math.atan2(dt[1], dt[0]);
  ctx.arc(top[0], top[1], TORSO_W(1) / 2, at - Math.PI / 2, at + Math.PI / 2, false);
  for (let i = n; i >= 0; i--) ctx.lineTo(...R1[i]);
  const bot = pts[0], db = norm(sub(pts[0], pts[1])), ab = Math.atan2(db[1], db[0]);
  ctx.arc(bot[0], bot[1], TORSO_W(0) / 2, ab - Math.PI / 2, ab + Math.PI / 2, false);
  ctx.closePath();
  const m = pts[Math.round(n * 0.6)], dd = norm(sub(pts[n], pts[0])), nl = towardLight([-dd[1], dd[0]]);
  const g = ctx.createLinearGradient(m[0] - nl[0] * 64, m[1] - nl[1] * 64, m[0] + nl[0] * 64, m[1] + nl[1] * 64);
  g.addColorStop(0, pal.shade); g.addColorStop(0.5, pal.base); g.addColorStop(0.85, lighten(pal.base, 0.4)); g.addColorStop(1, pal.base);
  ctx.fillStyle = g; ctx.fill();
}
function drawFigure(ctx, sk) {
  const parts = (side, pal) => {
    const g = sk.legs[side], a = sk.arms[side];
    return {
      leg: () => { limb(ctx, g.hip, g.knee, 70, 50, pal); limb(ctx, g.knee, g.ankle, 50, 34, pal); limb(ctx, g.heel, g.toe, 32, 24, pal); },
      arm: () => { limb(ctx, a.shoulder, a.elbow, 44, 34, pal); limb(ctx, a.elbow, a.wrist, 34, 26, pal);
        const hg = ctx.createRadialGradient(a.wrist[0] - 5, a.wrist[1] - 5, 2, a.wrist[0], a.wrist[1], 20); hg.addColorStop(0, lighten(pal.base, 0.3)); hg.addColorStop(1, pal.shade);
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(a.wrist[0], a.wrist[1], 19, 0, 6.283); ctx.fill(); },
    };
  };
  const far = parts('far', FAR), near = parts('near', NEAR);
  far.arm(); far.leg();
  torso(ctx, sk, NEAR);
  limb(ctx, sk.neck, add(sk.neck, norm(sub(sk.head, sk.neck)), 30), 40, 36, NEAR);
  const hg = ctx.createRadialGradient(sk.head[0] - 16, sk.head[1] - 18, 6, sk.head[0], sk.head[1], SEG.head + 2);
  hg.addColorStop(0, '#FFFFFF'); hg.addColorStop(0.65, NEAR.base); hg.addColorStop(1, NEAR.shade);
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(sk.head[0], sk.head[1], SEG.head + 2, 0, 6.283); ctx.fill();
  // nose bump shows which way the figure faces
  const hd = norm(sub(sk.head, sk.neck)), fwd = [-hd[1], hd[0]][0] > 0 ? [-hd[1], hd[0]] : [hd[1], -hd[0]];
  ctx.fillStyle = NEAR.base; ctx.beginPath(); ctx.arc(sk.head[0] + fwd[0] * 42, sk.head[1] + fwd[1] * 42 + 4, 10, 0, 6.283); ctx.fill();
  near.leg(); near.arm();
}

// glowing target area
function focusPts(sk, fc) {
  const segs = {
    nearThigh: [sk.legs.near.hip, sk.legs.near.knee], farThigh: [sk.legs.far.hip, sk.legs.far.knee],
    nearShin: [sk.legs.near.knee, sk.legs.near.ankle], farShin: [sk.legs.far.knee, sk.legs.far.ankle],
    nearUpper: [sk.arms.near.shoulder, sk.arms.near.elbow], farUpper: [sk.arms.far.shoulder, sk.arms.far.elbow],
  };
  if (fc.seg === 'torso') { const tp = torsoPath(sk, 20), i0 = Math.round((fc.from || 0) * 20), i1 = Math.round((fc.to == null ? 1 : fc.to) * 20); return tp.slice(i0, i1 + 1).map(p => add(p, sk.back, 34)); }
  if (segs[fc.seg]) { const [a, b] = segs[fc.seg]; return [lerpP(a, b, fc.from || 0), lerpP(a, b, fc.to == null ? 1 : fc.to)]; }
  const c = jointAt(sk, fc.at);
  return [c, c];
}
function jointAt(sk, at) {
  switch (at) {
    case 'glute': return add(add(sk.hip, sk.back, 52), [0, 10]);
    case 'hip': return sk.hip;
    case 'lowerBack': return add(lerpP(sk.hip, sk.neck, 0.25), sk.back, 50);
    case 'upperBack': return add(lerpP(sk.hip, sk.neck, 0.8), sk.back, 50);
    case 'chest': return add(lerpP(sk.hip, sk.neck, 0.75), sk.back, -50);
    case 'knee': return sk.legs.near.knee;
    case 'frontKnee': return sk.legs.far.knee;
    case 'ankle': return sk.legs.near.ankle;
    case 'hand': return sk.arms.near.wrist;
    case 'shoulder': return sk.shoulder;
    case 'head': return sk.head;
    default: return Array.isArray(at) ? P(at) : sk.hip;
  }
}
function drawFocus(ctx, sk, fc, f, a) {
  const c = col(fc.color), pts = focusPts(sk, fc), pulse = 0.75 + 0.25 * Math.sin(f / 5);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * pulse;
  ctx.strokeStyle = c; ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 40; ctx.lineCap = 'round';
  if (len(sub(pts[0], pts[pts.length - 1])) < 2) { ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], 46, 0, 6.283); ctx.fill(); }
  else { ctx.lineWidth = 58; ctx.beginPath(); ctx.moveTo(...pts[0]); pts.slice(1).forEach(p => ctx.lineTo(...p)); ctx.stroke();
    ctx.lineWidth = 26; ctx.strokeStyle = X.mix(c, '#ffffff', 0.5); ctx.stroke(); }
  ctx.restore();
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
function stool(ctx, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#29505A'; ctx.strokeStyle = 'rgba(92,255,210,0.35)'; ctx.lineWidth = 3;
  const x0 = CX - 175, top = FLOOR - 205;
  L.roundRect(ctx, x0, top, 190, 30, 10); ctx.fill(); ctx.stroke();
  ctx.fillRect(x0 + 18, top + 30, 18, 175); ctx.fillRect(x0 + 154, top + 30, 18, 175);
  ctx.restore();
}
function cuePill(ctx, sk, cue, f, s0, accent, T = p => p) {
  const t = easeOutBack(clamp((f - s0) / 9)), a = clamp((f - s0) / 5);
  if (a <= 0) return;
  const j = T(jointAt(sk, cue.at)), right = j[0] < 540, px = right ? 770 : 310, py = clamp(j[1] - 170, 470, 1000);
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
function verdictBadge(ctx, kind, f, s0) {
  const t = easeOutBack(clamp((f - s0) / 8)), a = clamp((f - s0) / 4); if (a <= 0) return;
  const good = kind === 'good', c = good ? ACC.green : ACC.red, x = 860, y = 560;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(t, t);
  ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 40; ctx.beginPath(); ctx.arc(0, 0, 84, 0, 6.283); ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = 20; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  if (good) { ctx.moveTo(-36, 2); ctx.lineTo(-10, 28); ctx.lineTo(38, -26); } else { ctx.moveTo(-30, -30); ctx.lineTo(30, 30); ctx.moveTo(30, -30); ctx.lineTo(-30, 30); }
  ctx.stroke(); ctx.restore();
}
function timerRing(ctx, tm, f, b, accent) {
  const t = clamp((f - b.s) / Math.max(8, b.next - b.s - 4)), a = clamp((f - b.s) / 5); if (a <= 0) return;
  const x = 840, y = 570, R = 92, left = Math.ceil((1 - t) * tm.secs);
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
    stool(ctx, stoolA);
    ctx.save(); ctx.beginPath(); ctx.rect(0, FLOOR + 4, W, 400); ctx.clip();
    ctx.translate(0, 2 * FLOOR + 8); ctx.scale(1, -1); ctx.globalAlpha = 0.13; drawFigure(ctx, sk); ctx.restore();
    const rf = ctx.createLinearGradient(0, FLOOR, 0, FLOOR + 230); rf.addColorStop(0, 'rgba(8,24,30,0)'); rf.addColorStop(1, 'rgba(8,24,30,1)');
    ctx.fillStyle = rf; ctx.fillRect(0, FLOOR + 4, W, 230); ctx.fillStyle = 'rgb(8,24,30)'; ctx.fillRect(0, FLOOR + 233, W, 1200);
    if (s.focus && !isCover) drawFocus(ctx, sk, s.focus, f, clamp((f - b.s) / 6));
    drawFigure(ctx, sk);
    if (s.focus) drawFocus(ctx, sk, { ...s.focus }, f, 0.55 * clamp((f - b.s) / 6) * (isCover ? 0 : 1));
    if (isCover && states[0].focus) drawFocus(ctx, sk, states[0].focus, f, 0.8);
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

module.exports = { makeReel, solve, POSES };
