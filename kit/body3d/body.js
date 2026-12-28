// Anatomical body as a signed distance field: bones + muscles as soft shapes, polygonised every frame (sparse surface nets).
// No skinning, so deep bends never crumple. Input: joints from rig.js. Output: positions, normals, colour channels
//   mus (0 bone/skin … 1 muscle), grv (groove between muscles), heat (target muscle), fib (fibre coordinate), ao
const V = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] };
const { add, sub, mul, dot, len, norm, cross, lerp } = V;
export const MUSCLES = ['quad', 'hamstring', 'adductor', 'glute', 'hipFlexor', 'calf', 'shin', 'lowerBack', 'upperBack', 'lats', 'abs', 'obliques', 'chest', 'deltoid', 'biceps', 'triceps', 'forearm', 'neck', 'trap'];
const MID = Object.fromEntries(MUSCLES.map((m, i) => [m, i]));
// parts: 0 torso+head, then per side (near 1–4, far 5–8): thigh, shin+foot, upper arm, forearm+hand
const NP = 9, MAXP = 420;
const F = 20, prim = new Float64Array(MAXP * F), pType = new Uint8Array(MAXP), pPart = new Uint8Array(MAXP), pMus = new Int8Array(MAXP), pMat = new Uint8Array(MAXP), pGrp = new Uint8Array(MAXP), bb = new Float64Array(MAXP * 6); let n = 0;
function bound(i, pts, r) { const o = i * 6; for (let k = 0; k < 3; k++) { let lo = 1e9, hi = -1e9; for (const p of pts) { lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]); } bb[o + k] = lo - r; bb[o + 3 + k] = hi + r; } }
// spindle: tapered capsule with a belly; flat = [axis, factor] squeezes it along an axis
function cap(part, a, b, ra, rb, { bulge = 0, m = null, flat = null, ref = null, grp = 0 } = {}) {
  const o = n * F, d = sub(b, a), L2 = dot(d, d) || 1e-6; prim.set([...a, ...d, 1 / L2, ra, rb, bulge], o); const f = flat ? norm(flat[0]) : [0, 0, 0]; prim.set([...f, flat ? 1 / flat[1] - 1 : 0], o + 10);
  let q = ref || [0, 0, 1]; const u = norm(d); q = sub(q, mul(u, dot(q, u))); q = len(q) < 1e-3 ? norm(cross(u, [1, 0, 0])) : norm(q); prim.set(q, o + 14);
  pType[n] = 0; pGrp[n] = grp; pPart[n] = part; pMus[n] = m ? (m === 'digit' ? -2 : MID[m]) : -1; bound(n, [a, b], Math.max(ra, rb) + bulge); n++;
}
function ell(part, c, ax, r, { m = null } = {}) {   // ax = [f, u, r] unit axes, r = radii
  const o = n * F; prim.set([...c, ...ax[0], ...ax[1], ...ax[2], 1 / r[0], 1 / r[1], 1 / r[2]], o); prim.set(ax[1], o + 15); prim[o + 18] = Math.max(...r);
  pType[n] = 1; pGrp[n] = 0; pPart[n] = part; pMus[n] = m ? MID[m] : -1; bound(n, [c], Math.max(...r)); n++;
}
const accB = new Float64Array(NP), accM = new Float64Array(NP), accF = new Float64Array(NP), accG = new Float64Array(9);   // groups 1–8: heads of one torso muscle melt into one mass (characters only)
let J, jx = new Float64Array(8 * 3), hitP = -1, hitP2 = 1e3, heatD = 1e3, wHeat = null, heatW = 0, lastS = 0, bestBase = 1e3;
function dPrim(i, x, y, z) {
  const o = i * F, p = prim;
  if (pType[i] === 0) {
    let qx = x - p[o], qy = y - p[o + 1], qz = z - p[o + 2], t = (qx * p[o + 3] + qy * p[o + 4] + qz * p[o + 5]) * p[o + 6]; t = t < 0 ? 0 : t > 1 ? 1 : t;
    qx -= p[o + 3] * t; qy -= p[o + 4] * t; qz -= p[o + 5] * t; const fl = p[o + 13];
    if (fl) { const k = (qx * p[o + 10] + qy * p[o + 11] + qz * p[o + 12]) * fl; qx += p[o + 10] * k; qy += p[o + 11] * k; qz += p[o + 12] * k; }
    return Math.sqrt(qx * qx + qy * qy + qz * qz) - (p[o + 7] + (p[o + 8] - p[o + 7]) * t + p[o + 9] * 4 * t * (1 - t));
  }
  if (pType[i] === 2) { let qx = x - p[o], qy = y - p[o + 1], qz = z - p[o + 2]; const L = Math.sqrt(1 / p[o + 6]), h = (qx * p[o + 3] + qy * p[o + 4] + qz * p[o + 5]) * p[o + 6]; if (h < 0) return Math.sqrt(qx * qx + qy * qy + qz * qz) - p[o + 7]; qx -= p[o + 3] * h; qy -= p[o + 4] * h; qz -= p[o + 5] * h; const c = h > 1 ? 1 : h; return Math.max(Math.sqrt(qx * qx + qy * qy + qz * qz) - (p[o + 7] + (p[o + 8] - p[o + 7]) * c), (h - 1) * L); }
  const qx = x - p[o], qy = y - p[o + 1], qz = z - p[o + 2], a = (qx * p[o + 3] + qy * p[o + 4] + qz * p[o + 5]) * p[o + 12], b = (qx * p[o + 6] + qy * p[o + 7] + qz * p[o + 8]) * p[o + 13], c = (qx * p[o + 9] + qy * p[o + 10] + qz * p[o + 11]) * p[o + 14];
  const k0 = Math.sqrt(a * a + b * b + c * c), a2 = a * p[o + 12], b2 = b * p[o + 13], c2 = c * p[o + 14], k1 = Math.sqrt(a2 * a2 + b2 * b2 + c2 * c2);
  const de = k1 < 1e-9 ? -1 / Math.max(p[o + 12], p[o + 13], p[o + 14]) : k0 * (k0 - 1) / k1; return pType[i] === 3 ? Math.max(de, qx * p[o + 6] + qy * p[o + 7] + qz * p[o + 8] - p[o + 19]) : de;
}
const smin = (a, b, k) => { if (k <= 0.01) return a < b ? a : b; const h = k - Math.abs(a - b); return h <= 0 ? (a < b ? a : b) : (a < b ? a : b) - h * h / (4 * k); };
const fade = (d, r0, r1) => { const t = (r1 - d) / (r1 - r0); return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); };

function combine(x, y, z) {
  const P = i => { let b = accB[i]; const m = accM[i], f = accF[i]; if (m < 900) b = smin(b, m, ST.KBM); return f < 900 ? smin(b, f, 0.9) : b; };
  const near = (j, r0, r1) => { const o = j * 3; return fade(Math.sqrt((x - jx[o]) ** 2 + (y - jx[o + 1]) ** 2 + (z - jx[o + 2]) ** 2), r0, r1); };
  let d = P(0); under = d; const hs = ST.hem !== undefined;
  for (let s = 0; s < 2; s++) { const q = 1 + s * 4;
    const th = P(q), sh = P(q + 1), up = P(q + 2), fo = P(q + 3); if (hs && th < 900) under = smin(under, th, under < 900 ? 0.3 + 4.2 * near(s * 4, 11, ST.hip1) : 0);
    if (th < 900 || sh < 900) { const leg = smin(th, sh, th < 900 && sh < 900 ? 0.4 + 2.6 * near(s * 4 + 1, 6, 11) : 0); d = smin(d, leg, d < 900 && leg < 900 ? 0.3 + 4.2 * near(s * 4, 11, ST.hip1) : 0); }
    if (up < 900 || fo < 900) { const arm = smin(up, fo, up < 900 && fo < 900 ? 0.3 + 2.0 * near(s * 4 + 3, 4, 8) : 0); d = smin(d, arm, d < 900 && arm < 900 ? 0.2 + ST.ksh * near(s * 4 + 2, 7, ST.sh1) : 0); }
  }
  return d;
}
let lastCloth = 1e3, lastSkin = 1e3, under = 1e3;
// inside the shorts the cloth never sinks below the skin: signed distance to the region they cover (waist … hem)
function zone(i, x, y, z) { const o = i * F, p = prim, qx = x - p[o], qy = y - p[o + 1], qz = z - p[o + 2];
  if (pType[i] === 3) { const u = qx * p[o + 6] + qy * p[o + 7] + qz * p[o + 8], l = Math.sqrt(Math.max(0, qx * qx + qy * qy + qz * qz - u * u)); return Math.max(u - p[o + 19], -u - 12, l - 22); }
  const L = Math.sqrt(1 / p[o + 6]), h = (qx * p[o + 3] + qy * p[o + 4] + qz * p[o + 5]) * p[o + 6], ax = qx - p[o + 3] * h, ay = qy - p[o + 4] * h, az = qz - p[o + 5] * h; return Math.max((h - 1) * L, -h * L - 4, Math.sqrt(ax * ax + ay * ay + az * az) - p[o + 7] - 3); }
function field(x, y, z, list, st, cnt) {
  accB.fill(1e3); accM.fill(1e3); accF.fill(1e3); accG.fill(1e3); let cl = 1e3, rg = 1e3;
  for (let q = 0; q < cnt; q++) { const i = list[st + q], d = dPrim(i, x, y, z), g = pPart[i]; if (pMat[i]) { cl = smin(cl, d, 1.6); if (pMat[i] === 1) rg = Math.min(rg, zone(i, x, y, z)); continue; } if (pMus[i] === -1) accB[g] = smin(accB[g], d, ST.KB); else if (pMus[i] === -2) accF[g] = smin(accF[g], d, 0.22); else if (pGrp[i]) accG[pGrp[i]] = smin(accG[pGrp[i]], d, ST.KG); else accM[g] = smin(accM[g], d, ST.KM); }
  if (ST.KG) for (let g = 1; g < 9; g++) if (accG[g] < 900) accM[0] = smin(accM[0], accG[g], ST.KM);
  const b = combine(x, y, z); lastSkin = b; if (rg < 0.5 && under < 900) cl = Math.min(cl, Math.max(under - 0.5, rg)); if (cl < 900 && ST.fold) cl += ST.fold * (Math.sin(x * 0.9 + y * 0.35 + z * 0.5) + Math.sin(z * 1.1 - y * 0.5 + x * 0.3)) * 0.5; lastCloth = cl; return b < cl ? b : cl;
}

function build(j) {
  J = j; n = 0; const S = j.sp, C = S[6], at = (fr, f, u, r) => add(add(add(fr.o, fr.f, f), fr.u, u), fr.r, r), ax = fr => [fr.f, fr.u, fr.r], T = 0;
  // ---- torso
  ell(T, at(j.pel, -0.5, 6, 0), ax(j.pel), [10.2, 11.5, 15.8]); ell(T, at(S[3], 0.4, 0, 0), ax(S[3]), [9.2, 14, 12.6]); ell(T, at(S[6], 0.6, 1, 0), ax(S[6]), [11.0, 17, 15.4]); ell(T, at(S[8], 0, 1, 0), ax(S[8]), [8.8, 8, 15.4]);
  for (const s of ['near', 'far']) {
    const k = s === 'near' ? 1 : -1, a = j.A[s], l = j.L[s];
    cap(T, at(S[10], -1, -1, 2 * k), a.sh, 4.4, 4.6);                                                     // collar bone / top of the shoulder
    cap(T, at(S[10], -2.2, 5.5, 2.4 * k), add(a.sh, S[9].u, 2.6), 2.6, 2.6, { bulge: 0.8, m: 'trap' });   // upper trapezius
    cap(T, at(S[6], -9.2, 3, 2.6 * k), add(a.sh, S[8].f, -4), 2.6, 2.6, { bulge: 0.9, m: 'upperBack', flat: [S[7].f, 0.75] });
    cap(T, at(S[8], -7.6, 0, 2.2 * k), at(S[5], -8.6, 0, 2.2 * k), 1.9, 1.9, { bulge: 0.5, m: 'upperBack' });
    cap(T, at(S[7], -8.0, 1, 8.2 * k), at(S[6], -7.8, -2, 9.5 * k), 3.2, 2.4, { m: 'upperBack', flat: [S[7].f, 0.7] });
    cap(T, at(S[4], -6.6, -1, 6 * k), add(add(a.sh, S[8].u, -7), S[8].f, -4.2), 2.6, 3.2, { bulge: 2.0, m: 'lats', flat: [norm(add(S[6].f, S[6].r, -0.7 * k)), 0.72] });
    cap(T, at(S[5], -5.0, 0, 11.0 * k), add(add(a.sh, S[8].u, -7.5), S[8].f, -2.6), 2.2, 2.6, { bulge: 1.2, m: 'lats', flat: [S[6].r, 0.7] });
    cap(T, at(S[1], -7.6, 0, 3.0 * k), at(S[5], -8.4, 0, 3.0 * k), 2.3, 1.8, { bulge: 0.8, m: 'lowerBack' });
    cap(T, at(S[8], 8.0, -1, 2.8 * k), add(add(a.sh, S[8].f, 2.8), S[8].u, -2.6), 3.8, 2.8, { bulge: 1.5, m: 'chest', flat: [S[7].f, 0.72] });
    cap(T, at(S[7], 9.6, -0.5, 3.4 * k), add(add(a.sh, S[8].f, 2.4), S[8].u, -5.0), 4.0, 2.4, { bulge: 1.8, m: 'chest', flat: [S[7].f, 0.72] });
    for (let q = 0; q < 4; q++) { const fr = S[2 + q], u = q === 3 ? 1 : 0; ell(T, at(fr, 8.75 + (q === 3 ? 0.9 : 0), u, 3.1 * k), ax(fr), [1.5, 2.7, 3.1], { m: 'abs' }); }
    cap(T, at(S[2], 4.4, -1, 9.6 * k), at(S[5], 4.6, 0, 11.4 * k), 2.6, 2.4, { bulge: 1.0, m: 'obliques', flat: [S[3].r, 0.7] });
    cap(T, at(S[10], 1.5, 0.5, 1.6 * k), add(add(j.head.o, j.head.u, 3.2), j.head.r, 5.0 * k), 1.0, 1.2, { bulge: 0.35, m: 'neck' });
    cap(T, at(S[10], -2.6, 0, 1.7 * k), add(add(add(j.head.o, j.head.u, 4), j.head.r, 2.4 * k), j.head.f, -4.6), 1.9, 1.7, { bulge: 0.3, m: 'neck' });
    // ---- leg
    const p = 1 + (s === 'near' ? 0 : 4), H = l.hip, K = l.knee, An = l.ankle, tu = norm(sub(K, H)), tf = norm(sub(l.front, mul(tu, dot(l.front, tu)))), tr = mul(norm(cross(tf, tu)), 1), lat = dot(tr, j.pel.r) * k > 0 ? tr : mul(tr, -1);
    const th = (t, f, r) => add(add(lerp(H, K, t), tf, f), lat, r), su = norm(sub(An, K)); let sf = sub(tf, mul(su, dot(tf, su))); const bent = dot(tu, su); sf = len(sf) > 0.15 ? norm(sf) : norm(sub(l.fd, mul(su, dot(l.fd, su)))); if (dot(sf, l.fd) < -0.2 && bent > 0.2) sf = mul(sf, -1);
    const sb = norm(add(mul(tu, Math.max(0, 1 - bent)), sf, Math.max(0.15, bent + 0.3))); sf = norm(sub(sb, mul(su, dot(sb, su)))); const sr0 = norm(cross(sf, su)), sr = dot(sr0, lat) > 0 ? sr0 : mul(sr0, -1), shn = (t, f, r) => add(add(lerp(K, An, t), sf, f), sr, r);
    cap(p, H, K, 6.6, 4.4); ell(p, th(1.0, 1.7, 0), [tf, tu, lat], [4.4, 5.0, 4.6]);
    cap(p, th(0.05, 4.2, 0.6), th(0.88, 3.1, 0), 3.0, 1.8, { bulge: 2.0, m: 'quad', ref: lat }); cap(p, th(0.12, 1.8, 4.6), th(0.92, 2.2, 2.7), 3.2, 1.9, { bulge: 1.9, m: 'quad', ref: tf }); cap(p, th(0.42, 2.4, -3.1), th(0.96, 2.4, -2.5), 2.1, 2.5, { bulge: 1.5, m: 'quad', ref: tf });
    cap(p, th(0.06, -3.6, 2.2), th(1.02, -2.6, 2.9), 3.0, 1.1, { bulge: 2.0, m: 'hamstring', ref: lat }); cap(p, th(0.06, -3.8, -1.8), th(1.03, -2.6, -2.8), 3.0, 1.1, { bulge: 2.0, m: 'hamstring', ref: lat });
    cap(p, th(0.03, 0.6, -4.2), th(0.62, 0.4, -2.6), 3.0, 1.6, { bulge: 1.2, m: 'adductor', ref: tf });
    cap(p, at(j.pel, 5.8, 9.5, 8.6 * k), th(0.2, 4.6, 1.8), 2.2, 1.6, { bulge: 0.7, m: 'hipFlexor' });
    cap(T, at(j.pel, -7.4, 8.5, 5.6 * k), add(add(H, tf, -4.6), lat, 1.5), 4.6, 5.0, { bulge: 1.8, m: 'glute' }); cap(T, at(j.pel, -2.8, 13.5, 10 * k), add(H, lat, 4.6), 2.8, 3.2, { bulge: 0.8, m: 'glute' });
    // ---- shin and foot
    const q = p + 1; cap(q, K, An, 3.9, 3.0); cap(q, shn(0.06, -2.5, 1.9), shn(0.52, -2.3, 1.2), 1.9, 1.2, { bulge: 2.0, m: 'calf', ref: sf }); cap(q, shn(0.05, -2.5, -1.9), shn(0.58, -2.3, -1.1), 2.0, 1.2, { bulge: 2.3, m: 'calf', ref: sf });
    cap(q, shn(0.3, -1.6, 0), shn(0.86, -2.0, 0), 2.5, 1.3, { bulge: 0.6, m: 'calf', ref: sr }); cap(q, shn(0.1, 1.9, 1.3), shn(0.8, 1.5, 0.4), 1.7, 1.0, { bulge: 0.6, m: 'shin', ref: sr });
    const fd = l.fd, fu = l.fu, fr = norm(cross(fd, fu)), ft = (f, u, r) => add(add(add(An, fd, f), fu, u), fr, r); cap(q, shn(0.84, -2.2, 0), ft(-4.6, -4.4, 0), 1.2, 1.5);
    ell(q, ft(-2.4, -4.7, 0), [fd, fu, fr], [3.9, 3.3, 3.1]); cap(q, ft(0.6, -0.8, 0), ft(10.5, -5.0, -0.6 * k), 3.3, 2.4); cap(q, ft(1, -5.6, 1.4 * k), ft(11, -6.0, 2.0 * k), 2.3, 1.9); ell(q, ft(11.8, -5.7, 0), [fd, fu, fr], [4.4, 2.2, 4.4]);
    const toe = l.td ? (f, u, r) => add(add(add(ft(12.4, -6.1, 0), l.td, f - 12.4), [0, 1, 0], u + 6.1), fr, r) : ft; [[17.4, -2.9 * k, 1.35], [17.0, -0.9 * k, 1.05], [16.3, 0.7 * k, 1.0], [15.4, 2.1 * k, 0.95], [14.3, 3.4 * k, 0.9]].forEach(([f, r, rad]) => cap(q, toe(f - 3.5, -6.1, r * 0.9), toe(f, -6.55, r), rad * 1.1, rad, { m: 'digit' }));
    // ---- arm
    const g = p + 2, h = p + 3, Sh = a.sh, E = a.el, W = a.wr, uu = norm(sub(E, Sh)), ub = norm(sub(a.back, mul(uu, dot(a.back, uu)))), ur = norm(cross(ub, uu)), um = (t, f, r) => add(add(lerp(Sh, E, t), ub, -f), ur, r);   // f = biceps side
    cap(g, Sh, E, 3.5, 3.0); ell(g, um(1, -0.6, 0), [ub, uu, ur], [2.9, 3.3, 3.2]);
    const out = norm(add(mul(S[8].r, k), S[8].u, 0.35)), od = norm(sub(out, mul(uu, dot(out, uu)))), of = norm(cross(uu, od)), df = dot(of, S[8].f) > 0 ? of : mul(of, -1);
    cap(g, add(add(Sh, od, 2.2), uu, -2.0), add(lerp(Sh, E, 0.44), od, 1.9), 3.1, 1.3, { bulge: 1.5, m: 'deltoid', ref: df }); cap(g, add(add(Sh, df, 2.9), uu, -1.2), add(lerp(Sh, E, 0.42), add(mul(od, 1.6), df, 1.2)), 2.4, 1.1, { bulge: 1.0, m: 'deltoid', ref: od }); cap(g, add(add(Sh, df, -2.9), uu, -1.2), add(lerp(Sh, E, 0.42), add(mul(od, 1.6), df, -1.2)), 2.4, 1.1, { bulge: 1.0, m: 'deltoid', ref: od });
    cap(g, um(0.26, 1.7, 0), um(0.94, 1.7, 0), 1.8, 1.3, { bulge: 1.7, m: 'biceps', ref: ur }); cap(g, um(0.2, -1.7, 1.2), um(0.9, -1.5, 0.5), 1.8, 1.4, { bulge: 1.5, m: 'triceps', ref: ub }); cap(g, um(0.2, -1.7, -1.2), um(0.86, -1.5, -0.6), 1.6, 1.3, { bulge: 1.1, m: 'triceps', ref: ub });
    const fv = norm(sub(W, E)); let fb = sub(ub, mul(fv, dot(ub, fv))); fb = len(fb) > 0.1 ? norm(fb) : a.pm; const fs = norm(cross(fb, fv)), fm = (t, f, r) => add(add(lerp(E, W, t), fb, f), fs, r);
    cap(h, E, W, 2.8, 2.35); cap(h, fm(0.02, 0.4, 1.5), fm(0.66, 0.2, 0.7), 1.7, 1.0, { bulge: 0.95, m: 'forearm', ref: fb }); cap(h, fm(0.03, 0.2, -1.5), fm(0.66, 0.2, -0.7), 1.7, 1.0, { bulge: 0.9, m: 'forearm', ref: fb });
    const pm = a.pm, fg = a.fg, si0 = norm(cross(fg, pm)), up = add([0, 0.35, 0], S[8].f, 1), si = dot(si0, up) > 0 ? si0 : mul(si0, -1), hd = (f, d, t) => add(add(add(W, fg, f), pm, d), si, t);   // si = thumb side
    cap(h, W, hd(4.4, 0, 0.2), 2.4, 3.0, { flat: [pm, 0.6] }); ell(h, hd(6.4, 0, 0), [fg, pm, si], [4.2, 1.65, 4.1]);
    const c0 = a.grip, c1 = c0 * 1.5, bend = (L, ang) => add(mul(fg, Math.cos(ang) * L), pm, Math.sin(ang) * L);
    [[3.0, 7.2, 0.94], [1.05, 7.9, 0.98], [-0.95, 7.3, 0.95], [-2.8, 5.9, 0.84]].forEach(([t, L, r]) => { const b0 = hd(9.4 - Math.abs(t) * 0.25, 0.1, t), m1 = add(b0, bend(L * 0.5, c0)), e = add(m1, bend(L * 0.5, c0 + c1)); cap(h, b0, m1, r * 1.05, r * 0.98, { m: 'digit' }); cap(h, m1, e, r * 0.98, r * 0.82, { m: 'digit' }); });
    const t0 = hd(2.6, 0.6, 2.6), t1 = hd(6.0, 1.3 + c0, 4.9), t2 = add(add(t1, fg, 2.7), pm, 0.5 + c0 * 1.4); cap(h, t0, t1, 1.35, 1.1, { m: 'digit' }); cap(h, t1, t2, 1.05, 0.88, { m: 'digit' });
    const o = (s === 'near' ? 0 : 4) * 3; jx.set([...H, ...K, ...Sh, ...E], o);
  }
  // ---- neck and head
  const hd = j.head, hh = (f, u, r) => add(add(add(hd.o, hd.f, f), hd.u, u), hd.r, r), hx = ax(hd);
  cap(T, at(S[10], -0.6, -1, 0), hh(-1.6, 3.5, 0), 5.9, 5.2); ell(T, hh(-0.6, 11.2, 0), hx, [9.2, 8.3, 7.3]); ell(T, hh(2.4, 7.2, 0), hx, [6.6, 7.6, 6.2]); ell(T, hh(4.6, 1.8, 0), hx, [3.8, 3.0, 3.8]);
  cap(T, hh(8.0, 9.0, 0), hh(9.6, 6.3, 0), 0.6, 1.0);
  for (const k of [1, -1]) { ell(T, hh(-0.7, 7.6, 7.2 * k), hx, [1.7, 2.9, 0.9]); }
  return n;
}

// ---------------------------------------------------------------- polygoniser
const CELL = 0.95, BS = 8, MX = 260, MY = 290, MZ = 190, GR = new Float32Array(MX * MY * MZ), ID = new Int32Array(MX * MY * MZ);
// ---- hooks for characters (hero.js): own prims, softer/harder creases, clothes as a second skin
let ST = { KB: 2.6, KM: 0.75, KBM: 1.0, sh1: 15, hip1: 21, ksh: 3.6, KG: 0, hem: undefined, fold: 0 };
const D0 = { ...ST }; export const api = { cap, ell, V, sleeve, trunk, joints: (s, H, K, Sh, E) => jx.set([...H, ...K, ...Sh, ...E], (s === 'near' ? 0 : 4) * 3) };
const mat = m => { pMat[n - 1] = m; };
function sleeve(part, a, b, ra, rb, m = 1) { cap(part, a, b, ra, rb); pType[n - 1] = 2; mat(m); bound(n - 1, [a, b], Math.max(ra, rb) + 1); }     // open tube, cut flat at b (hem)
function trunk(part, c, ax, r, top, m = 1) { ell(part, c, ax, r); pType[n - 1] = 3; prim[(n - 1) * F + 19] = top; mat(m); }                          // hips of the shorts, cut flat at the waist
export const setMat = mat;
let REST = null;
export function polygonise(j, focus, cell = CELL, look = null) {
  pMat.fill(0); if (look) { n = 0; J = j; Object.assign(ST, D0, look.st || {}); look.build(j); REST = look.rest(j); } else { Object.assign(ST, D0); REST = null; build(j); } let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], bb[i * 6 + k]); hi[k] = Math.max(hi[k], bb[i * 6 + 3 + k]); }
  lo = lo.map(v => Math.floor((v - 2) / cell) * cell); const nb = lo.map((v, k) => Math.ceil((hi[k] + 2 - v) / cell / BS)), N = nb.map(b => b * BS + 1);
  if (N[0] > MX || N[1] > MY || N[2] > MZ) throw new Error('body grid too large: ' + N);
  const nB = nb[0] * nb[1] * nb[2], lists = Array.from({ length: nB }, () => []), W = BS * cell, MG = 3.6;
  for (let i = 0; i < n; i++) { const o = i * 6, a = [0, 1, 2].map(k => Math.max(0, Math.floor((bb[o + k] - MG - lo[k]) / W))), b = [0, 1, 2].map(k => Math.min(nb[k] - 1, Math.floor((bb[o + 3 + k] + MG - lo[k]) / W))); for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) lists[(z * nb[1] + y) * nb[0] + x].push(i); }
  const sx = N[0], sxy = N[0] * N[1], tot = sxy * N[2]; GR.fill(1e3, 0, tot); ID.fill(-1, 0, tot);
  const act = [], R = W * 0.87;
  for (let bz = 0; bz < nb[2]; bz++) for (let by = 0; by < nb[1]; by++) for (let bx = 0; bx < nb[0]; bx++) { const L = lists[(bz * nb[1] + by) * nb[0] + bx]; if (!L.length) continue; const ox = lo[0] + bx * W, oy = lo[1] + by * W, oz = lo[2] + bz * W;
    const dc = field(ox + W / 2, oy + W / 2, oz + W / 2, L, 0, L.length); if (dc > R * 2.1) continue; act.push(bx, by, bz);
    for (let z = 0; z <= BS; z++) for (let y = 0; y <= BS; y++) { let g = ((bz * BS + z) * N[1] + by * BS + y) * sx + bx * BS; for (let x = 0; x <= BS; x++, g++) if (GR[g] === 1e3) GR[g] = field(ox + x * cell, oy + y * cell, oz + z * cell, L, 0, L.length); } }
  const pos = [], vb = []; let nv = 0; const C = new Float64Array(8), ed = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], seen = new Set();
  for (let q = 0; q < act.length; q += 3) { const [bx, by, bz] = [act[q], act[q + 1], act[q + 2]], bi = (bz * nb[1] + by) * nb[0] + bx;
    for (let z = bz * BS; z < (bz + 1) * BS; z++) for (let y = by * BS; y < (by + 1) * BS; y++) for (let x = bx * BS; x < (bx + 1) * BS; x++) { const g = (z * N[1] + y) * sx + x; let mask = 0;
      for (let c = 0; c < 8; c++) { C[c] = GR[g + (c & 1) + (c >> 1 & 1) * sx + (c >> 2) * sxy]; if (C[c] < 0) mask |= 1 << c; } if (!mask || mask === 255) continue;
      let px = 0, py = 0, pz = 0, m = 0; for (const [a, b] of ed) { const A = C[a], B = C[b]; if ((A < 0) === (B < 0)) continue; const t = A / (A - B); px += (a & 1) + t * ((b & 1) - (a & 1)); py += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); pz += (a >> 2) + t * ((b >> 2) - (a >> 2)); m++; }
      ID[g] = nv++; pos.push(lo[0] + (x + px / m) * cell, lo[1] + (y + py / m) * cell, lo[2] + (z + pz / m) * cell); vb.push(bi); } }
  const idx = [];
  for (let q = 0; q < act.length; q += 3) { const [bx, by, bz] = [act[q], act[q + 1], act[q + 2]];
    for (let z = bz * BS; z < (bz + 1) * BS; z++) for (let y = by * BS; y < (by + 1) * BS; y++) for (let x = bx * BS; x < (bx + 1) * BS; x++) { const g = (z * N[1] + y) * sx + x, a = GR[g] < 0;
      for (let k = 0; k < 3; k++) { const s = k === 0 ? 1 : k === 1 ? sx : sxy, b = GR[g + s] < 0; if (a === b) continue; const u = k === 0 ? sx : k === 1 ? sxy : 1, v = k === 0 ? sxy : k === 1 ? 1 : sx; if ((k !== 0 && !x) || (k !== 1 && !y) || (k !== 2 && !z)) continue;
        const v0 = ID[g], v1 = ID[g - u], v2 = ID[g - u - v], v3 = ID[g - v]; if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) continue; if (a) idx.push(v0, v1, v2, v0, v2, v3); else idx.push(v0, v2, v1, v0, v3, v2); } } }
  // ---- exact surface, normals and colour channels
  const P = new Float32Array(pos), Nn = new Float32Array(nv * 3), Ch = new Float32Array(nv * 4), Ao = new Float32Array(nv), Rs = REST ? new Float32Array(nv * 4) : null, Zn = REST ? new Float32Array(nv * 4) : null, wt = MUSCLES.map(m => focus[m] || 0), wn = MUSCLES.map(m => focus['near:' + m] || 0), wf = MUSCLES.map(m => focus['far:' + m] || 0), e = 0.35, any = Object.keys(focus).length > 0;
  for (let i = 0; i < nv; i++) { const L = lists[vb[i]], c = L.length, o = i * 3; let x = P[o], y = P[o + 1], z = P[o + 2], gx, gy, gz;
    for (let it = 0; it < 2; it++) { const a = field(x + e, y - e, z - e, L, 0, c), b = field(x - e, y - e, z + e, L, 0, c), d = field(x - e, y + e, z - e, L, 0, c), f = field(x + e, y + e, z + e, L, 0, c); gx = a - b - d + f; gy = -a - b + d + f; gz = -a + b - d + f; const l = Math.hypot(gx, gy, gz) || 1; if (it === 0) { const s = (a + b + d + f) / 4, k = Math.max(-0.5, Math.min(0.5, s)) / l * Math.min(1, 4 * e / l) ; x -= gx * k; y -= gy * k; z -= gz * k; } gx /= l; gy /= l; gz /= l; }
    P[o] = x; P[o + 1] = y; P[o + 2] = z; Nn[o] = gx; Nn[o + 1] = gy; Nn[o + 2] = gz;
    let d1 = 1e3, d2 = 1e3, p1 = -1, heat = 0, hb = 1e3; for (let q = 0; q < c; q++) { const w = L[q], m = pMus[w]; if (pMat[w]) continue; const d = dPrim(w, x, y, z); if (m < 0) { if (d < hb) hb = d; continue; } const gr = pGrp[w]; if (d < d1) { if (!(gr && p1 >= 0 && pGrp[p1] === gr)) d2 = d1; d1 = d; p1 = w; } else if (d < d2 && !(gr && pGrp[p1] === gr)) d2 = d;
      if (any) { const far = (pPart[w] > 4) || (pPart[w] === 0 && (pType[w] === 0 ? prim[w * F + 2] : prim[w * F + 2]) < 0), hw = wt[m] + (far ? wf[m] : wn[m]); if (hw > 0) { const k = 1 - Math.max(0, Math.min(1, (d - 0.12) / 0.75)); if (k * hw > heat) heat = k * hw; } } }
    const mus = 1 - Math.max(0, Math.min(1, (d1 - hb - 0.15) / 0.9)); let fib = 0; if (p1 >= 0 && pType[p1] === 0) { const w = p1 * F; let qx = x - prim[w], qy = y - prim[w + 1], qz = z - prim[w + 2]; const t = Math.max(0, Math.min(1, (qx * prim[w + 3] + qy * prim[w + 4] + qz * prim[w + 5]) * prim[w + 6])); qx -= prim[w + 3] * t; qy -= prim[w + 4] * t; qz -= prim[w + 5] * t; const l = Math.hypot(qx, qy, qz) || 1; fib = (qx * prim[w + 14] + qy * prim[w + 15] + qz * prim[w + 16]) / l; } else if (p1 >= 0) { const w = p1 * F; fib = ((x - prim[w]) * prim[w + 9] + (z - prim[w + 2]) * prim[w + 11]) * 0.35; }
    Ch[i * 4] = mus; Ch[i * 4 + 1] = mus * (1 - Math.max(0, Math.min(1, (d2 - d1) / 0.55))); Ch[i * 4 + 2] = heat; Ch[i * 4 + 3] = fib;
    if (REST) { field(x, y, z, L, 0, c); const zs = lastSkin, zc = lastCloth; REST(x, y, z, Rs, i * 4); let hem = 99, db = 99, u = 0, v = 0, bc = 1e3; let ds = 1e3; for (let q = 0; q < c; q++) if (pMat[L[q]] === 1 && pType[L[q]] === 2) ds = Math.min(ds, dPrim(L[q], x, y, z)); for (let q = 0; q < c; q++) { const w = L[q], m = pMat[w]; if (!m) continue; const d = dPrim(w, x, y, z), o = w * F; if (m === 1) { if (pType[w] === 2) { const H = Math.sqrt(1 / prim[o + 6]), h = ((x - prim[o]) * prim[o + 3] + (y - prim[o + 1]) * prim[o + 4] + (z - prim[o + 2]) * prim[o + 5]) * prim[o + 6]; hem = Math.min(hem, Math.abs(H * (1 - h))); } else if (pType[w] === 3 && d < ds + 1.2) hem = Math.min(hem, 0.2 + Math.abs(prim[o + 19] - ((x - prim[o]) * prim[o + 6] + (y - prim[o + 1]) * prim[o + 7] + (z - prim[o + 2]) * prim[o + 8])) * 0.6); } else if (d < bc) bc = d; if (m === 1 && d < db) db = d; } const c3 = v => Math.max(-3, Math.min(3, v)); Zn[i * 4] = c3(zs - zc); Zn[i * 4 + 1] = Math.min(5, hem); Zn[i * 4 + 2] = c3(db - bc); Zn[i * 4 + 3] = bc < 900 ? 1 : 0; }
    const o1 = field(x + gx * 1.6, y + gy * 1.6, z + gz * 1.6, L, 0, c), o2 = field(x + gx * 3.4, y + gy * 3.4, z + gz * 3.4, L, 0, c); Ao[i] = Math.max(0.25, Math.min(1, 1 - 0.55 * Math.max(0, 1.6 - o1) / 1.6 - 0.45 * Math.max(0, 3.4 - Math.min(3.4, o2)) / 3.4));
  }
  return { pos: P, nor: Nn, ch: Ch, ao: Ao, rs: Rs, zn: Zn, idx: new Uint32Array(idx), prims: n };
}
