// Mobility Minute 3D rig (Node). Poses are written in centimetres, side view: x = forward, h = height above the floor, z = toward the viewer.
// near = the side facing the camera (z > 0), far = the other side. solve(pose) → canonical pose, blend(a, b, t), joints(canonical) → bones for body.js.
const D = Math.PI / 180;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return mul(a, 1 / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp = (a, b, t) => a + (b - a) * t, lerpV = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const rot = (v, ax, a) => { const c = Math.cos(a), s = Math.sin(a), k = dot(ax, v) * (1 - c), q = cross(ax, v); return [v[0] * c + q[0] * s + ax[0] * k, v[1] * c + q[1] * s + ax[1] * k, v[2] * c + q[2] * s + ax[2] * k]; };
function slerp(a, b, t) { const la = len(a), lb = len(b), u = norm(a), v = norm(b), d = clamp(dot(u, v), -1, 1), th = Math.acos(d); let w;
  if (th < 1e-3) w = norm(lerpV(u, v, t)); else if (th > Math.PI - 1e-2) { const m = norm(add([1, 0, 0], u, -u[0])); w = t < 0.5 ? slerp(u, m, t * 2) : slerp(m, v, t * 2 - 1); } else { const s = Math.sin(th); w = add(mul(u, Math.sin((1 - t) * th) / s), v, Math.sin(t * th) / s); }
  return mul(w, lerp(la, lb, t)); }

const SEG = { thigh: 44, shin: 42, spine: 52, upper: 31, fore: 26, hipW: 9, shW: 18.6, ankleH: 8, ball: 13 };
const SIDES = { near: 1, far: -1 };
const BASE = { ...SEG, out: 7, el: 12 }; Object.assign(SEG, BASE); const configure = o => Object.assign(SEG, BASE, o || {});   // body proportions per character
const sag = a => [Math.sin(a * D), -Math.cos(a * D), 0];    // 0 = down, 90 = forward, 180 = up, -90 = back
const footDir = t => [Math.cos(t * D), Math.sin(t * D), 0]; // 0 = flat, negative = toes down (heel up), -175 = lying on the instep, positive = toes up

// spine: arc of constant curvature. torso = lean of the chord (+ forward), flex = rounding (+) / arching (-), side, twist in degrees
function spine(c) {
  const n = 12, pts = [], fr = []; let a = c.torso - c.flex / 2;
  let u = [Math.sin(a * D), Math.cos(a * D), 0], f = [Math.cos(a * D), -Math.sin(a * D), 0], r = [0, 0, 1], p = c.pelvis.slice();
  if (c.roll) { const w = c.roll * D; [f, r] = [rot(f, u, w), rot(r, u, w)]; }      // lying on the side (roll: -90 with the head at -x = chest towards the viewer, near side on the floor)
  const pel = { o: p.slice(), f, u, r };
  for (let i = 0; i <= n; i++) {
    pts.push(p); fr.push({ f, u, r }); if (i === n) break;
    const k = c.flex / n * D, s = c.side / n * D, w = c.twist / n * D;
    [f, u] = [rot(f, r, -k), rot(u, r, -k)]; if (s) [r, u] = [rot(r, f, s), rot(u, f, s)]; if (w) [f, r] = [rot(f, u, w), rot(r, u, w)];
    p = add(p, u, SEG.spine / n);
  }
  const at = q => { const x = clamp(q) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i; return { o: lerpV(pts[i], pts[i + 1], t), f: norm(lerpV(fr[i].f, fr[i + 1].f, t)), u: norm(lerpV(fr[i].u, fr[i + 1].u, t)), r: norm(lerpV(fr[i].r, fr[i + 1].r, t)) }; };
  return { pel, at };
}
const shoulderOf = (sp, s, c) => { const q = sp.at(0.85); return add(add(add(q.o, q.r, s * SEG.shW), q.f, (c.protract || 0) - 0.5), q.u, c.shrug || 0); };
function ankleOf(L) { // planted foot: rotates around the ball of the foot, so it never slides when the heel lifts
  const [x, z] = L.plant, r = L.raise || 0, y = (L.yaw || 0) * D, fw = [Math.cos(y), 0, Math.sin(y)], v = [-SEG.ball * Math.cos(r * D) + (SEG.ankleH - 2) * Math.sin(r * D), SEG.ball * Math.sin(r * D) + (SEG.ankleH - 2) * Math.cos(r * D)];
  return [x + fw[0] * SEG.ball + fw[0] * v[0], 2 + v[1] + (L.lift || 0), z + fw[2] * SEG.ball + fw[2] * v[0]];
}
function solve(p) {
  const c = { pelvis: [p.pelvis[0], p.pelvis[1], p.pelvis[2] || 0], torso: p.torso || 0, flex: p.flex ?? 4, side: p.side || 0, twist: p.twist || 0, gaze: p.gaze ?? (p.torso || 0) * 0.5, headFwd: p.headFwd ?? 1.5, shrug: p.shrug || 0, look: p.look || 0, tilt: p.tilt || 0, protract: p.protract || 0, roll: p.roll || 0, headRoll: p.headRoll ?? p.roll ?? 0, legs: {}, arms: {} };
  const sp = spine(c);
  for (const s in SIDES) {
    const z = SIDES[s], hip = add(sp.pel.o, sp.pel.r, z * SEG.hipW), l = (p.legs || {})[s] || (p.legs || {}).both || { at: [0] }, pole = l.pole ? norm([l.pole[0], l.pole[1], (l.pole[2] || 0) * z]) : null;
    if (l.at) { const L = { plant: [l.at[0], z * (l.at[1] ?? SEG.hipW + 1)], raise: l.raise || 0, yaw: z * (l.yaw ?? 7), lift: l.lift || 0, pole: pole || norm([1, 0.25, 0.1 * z]) }; L.ankle = ankleOf(L); L.toes = -L.raise; c.legs[s] = L; }
    else if (l.knee) { const kn = [l.knee[0], l.knee[1], z * (l.knee[2] ?? SEG.hipW)], k = add(hip, norm(sub(kn, hip)), SEG.thigh), sh = Array.isArray(l.shin) ? norm([l.shin[0], l.shin[1], (l.shin[2] || 0) * z]) : sag(l.shin), an = add(k, sh, SEG.shin); const u = norm(sub(an, hip)), q = sub(k, hip); c.legs[s] = { ankle: an, toes: l.toes ?? 0, yaw: 0, raise: 0, pole: pole || norm(add(q, u, -dot(q, u))) }; }
    else c.legs[s] = { ankle: [l.ankle[0], l.ankle[1], z * (l.ankle[2] ?? SEG.hipW)], toes: l.toes ?? 0, yaw: z * (l.yaw ?? 0), raise: 0, pole: pole || norm([1, 0.25, 0.1 * z]) };
    const a = (p.arms || {})[s] || (p.arms || {}).both || {}, so = shoulderOf(sp, z, c), A = { grip: a.grip ?? 0.25, point: a.point || 0 }; const zf = v => norm([v[0], v[1], (v[2] || 0) * z]);
    if (a.hand) { A.W = [a.hand[0], a.hand[1], z * (a.hand[2] ?? SEG.shW)]; A.world = 1; A.pole = zf(a.pole || [-0.6, -0.8, 0.35]); }
    else { const sh = a.sh ?? 4, out = Math.max(a.out ?? SEG.out, a.free ? -90 : (a.sh ?? 4) < 60 ? SEG.out : -90) * D, el = a.el ?? SEG.el, up = norm(add(mul(sag(sh), Math.cos(out)), [0, 0, z], Math.sin(out))), of = (a.outF ?? (a.out ?? SEG.out) * 0.3) * D, fo = norm(add(mul(sag(sh + el), Math.cos(of)), [0, 0, z], Math.sin(of)));
      const e = add(so, up, SEG.upper), w = add(e, fo, SEG.fore), u = norm(sub(w, so)), q = sub(e, so), pp = add(q, u, -dot(q, u)); A.W = w; A.world = 0; A.pole = len(pp) > 0.8 ? norm(pp) : norm(add(sag(sh - 90), [0, 0, z], 0.3)); }
    if (l.roll) c.legs[s].roll = l.roll;      // sole turns inwards (butterfly: 80)
    A.rel = sub(A.W, so); if (a.fingers) A.fingers = zf(a.fingers); if (a.palm) A.palm = zf(a.palm); c.arms[s] = A;
  }
  return c;
}
function blend(a, b, t) {   // both canonical. Planted feet stay planted, hands on a wall stay on the wall, everything else swings on arcs
  if (t <= 0) return a; if (t >= 1) return b;
  const o = { legs: {}, arms: {} }; for (const k of ['pelvis', 'torso', 'flex', 'side', 'twist', 'gaze', 'headFwd', 'shrug', 'look', 'tilt', 'protract', 'roll', 'headRoll']) o[k] = Array.isArray(a[k]) ? lerpV(a[k], b[k], t) : lerp(a[k], b[k], t);
  const so = {}; const sp = spine(o); for (const s in SIDES) so[s] = shoulderOf(sp, SIDES[s], o);
  for (const s in SIDES) {
    const A = a.legs[s], B = b.legs[s], L = { toes: lerp(A.toes, B.toes, t), yaw: lerp(A.yaw, B.yaw, t), raise: lerp(A.raise, B.raise, t), pole: norm(slerp(A.pole, B.pole, t)) }; if (A.roll || B.roll) L.roll = lerp(A.roll || 0, B.roll || 0, t);
    if (A.plant && B.plant) { const d = Math.hypot(A.plant[0] - B.plant[0], A.plant[1] - B.plant[1]); L.plant = lerpV(A.plant, B.plant, t); L.lift = lerp(A.lift || 0, B.lift || 0, t) + (d > 3 ? 7 * Math.sin(Math.PI * t) * Math.min(1, d / 18) : 0); L.ankle = ankleOf(L); }
    else { L.ankle = lerpV(A.ankle, B.ankle, t); const d = Math.hypot(A.ankle[0] - B.ankle[0], A.ankle[2] - B.ankle[2]); if (d > 12) L.ankle[1] += Math.min(6, d * 0.12) * Math.sin(Math.PI * t); }
    o.legs[s] = L;
    const P = a.arms[s], Q = b.arms[s], R = { grip: lerp(P.grip, Q.grip, t), point: lerp(P.point || 0, Q.point || 0, t), pole: norm(slerp(P.pole, Q.pole, t)) };
    if (P.world && Q.world) { R.W = lerpV(P.W, Q.W, t); R.rel = sub(R.W, so[s]); R.world = 1; } else { R.rel = slerp(P.rel, Q.rel, t); R.W = add(so[s], R.rel); R.world = 0; }
    const dh = X => norm(X.rel); if (P.fingers || Q.fingers) R.fingers = norm(slerp(P.fingers || dh(P), Q.fingers || dh(Q), t)); if (P.palm || Q.palm) { const m = [0, 0, -SIDES[s]]; R.palm = norm(slerp(P.palm || m, Q.palm || m, t)); }
    o.arms[s] = R;
  }
  return o;
}
function ik(a, t, l1, l2, pole) { const d0 = sub(t, a), u = norm(d0), full = len(d0), d = clamp(full, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.05), x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let q = add(pole, u, -dot(pole, u)); q = len(q) < 1e-3 ? norm(cross(u, [0, 0, 1])) : norm(q); const mid = add(add(a, u, x), q, h); return { mid, end: add(mid, norm(sub(add(a, u, d), mid)), l2), miss: Math.max(0, full - d), q }; }
function joints(c) {
  const sp = spine(c), J = { pel: sp.pel, sp: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map(q => sp.at(q)), L: {}, A: {}, miss: {} };
  const nb = sp.at(1), g = c.gaze * D, hu = [Math.sin(g), Math.cos(g), 0], hf = [Math.cos(g), -Math.sin(g), 0]; let sk = add(add(nb.o, nb.u, 7.5), nb.f, 2 + c.headFwd);
  J.neck = nb; J.head = { o: sk, f: hf, u: hu, r: [0, 0, 1] };
  if (c.headRoll) { const w = (c.headRoll + c.twist * 0.8) * D; J.head.f = rot(hf, hu, w); J.head.r = rot([0, 0, 1], hu, w); }
  else if (c.twist) { const w = c.twist * D * 0.8; J.head.f = rot(hf, [0, 1, 0], w); J.head.r = rot([0, 0, 1], [0, 1, 0], w); }
  if (c.tilt) { const w = c.tilt * D; J.head.u = rot(J.head.u, J.head.f, w); J.head.r = rot(J.head.r, J.head.f, w); J.head.o = add(J.head.o, [0, -Math.abs(Math.sin(w)) * 1.5, Math.sin(w) * 5]); }   // tilt > 0: ear toward the near shoulder
  if (c.look) { const w = -c.look * D; J.head.f = rot(J.head.f, [0, 1, 0], w); J.head.r = rot(J.head.r, [0, 1, 0], w); J.head.u = rot(J.head.u, [0, 1, 0], w); }   // look > 0: turns the face to the viewer
  for (const s in SIDES) {
    const z = SIDES[s], hip = add(sp.pel.o, sp.pel.r, z * SEG.hipW), L = c.legs[s], k = ik(hip, L.ankle, SEG.thigh, SEG.shin, L.pole);
    const y = (L.yaw || 0) * D, fd0 = footDir(L.toes), fd = [fd0[0] * Math.cos(y), fd0[1], fd0[0] * Math.sin(y)], up0 = footDir(L.toes + 90), up_ = [up0[0] * Math.cos(y), up0[1], up0[0] * Math.sin(y)], up = L.roll ? rot(up_, fd, z * L.roll * D) : up_;
    J.L[s] = { hip, knee: k.mid, ankle: k.end, front: k.q, fd, fu: up }; if ((L.raise || 0) > 1) J.L[s].td = [Math.cos(y), 0, Math.sin(y)];   // toes stay flat when the heel lifts J.miss['leg ' + s] = k.miss;
    const A = c.arms[s]; let so = shoulderOf(sp, z, c); const ch = sp.at(0.85), dirA = norm(sub(A.W, so)), elev = clamp((dot(dirA, ch.u) + 0.25) / 1.25);   // the shoulder blade follows a raised arm
    so = add(add(so, ch.u, 4.5 * elev), ch.r, -z * 2.2 * elev); const m = ik(so, A.W, SEG.upper, SEG.fore, A.pole), fo = norm(sub(m.end, m.mid)), fg = A.fingers || fo; let pm = A.palm || [0, 0, -z]; pm = norm(add(pm, fg, -dot(pm, fg)));
    J.A[s] = { sh: so, el: m.mid, wr: m.end, back: m.q, fg, pm, grip: A.grip, point: A.point || 0 }; J.miss['hand ' + s] = A.world ? m.miss : 0;
  }
  return J;
}
const POINTS = {
  hip: J => J.L.near.hip, glute: J => add(add(J.L.near.hip, J.pel.f, -9), J.pel.u, 3), hipFront: J => add(add(J.L.near.hip, J.pel.f, 8), J.pel.u, 2), knee: J => J.L.near.knee, farKnee: J => J.L.far.knee,
  thighFront: J => add(lerpV(J.L.near.hip, J.L.near.knee, 0.45), J.L.near.front, 8), hamstring: J => add(lerpV(J.L.near.hip, J.L.near.knee, 0.5), J.L.near.front, -7), calf: J => add(lerpV(J.L.near.knee, J.L.near.ankle, 0.3), J.L.near.front, -5),
  ankle: J => J.L.near.ankle, heel: J => add(add(J.L.near.ankle, J.L.near.fd, -4), J.L.near.fu, -6), farHeel: J => add(add(J.L.far.ankle, J.L.far.fd, -4), J.L.far.fu, -6), toes: J => add(J.L.near.ankle, J.L.near.fd, 17),
  hand: J => J.A.near.wr, farHand: J => J.A.far.wr, elbow: J => J.A.near.el, shoulder: J => J.A.near.sh, head: J => add(J.head.o, J.head.u, 9), headBack: J => add(add(J.head.o, J.head.u, 10), J.head.f, -9), chin: J => add(add(J.head.o, J.head.u, 1), J.head.f, 8), neck: J => add(add(J.neck.o, J.neck.u, 3), J.neck.f, -4),
  chest: J => add(J.sp[7].o, J.sp[7].f, 11), ribs: J => add(J.sp[5].o, J.sp[5].f, 11), belly: J => add(J.sp[3].o, J.sp[3].f, 10), lowerBack: J => add(J.sp[3].o, J.sp[3].f, -10), upperBack: J => add(J.sp[7].o, J.sp[7].f, -11), lat: J => add(add(J.sp[6].o, J.sp[6].f, -5), J.sp[6].r, 13), body: J => J.sp[4].o,
};
module.exports = { configure, solve, blend, joints, POINTS, SEG, V: { add, sub, mul, dot, len, norm, cross, lerp, lerpV, clamp, rot } };
