// Scene "crowd": "if Earth were 100 people". 100 toy figures on a bright stage; groups walk to their own place when their name is spoken.
// script.groups: [{ "id":"asia", "n":59, "name":"ASIA", "color":"#FFD23F", "pos":[x,z] }, …]   (sum ≤ script.people, default 100)
// script.half: { "id":"half", "color":"#…", "pos":[x,z], "part":0.5 }   a figure cut at that height, drops in with parameter "half"
// script.stage: { "floor":"#F2603C", "sky":"#FF8A5C", "neutral":"#FFF4E6" }      Parameters: shot, one 0..1 per group id, cheer 0..1, half 0..1
export async function build({ THREE, scene, camera, R, SC }) {
  const st = { floor: '#EE5A36', sky: '#FF8F63', neutral: '#FFF3E2', ...(SC.stage || {}) }, N = SC.people || 100, gs = SC.groups || [];
  R.toneMapping = THREE.NoToneMapping; scene.background = new THREE.Color(st.sky); scene.fog = new THREE.Fog(st.sky, 16, 46);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(70, 64), new THREE.MeshStandardMaterial({ color: st.floor, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  scene.add(new THREE.HemisphereLight(0xffffff, st.floor, 1.75)); const sun = new THREE.DirectionalLight(0xfff1dd, 2.3); sun.position.set(-7, 13, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 12, bottom: -12, near: 1, far: 40 }); sun.shadow.radius = 5; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target); sun.target.position.set(0, 0, 1.5);
  // figure: rounded peg body + head
  const prof = h => { const p = [[0.001, 0], [0.150, 0.0], [0.172, 0.018], [0.176, 0.06], [0.158, 0.24], [0.132, 0.40], [0.110, 0.50], [0.080, 0.555], [0.001, 0.575]]; const out = []; for (const q of p) { if (q[1] <= h) out.push(q); else { const a = out[out.length - 1], k = (h - a[1]) / (q[1] - a[1]); out.push([a[0] + (q[0] - a[0]) * k, h], [0.001, h]); break; } } return new THREE.LatheGeometry(out.map(a => new THREE.Vector2(...a)), 28); };
  const mat = () => new THREE.MeshStandardMaterial({ roughness: 0.48, metalness: 0 }), body = new THREE.InstancedMesh(prof(9), mat(), N), head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.128, 28, 20), mat(), N);
  for (const m of [body, head]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; for (let i = 0; i < N; i++) m.setColorAt(i, new THREE.Color('#fff')); scene.add(m); }
  let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, GA = 2.399963, spiral = (k, s) => [s * Math.sqrt(k + 0.5) * Math.cos(k * GA), s * Math.sqrt(k + 0.5) * Math.sin(k * GA)];
  // start: one round crowd. Each group takes the figures that stand closest to its goal, so nobody has to cross the whole stage.
  const C0 = SC.crowd_pos || [0, 1.2], ppl = Array.from({ length: N }, (_, i) => { const [x, z] = spiral(i, 0.335); return { x: C0[0] + x + (rnd() - 0.5) * 0.06, z: C0[1] + z + (rnd() - 0.5) * 0.06, r: rnd(), r2: rnd(), g: null }; });
  [...gs].sort((a, b) => a.n - b.n).forEach(g => { const free = ppl.filter(p => !p.g).sort((a, b) => Math.hypot(a.x - g.pos[0], a.z - g.pos[1]) - Math.hypot(b.x - g.pos[0], b.z - g.pos[1])).slice(0, g.n); const slots = Array.from({ length: g.n }, (_, k) => spiral(k, 0.315).map((v, i) => v + g.pos[i])); free.forEach(p => { let b = 0, bd = 1e9; slots.forEach((s, i) => { const d = Math.hypot(p.x - s[0], p.z - s[1]); if (d < bd) { bd = d; b = i; } }); const s = slots.splice(b, 1)[0]; p.g = g; p.tx = s[0]; p.tz = s[1]; p.d = Math.hypot(p.tx - p.x, p.tz - p.z); }); });
  let half = null; if (SC.half) {   // a figure cut in two from head to toe; the flat side faces the camera
    const h = SC.half, pts = prof(9).parameters.points, m1 = new THREE.MeshStandardMaterial({ color: h.color, roughness: 0.48, side: THREE.DoubleSide }), m2 = new THREE.MeshStandardMaterial({ color: '#FFF6EA', roughness: 0.48, side: THREE.DoubleSide }), cut = new THREE.MeshBasicMaterial({ color: new THREE.Color(h.color).lerp(new THREE.Color('#ffffff'), 0.62), side: THREE.DoubleSide }), cut2 = new THREE.MeshBasicMaterial({ color: '#FFE9D2', side: THREE.DoubleSide });
    half = new THREE.Group(); const spin = new THREE.Group(); half.add(spin); const add = (g, m, y = 0) => { const q = new THREE.Mesh(g, m); q.position.y = y; q.castShadow = true; spin.add(q); };
    add(new THREE.LatheGeometry(pts, 28, 0, Math.PI), m1); add(new THREE.SphereGeometry(0.128, 28, 20, Math.PI / 2, Math.PI), m2, 0.665);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); pts.forEach(q => sh.lineTo(-q.y, q.x)); sh.lineTo(-0.575, 0); const f = new THREE.ShapeGeometry(sh); f.rotateZ(-Math.PI / 2); f.rotateY(Math.PI / 2); add(f, cut); const f1 = f.clone(); f1.scale(1, 1, -1); add(f1, cut); const f2 = new THREE.CircleGeometry(0.128, 32); f2.rotateY(-Math.PI / 2); add(f2, cut2, 0.665);
    half.userData.spin = spin; half.position.set(h.pos[0], 0, h.pos[1]); scene.add(half); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color(), neutral = new THREE.Color(st.neutral), gc = Object.fromEntries(gs.map(g => [g.id, new THREE.Color(g.color)])), headC = new THREE.Color('#FFF6EA');
  return {
    bloom: { strength: 0.0, radius: 0.4, threshold: 1.2 },
    update(t, { P, shotAt, aim, clamp, lerp, smooth, EASE }) {
      const cheer = P('cheer', t, 0), pv = Object.fromEntries(gs.map(g => [g.id, P(g.id, t, 0)]));
      ppl.forEach((p, i) => { const v = p.g ? pv[p.g.id] : 0, k = smooth(clamp(v * 1.45 - p.r * 0.45)), mv = Math.sin(Math.PI * k), steps = Math.max(2, Math.round((p.d || 0) / 0.55)), hop = Math.abs(Math.sin(Math.PI * steps * k)) * 0.17 * (mv > 0.02 ? 1 : 0), x = lerp(p.x, p.tx ?? p.x, k), z = lerp(p.z, p.tz ?? p.z, k);
        const land = p.g ? Math.max(0, Math.sin(Math.PI * clamp((v - 0.80 - p.r2 * 0.05) / 0.15))) * 0.16 : 0, ch = cheer * Math.max(0, Math.sin(t * 7.5 + p.r * 6.28)) * 0.13, y = hop + land + ch, br = 1 + 0.012 * Math.sin(t * 2.4 + p.r * 6.28), sq = 1 - 0.10 * Math.max(0, 0.08 - y) / 0.08 * (mv > 0.05 ? 1 : 0), dir = Math.atan2((p.tx ?? 0) - p.x, (p.tz ?? 0) - p.z);
        E.set(0.13 * mv * Math.cos(dir), 0, -0.13 * mv * Math.sin(dir) + 0.03 * Math.sin(t * 1.3 + p.r2 * 6.28)); Q.setFromEuler(E); one.set(1 + (1 - sq) * 0.6, br * sq, 1 + (1 - sq) * 0.6); M.compose(V.set(x, y, z), Q, one); body.setMatrixAt(i, M); V.set(0, 0.665 * br * sq, 0).applyQuaternion(Q); one.set(1, 1, 1); M.compose(V.set(x + V.x, y + V.y, z + V.z), Q, one); head.setMatrixAt(i, M);
        col.copy(neutral); if (p.g) col.lerp(gc[p.g.id], smooth(clamp(v * 2.6 - p.r * 0.8))); body.setColorAt(i, col); head.setColorAt(i, headC); });
      for (const m of [body, head]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
      if (half) { const k = P('half', t, 0), drop = clamp(k / 0.55); half.visible = k > 0.001; half.position.y = k < 0.55 ? 2.6 * (1 - drop * drop) : 0.22 * Math.abs(Math.sin(Math.PI * (k - 0.55) / 0.225)) * (1 - (k - 0.55) / 0.45); half.userData.spin.rotation.y = (SC.half.turn ?? 2.30) + 2.6 * (1 - EASE.out(k)) + 0.18 * Math.sin(t * 1.2); }
      aim(camera, shotAt(SC.shots, t), t, 0.8);
    },
    anchor(on) { const g = gs.find(q => q.id === on) || (SC.half && SC.half.id === on ? { ...SC.half, n: 0.4 } : null); return g ? new THREE.Vector3(g.pos[0], g.top ?? 1.0, g.pos[1] - 0.315 * Math.sqrt(g.n) * 0.55) : new THREE.Vector3(0, 0.9, 0); },
    span(on) { const g = gs.find(q => q.id === on) || { pos: [0, 0], n: N }, r = 0.33 * Math.sqrt(g.n); return [new THREE.Vector3(g.pos[0] - r, 0, g.pos[1]), new THREE.Vector3(g.pos[0] + r, 0, g.pos[1])]; },
  };
}
