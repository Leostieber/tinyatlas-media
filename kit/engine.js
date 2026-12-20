// Tiny Atlas reel engine: renders a reel from a beat script + narrate.py timeline.
// The voice drives everything: each beat's "show" directives start exactly when its first word is spoken.
//
// Script (same file narrate.py reads) – top level:
//   name, scene: "globe" | "map", chip: "MAP LIES #2", title: "Your map is *lying*\nto you",
//   music: {bpm, key}, loop: true (default; camera + title return to frame 0 at the end),
//   cover_at: seconds (frame 0 = poster of that moment), caption_accent: "ice" (when the subject is yellow)
// Beat "show" directives (all optional; camera/highlight/circle/dim/follow persist until changed):
//   camera:    globe {center:[lon,lat], zoom:1}   |  map {bbox:[[w,s],[e,n]]} or {center:[lon,lat], zoom}
//              optional move:{dur:0.9} (seconds), whip:true (fast move + motion streak)
//   highlight: [{country:"Mongolia", color:"coral"|"yellow"|"ice"|"green"|"#hex", outline:true}]   ([] clears)
//   dim:       0..0.7 darkens all other land
//   circle:    {center:[lon,lat], radius_km:4000, draw:0.8, fill:true, color:"yellow"}  (null clears)
//   move:      {country:"Greenland", to:[lon,lat], dur:1.6}   true-size move (map scene, Mercator)
//   labels:    [{text:"GREENLAND", at:"Greenland" | [lon,lat] | "@moved", dy:0}]   (this beat only)
//   pulse:     [lon,lat] or "Country"                                                  (this beat only)
//   big:       {text:"14×", y:640, color:"yellow", size:190}                           (this beat only)
//   counter:   {from:0, to:4300000000, format:"compact"|"int", suffix:"PEOPLE", y:600}  (this beat only)
//   quiz:      {country:"Italy", level:"EASY", color:"green"} silhouette + timer; {country, reveal:true} flies to it
//   follow:    {line:"Map Lies #3 tomorrow"}  follow card from this beat on
//   flash:     true  white flash on the first word
// Quiz progress: in a reel with quiz reveals, every country revealed in an earlier-dated quiz script (scripts/*.script.json)
// stays marked on the globe, this reel's answers join the set when revealed, and a "N/193 FOUND" pill counts them.
// The pool is the 193 UN member states (data/un_members.json). Repeating a found country stops the render.
// A quiz that was never posted must be renamed (e.g. to *.dropped.json) so its countries count as unfound again.
const fs = require('fs');
const path = require('path');
const L = require('./lib');
const X = require('./fx');
const { W, H, C, d3, clamp, lerp, easeOut, easeInOut, easeOutBack } = L;

const COLORS = { yellow: C.yellow, coral: C.coral, ice: C.ice, green: '#3DDC97', white: '#ffffff', sub: C.sub };
const col = c => (c ? COLORS[c] || c : C.yellow);
const FOUND = '#35D0BA';
// regions by ISO 3166 numeric code (stable across map versions); transcontinental Russia/Turkey/Kazakhstan left out
const REGIONS = {
  Africa: '012 024 204 072 854 108 120 132 140 148 174 178 180 384 262 818 226 232 748 231 266 270 288 324 624 404 426 430 434 450 454 466 478 480 504 508 516 562 566 646 678 686 690 694 706 710 728 729 834 768 788 800 894 716 732'.split(' '),
  Europe: '008 020 040 112 056 070 100 191 203 208 233 246 250 276 300 348 352 372 380 428 438 440 442 470 498 492 499 528 807 578 616 620 642 674 688 703 705 724 752 756 804 826 336'.split(' '),
  'South America': '032 068 076 152 170 218 328 600 604 740 858 862'.split(' '),
};
const cache = {};
// parts of one country, cut by the centroid of each polygon: {of, lon:[min,max], lat:[min,max]}
const PARTS = {
  'Contiguous USA': { of: 'United States of America', lon: [-126, -60], lat: [23, 50] },
  'Alaska': { of: 'United States of America', lon: [-180, -129], lat: [50, 72], also: { lon: [170, 180], lat: [50, 56] } },
  'Mainland Australia': { of: 'Australia', lon: [112, 154.5], lat: [-40, -10] },
  'Mainland Norway': { of: 'Norway', lon: [4, 32], lat: [57, 72] },   // without Svalbard and Jan Mayen
  'Mainland New Zealand': { of: 'New Zealand', lon: [165, 179], lat: [-48, -34] },   // North, South and Stewart Island (no Chathams, subantarctic islands, Tokelau)
  'Australia and Tasmania': { of: 'Australia', lon: [112, 155], lat: [-44, -9] },   // without Macquarie Island (quiz silhouette)
};
function partOf(spec) {
  const src = L.byName(spec.of), polys = src.geometry.type === 'MultiPolygon' ? src.geometry.coordinates : [src.geometry.coordinates];
  const inBox = (c, b) => c[0] >= b.lon[0] && c[0] <= b.lon[1] && c[1] >= b.lat[0] && c[1] <= b.lat[1];
  const keep = polys.filter(p => { const c = d3.geoCentroid({ type: 'Polygon', coordinates: p }); return inBox(c, spec) || (spec.also && inBox(c, spec.also)); });
  return { type: 'Feature', id: src.id, properties: { name: spec.name }, geometry: { type: 'MultiPolygon', coordinates: keep } };
}
// name of a country (Natural Earth short name, e.g. "United States of America", "Dem. Rep. Congo"), a region above,
// a part above, or an array of names → GeoJSON feature / feature collection
const country = name => {
  const key = Array.isArray(name) ? name.join('|') : name;
  if (cache[key]) return cache[key];
  let f;
  if (Array.isArray(name)) f = { type: 'FeatureCollection', features: name.map(n => country(n)) };
  else if (REGIONS[name]) f = { type: 'FeatureCollection', features: L.countries50.filter(c => REGIONS[name].includes(c.id) || (name === 'Africa' && c.properties.name === 'Somaliland') || (name === 'Europe' && c.properties.name === 'Kosovo')) };
  else if (PARTS[name]) f = partOf({ ...PARTS[name], name });
  else if (/^Antipode of /.test(name)) f = antipode(country(name.slice(12)), name);   // the place straight through the Earth (mirror image)
  else f = L.byName(name);
  if (!f) {
    const near = L.countries50.map(c => c.properties.name).filter(n => n.toLowerCase().includes(String(name).toLowerCase().slice(0, 4)));
    throw new Error(`country not in map data: ${name}${near.length ? ' – did you mean: ' + near.join(', ') : ''}`);
  }
  return (cache[key] = f);
};

// antipode of a feature: every point goes to (lon ± 180, -lat). The antipodal map flips orientation, so rings are reversed
// (else d3 would fill the rest of the sphere).
function antipode(src, name) {
  const pt = ([lon, lat]) => [lon > 0 ? lon - 180 : lon + 180, -lat];
  const geom = g => g.type === 'Polygon' ? { type: 'Polygon', coordinates: g.coordinates.map(r => r.map(pt).reverse()) }
    : g.type === 'MultiPolygon' ? { type: 'MultiPolygon', coordinates: g.coordinates.map(p => p.map(r => r.map(pt).reverse())) } : g;
  if (src.type === 'FeatureCollection') return { type: 'FeatureCollection', features: src.features.map(x => antipode(x, name)) };
  return { type: 'Feature', id: src.id, properties: { name }, geometry: geom(src.geometry) };
}
// ---------------------------------------------------------------- true-size move (from reel1)
const toVec = ([lon, lat]) => { const l = lon * Math.PI / 180, p = lat * Math.PI / 180; return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)]; };
const toLL = ([x, y, z]) => [Math.atan2(y, x) * 180 / Math.PI, Math.asin(clamp(z, -1, 1)) * 180 / Math.PI];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function mover(from, to, t) {      // keeps north up: shift longitude, then slide along the meridian
  const dLon = (to[0] - from[0]) * t, dLat = (to[1] - from[1]) * t, lon1 = from[0] + dLon;
  const k = [-Math.sin(lon1 * Math.PI / 180), Math.cos(lon1 * Math.PI / 180), 0];
  const th = -dLat * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
  return ([lon, lat]) => { const v = toVec([lon + dLon, lat]); const kv = cross(k, v), kd = dot(k, v); return toLL([0, 1, 2].map(i => v[i] * c + kv[i] * s + k[i] * kd * (1 - c))); };
}
const mapCoords = (geom, fn) => { const m = c => (typeof c[0] === 'number' ? fn(c) : c.map(m)); return { ...geom, coordinates: m(geom.coordinates) }; };

// ---------------------------------------------------------------- cameras
const GLOBE_R = 470, CY = 990;
// the bbox is fitted between the title header and the captions (y 420–1210), so captions never cover the subject
function mapCamFromBox(box) {
  const p = d3.geoMercator().fitExtent([[60, 420], [1020, 1210]], { type: 'MultiPoint', coordinates: [box[0], box[1], [box[0][0], box[1][1]], [box[1][0], box[0][1]]] });
  return { center: p.invert([540, 965]), scale: p.scale() };
}
function camOf(scene, spec) {
  if (!spec) return null;
  if (scene === 'map') {
    if (spec.bbox) return mapCamFromBox(spec.bbox);
    return { center: spec.center, scale: 330 * (spec.zoom || 1) };
  }
  return { center: spec.center, scale: GLOBE_R * (spec.zoom || 1) };
}
function countryCam(feat) {            // globe camera that frames one country
  const c = d3.geoCentroid(feat), b = d3.geoBounds(feat);
  const span = Math.max(d3.geoDistance([b[0][0], c[1]], [b[1][0], c[1]]), d3.geoDistance([c[0], b[0][1]], [c[0], b[1][1]]), 0.02);
  return { center: c, scale: clamp(560 / span, GLOBE_R * 0.9, 9000) };
}

// ---------------------------------------------------------------- build per-beat state
function buildStates(script, tl) {
  const scene = script.scene || 'globe';
  const st = []; let prev = { cam: null, highlight: [], circle: null, dim: 0, moved: null, follow: null, moon: null, orbit: null, lines: [] };
  tl.beats.forEach((b, i) => {
    const sh = b.show || {};
    const s = { ...prev, beat: b, labels: sh.labels || [], pulse: sh.pulse || null, big: sh.big || null, counter: sh.counter || null,
      quiz: sh.quiz || null, split: sh.split || null, flash: !!sh.flash, whip: !!(sh.camera && sh.camera.whip), place: sh.place || null };
    s.prevCam = prev.cam;
    if (sh.camera) s.cam = camOf(scene, sh.camera);
    if (sh.quiz && sh.quiz.reveal) s.cam = countryCam(country(sh.quiz.country));
    if (!s.cam) s.cam = prev.cam || camOf(scene, { center: [0, 20], zoom: 1 });
    s.moveDur = Math.round(((sh.camera && sh.camera.move && sh.camera.move.dur) || (s.whip ? 0.35 : 0.9)) * 30);
    if (sh.highlight) s.highlight = sh.highlight;
    if ('circle' in sh) s.circle = sh.circle;
    if (sh.line) s.lines = [...(prev.lines || []), { ...sh.line, s: b.s }];
    if ('lines' in sh && !(sh.lines || []).length) s.lines = [];
    if ('moon' in sh) s.moon = sh.moon ? { ...sh.moon, s: b.s } : null;
    if ('orbit' in sh) s.orbit = sh.orbit ? { ...sh.orbit, s: (prev.orbit && sh.orbit.keep) ? prev.orbit.s : b.s } : null;
    s.prevMoon = prev.moon;
    if ('dim' in sh) s.dim = sh.dim;
    if (sh.follow) s.follow = { ...sh.follow, s: b.s };
    if (sh.move) {
      const feat = country(sh.move.country);
      const from = prev.moved && prev.moved.name === sh.move.country ? prev.moved.to : d3.geoCentroid(feat);
      s.moving = { feat, name: sh.move.country, origin: (prev.moved && prev.moved.origin) || d3.geoCentroid(feat), from, to: sh.move.to, s: b.s, dur: Math.round((sh.move.dur || 1.6) * 30) };
      s.moved = { name: sh.move.country, feat, origin: s.moving.origin, to: sh.move.to };
    } else s.moving = null;
    s.prevHighlight = prev.highlight;
    st.push(s);
    prev = s;
  });
  return st;
}

// ---------------------------------------------------------------- moon & orbit (globe scene)
// a procedural moon disc (no photo): lit sphere, dark maria, craters
const MARIA = [[-0.28, -0.22, 0.34, 0.26], [0.18, -0.3, 0.22, 0.17], [0.1, 0.12, 0.3, 0.2], [-0.32, 0.28, 0.18, 0.14], [0.36, 0.1, 0.14, 0.2]];
const CRATERS = [[0.42, 0.5, 0.09], [-0.5, -0.05, 0.07], [0.05, 0.62, 0.06], [-0.1, -0.6, 0.05], [0.55, -0.35, 0.06], [-0.6, 0.45, 0.05], [0.25, 0.32, 0.04], [-0.2, 0.05, 0.05], [0.68, 0.12, 0.04], [-0.42, -0.5, 0.04], [0.1, -0.1, 0.03], [0.4, -0.62, 0.035]];
function moonDisc(ctx, x, y, r, { alpha = 1, glow = 34 } = {}) {
  if (r <= 0.5 || alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.shadowColor = 'rgba(230,236,255,0.65)'; ctx.shadowBlur = glow;
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.02);
  g.addColorStop(0, '#f1f2f5'); g.addColorStop(0.6, '#b9bdc6'); g.addColorStop(1, '#6f7482');
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.clip();
  ctx.fillStyle = 'rgba(88,94,110,0.38)';
  MARIA.forEach(([dx, dy, rx, ry]) => { ctx.beginPath(); ctx.ellipse(x + dx * r, y + dy * r, rx * r, ry * r, 0.4, 0, 6.283); ctx.fill(); });
  CRATERS.forEach(([dx, dy, rr]) => {
    ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, rr * r, 0, 6.283); ctx.fillStyle = 'rgba(70,74,88,0.42)'; ctx.fill();
    ctx.beginPath(); ctx.arc(x + dx * r + rr * r * 0.18, y + dy * r + rr * r * 0.18, rr * r, -2.4, 0.8); ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = Math.max(1, r * 0.012); ctx.stroke();
  });
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
}
// screen position and radius of a cap of radius_km around [lon,lat]
function capScreen(proj, at, km) {
  const c = proj(at); if (!c) return null;
  const ring = d3.geoCircle().center(at).radius(km / 6371 * 180 / Math.PI).precision(10)().coordinates[0];
  const ok = ring.map(p => proj(p)).filter(Boolean); if (!ok.length) return null;
  return { x: c[0], y: c[1], r: ok.reduce((a, p) => a + Math.hypot(p[0] - c[0], p[1] - c[1]), 0) / ok.length };
}
function drawMoon(ctx, f, s, proj, path) {
  const m = s.moon; if (!m) return;
  const km = m.radius_km || 1737.4;
  const spaceDisc = sp => ({ x: sp[0], y: sp[1], r: proj.scale() * km / 6371 });
  if (!m.at) {           // floating in space next to the globe, true scale
    const d = spaceDisc(m.space || [840, 520]);
    const k = s.prevMoon ? 1 : easeOutBack(clamp((f - m.s + 2) / 10));
    moonDisc(ctx, d.x, d.y, d.r * k, { alpha: clamp((f - m.s + 2) / 5) });
    return;
  }
  const target = capScreen(proj, m.at, km);
  const t = s.prevMoon && !s.prevMoon.at ? easeInOut(clamp((f - m.s) / ((m.dur || 1.4) * 30))) : 1;
  if (t < 1 && target) {
    const a = spaceDisc(s.prevMoon.space || [840, 520]);
    moonDisc(ctx, lerp(a.x, target.x, t), lerp(a.y, target.y, t), lerp(a.r, target.r, t), { glow: 40 });
    return;
  }
  // landed: the moon as a cap of the same radius on the globe surface
  const cap = d3.geoCircle().center(m.at).radius(km / 6371 * 180 / Math.PI).precision(1)();
  if (!target) return;
  ctx.save(); ctx.globalAlpha = m.alpha != null ? m.alpha : 0.9;
  ctx.beginPath(); path(cap); ctx.clip();
  moonDisc(ctx, target.x, target.y, target.r * 1.04, { glow: 0 });
  ctx.restore();
  ctx.save(); ctx.beginPath(); path(cap); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; ctx.shadowColor = '#fff'; ctx.shadowBlur = 18; ctx.stroke(); ctx.restore();
}
// a satellite orbit ring around the globe (true altitude), with the satellite moving along it
function drawOrbit(ctx, f, s, proj) {
  const o = s.orbit; if (!o) return;
  const [cx, cy] = proj.translate(), r = proj.scale();
  const rx = r * (1 + (o.alt_km || 400) / 6371) * 1.0, ry = rx * (o.tilt || 0.28), rot = o.rot || -0.22;
  const draw = clamp((f - o.s + 2) / 14);
  const P = a => { const x = rx * Math.cos(a), y = ry * Math.sin(a); return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]; };
  const hidden = (a, p) => Math.sin(a) < 0 && Math.hypot(p[0] - cx, p[1] - cy) < r;   // back half behind the globe
  const color = col(o.color || 'ice');
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.shadowColor = color; ctx.shadowBlur = 16;
  const N = 220, upto = Math.floor(N * draw);
  ctx.beginPath(); let pen = false;
  for (let i = 0; i <= upto; i++) {
    const a = (i / N) * Math.PI * 2, p = P(a);
    if (hidden(a, p)) { pen = false; continue; }
    if (!pen) { ctx.moveTo(p[0], p[1]); pen = true; } else ctx.lineTo(p[0], p[1]);
  }
  ctx.stroke(); ctx.restore();
  // the satellite
  const a = (o.phase || 0.9) + (f - o.s) / (o.speed || 40), p = P(a);
  if (draw >= 1 && !hidden(a, p)) {
    ctx.save(); ctx.fillStyle = '#fff'; ctx.shadowColor = color; ctx.shadowBlur = 24;
    ctx.translate(p[0], p[1]); ctx.rotate(rot); ctx.scale(1.5, 1.5);
    ctx.fillRect(-16, -3, 32, 6); ctx.fillStyle = color; ctx.fillRect(-26, -9, 9, 18); ctx.fillRect(17, -9, 9, 18);
    ctx.restore();
    if (o.label) X.label(ctx, o.label, p[0], p[1] - 62, { size: 40, color: '#fff', alpha: clamp((f - o.s - 10) / 6) });
  }
}

// ---------------------------------------------------------------- reel
function makeReel(scriptFile, timelineFile) {
  const script = JSON.parse(fs.readFileSync(scriptFile, 'utf8'));
  const tl = X.loadTimeline(timelineFile);
  // visuals come from the script (so they can be edited without re-recording the voice); timing from the timeline
  const byId = Object.fromEntries((script.beats || []).map(b => [b.id, b]));
  tl.beats.forEach(b => { const sb = byId[b.id]; if (sb) { b.show = sb.show; b.reveal = sb.reveal; b.sfx = sb.sfx; } });
  const scene = script.scene || 'globe';
  const states = buildStates(script, tl);
  const starts = tl.beats.slice(1).map(b => b.s);
  const loop = script.loop !== false;
  const last = tl.beats[tl.beats.length - 1];
  const featOf = h => country(h.country);

  // ---- quiz progress across reels
  const revealNames = sc => (sc.beats || []).map(x => x.show && x.show.quiz).filter(q => q && q.reveal).map(q => q.country);
  const PROG = (() => {
    const mine = revealNames(script);
    if (!mine.length || script.progress === false) return null;
    const date = String(script.name || '').slice(0, 10), dir = path.dirname(scriptFile), before = [];
    fs.readdirSync(dir).filter(n => n.endsWith('.script.json') && n.slice(0, 10) < date).sort().forEach(n => {
      let sc; try { sc = JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')); } catch (err) { return; }
      revealNames(sc).forEach(c => { if (!before.some(x => x.name === c)) before.push({ name: c, from: n }); });
    });
    const pool = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'un_members.json'), 'utf8'));
    mine.forEach(c => {
      if (!pool.names.includes(c)) throw new Error(`quiz country is not in the pool of UN member states (kit/data/un_members.json): ${c}`);
      const dup = before.find(x => x.name === c);
      if (dup) throw new Error(`quiz country was already found in ${dup.from}: ${c}. Pick one that is still unfound.`);
    });
    return { before: before.map(x => x.name), total: pool.total };
  })();
  const revealsHere = PROG ? states.filter(x => x.quiz && x.quiz.reveal).map(x => ({ name: x.quiz.country, s: x.beat.s })) : [];
  const lastReveal = revealsHere.length ? revealsHere[revealsHere.length - 1].s : Infinity;
  const TICK = 12;   // the counter ticks up shortly after the country name pops
  const foundAt = f => (PROG ? PROG.before.length + revealsHere.filter(r => f >= r.s + TICK).length : 0);
  function drawFound(ctx, f, s, path) {
    if (!PROG) return;
    const cur = s.quiz && s.quiz.reveal ? s.quiz.country : null, hl = new Set((s.highlight || []).map(h => h.country));
    const list = [...PROG.before, ...revealsHere.filter(r => r.name !== cur && f >= r.s).map(r => r.name)];
    ctx.save();
    list.forEach(n => {
      if (hl.has(n)) return;
      ctx.beginPath(); path(country(n));
      ctx.globalAlpha = 0.34; ctx.fillStyle = FOUND; ctx.fill();
      ctx.globalAlpha = 0.9; ctx.lineWidth = 2; ctx.strokeStyle = FOUND; ctx.stroke();
    });
    ctx.restore();
  }
  function drawProgress(ctx, f, s, b, fade) {
    if (!PROG || fade <= 0) return;
    const onReveal = s.quiz && s.quiz.reveal, after = f >= lastReveal && !s.quiz;
    if (!onReveal && !after) return;
    const n = foundAt(f), justTicked = revealsHere.find(r => f >= r.s + TICK && f < r.s + TICK + 10);
    const pop = justTicked ? 1 + 0.22 * (1 - easeOut(clamp((f - justTicked.s - TICK) / 10))) : 1;
    const y = onReveal ? 378 : 470, size = onReveal ? 32 : 44;
    const alpha = fade * (onReveal ? clamp((f - b.s - 4) / 6) : 1);
    ctx.save(); ctx.translate(540, y); ctx.scale(pop, pop); ctx.translate(-540, -y);
    L.chip(ctx, `${n}/${PROG.total} FOUND`, 540, y, { bg: FOUND, size, alpha });
    ctx.restore();
    if (after) {   // the long way to go: a thin bar of all 193
      const bw = 520, x0 = 540 - bw / 2, by = y + 58;
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; L.roundRect(ctx, x0, by, bw, 12, 6); ctx.fill();
      ctx.fillStyle = FOUND; ctx.shadowColor = FOUND; ctx.shadowBlur = 14; L.roundRect(ctx, x0, by, Math.max(12, bw * n / PROG.total), 12, 6); ctx.fill();
      ctx.restore();
    }
  }

  function camAt(f, si) {
    const s = states[si];
    if (!s.prevCam || si === 0) return s.cam;
    const t = clamp((f - s.beat.s + (s.whip ? 3 : 4)) / s.moveDur);
    if (t >= 1) return s.cam;
    const e = easeInOut(t);
    if (scene === 'globe') return X.fly(e, s.prevCam, s.cam);
    return { center: [lerp(s.prevCam.center[0], s.cam.center[0], e), lerp(s.prevCam.center[1], s.cam.center[1], e)], scale: Math.exp(lerp(Math.log(s.prevCam.scale), Math.log(s.cam.scale), e)) };
  }

  // the camera never stops: beat kick + push-in through every beat + slow orbit
  function projFor(cam, f) {
    const b = tl.beatAt(f), len = Math.max(1, (b.next || tl.frames) - b.s);
    const k = X.punch(f, starts, 0.03, 12) * (1 + 0.06 * easeOut(clamp((f - b.s) / len)));
    const [dx, dy] = X.drift(f, 10);
    const orbit = [3.2 * Math.sin(f / 46), 1.8 * Math.cos(f / 58)];
    if (scene === 'globe') return d3.geoOrthographic().scale(cam.scale * k).translate([540 + dx, CY + dy]).rotate([-cam.center[0] + orbit[0] * Math.min(1, GLOBE_R / cam.scale), -cam.center[1] + (8 + orbit[1]) * Math.min(1, GLOBE_R / cam.scale)]).clipAngle(90);
    return d3.geoMercator().scale(cam.scale * k).center(cam.center).translate([540 + dx * 1.6, 965 + dy * 1.6]);
  }

  function stateIndex(f) { let i = 0; tl.beats.forEach((b, j) => { if (f >= b.s - 2) i = j; }); return i; }

  function drawQuizSilhouette(ctx, f, s) {
    const q = s.quiz, feat = country(q.shape || q.country), b = s.beat;   // shape: optional part for the silhouette (e.g. without far-off islands)
    const proj = d3.geoMercator().fitExtent([[150, 470], [930, 1180]], feat);
    const p = d3.geoPath(proj, ctx);
    // the opening silhouette is already on the cover (frame 0): show it settled from the first frame, no fade or pop (no flicker on the loop)
    const age = states.indexOf(s) === 0 ? Math.max(f - b.s, 8) : f - b.s, prog = clamp((f - b.s) / Math.max(1, b.next - b.s));
    const k = (0.85 + 0.15 * easeOutBack(clamp(age / 8))) * (1 + 0.1 * prog), sway = Math.sin(f / 14) * 0.03;   // keeps moving while viewers think
    X.RELIEF.canvas = X.reliefCanvas(proj, 'map');
    ctx.save(); ctx.translate(540, 825); ctx.scale(k, k); ctx.rotate(sway); ctx.translate(-540, -825);
    X.highlight(ctx, p, feat, { color: '#EEF3FF', glow: 46, lift: 0, depth: 16, alpha: clamp(age / 6) });
    ctx.restore();
    const cds = b.words.filter(w => w.cd);
    if (cds.length) drawCountdown(ctx, f, s, cds);
    else {   // timer bar over the beat
      const t = clamp((f - b.s) / Math.max(1, b.next - b.s));
      const bw = 700, x0 = 540 - bw / 2, y = 1180;
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.14)'; L.roundRect(ctx, x0, y, bw, 16, 8); ctx.fill();
      ctx.fillStyle = col(q.color); ctx.shadowColor = col(q.color); ctx.shadowBlur = 16; L.roundRect(ctx, x0, y, Math.max(16, bw * (1 - t)), 16, 8); ctx.fill(); ctx.restore();
    }
    // level chip only once the big cover title has collapsed into the header (else they overlap)
    if (q.level) L.chip(ctx, q.level, 540, 420, { bg: col(q.color), size: 34, alpha: clamp((f - 40) / 6) });
  }

  // spoken "Three. Two. One." shown as big digits in a ring that empties with each second
  const DIG = { three: 3, two: 2, one: 1, four: 4, five: 5 };
  function drawCountdown(ctx, f, s, cds) {
    const b = s.beat; let k = -1;
    cds.forEach((w, i) => { if (f >= w.s - 2) k = i; });
    if (k < 0) return;
    const w = cds[k], n = DIG[String(w.raw || w.w).toLowerCase().replace(/[^a-z]/g, '')] || cds.length - k;
    const age = f - (w.s - 2), end = cds[k + 1] ? cds[k + 1].s - 2 : b.next, span = Math.max(8, end - (w.s - 2));
    const c = col((s.quiz && s.quiz.color) || (s.split && s.split.cd_color) || 'yellow'), y = s.split ? 1270 : 1300, R = 122;
    ctx.save(); ctx.globalAlpha = clamp(age / 3);
    ctx.fillStyle = 'rgba(6,10,24,0.55)'; ctx.beginPath(); ctx.arc(540, y, R, 0, 6.283); ctx.fill();
    ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.arc(540, y, R, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.arc(540, y, R, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - clamp(age / span))); ctx.stroke();
    ctx.restore();
    X.heroText(ctx, String(n), 540, y + 8, { size: 180, color: c, alpha: clamp(age / 2), pop: 1 + 0.5 * (1 - easeOut(clamp(age / 7))) });
    if (age < 12) X.burst(ctx, 540, y, age * 1.5, c, 0.38);
  }

  // ---- split screen "pick a side": show.split = { left:{country, color, label}, right:{...}, lit:'left'|'right'|'both'|'none',
  //      win:'left'|'right', vanish:'Country' (hidden detail: gone from the map during the countdown's middle numbers) }
  // Both halves use ONE Mercator scale, so the sizes look the way a normal map shows them (the trap), until the reveal.
  const splitScales = new Map();
  function splitScale(sp) {
    const key = sp.left.country + '|' + sp.right.country;
    if (!splitScales.has(key)) {
      let sc = Infinity;
      [sp.left, sp.right].forEach(d => {
        const feat = country(d.country), p = d3.geoMercator().scale(1).center(d3.geoCentroid(feat)).translate([0, 0]);
        const bb = d3.geoPath(p).bounds(feat);
        sc = Math.min(sc, 420 / (bb[1][0] - bb[0][0]), 560 / (bb[1][1] - bb[0][1]));
      });
      splitScales.set(key, sc);
    }
    return splitScales.get(key);
  }
  const sideOn = (sp, side) => (sp ? (sp.win ? (sp.win === side ? 1 : 0) : (sp.lit === 'both' || sp.lit === side ? 1 : 0)) : 1);
  function drawSplit(ctx, f, s) {
    const sp = s.split, b = s.beat, si = states.indexOf(s), prevSp = si > 0 ? states[si - 1].split : null;
    const S = splitScale(sp), age = f - b.s, prog = clamp(age / Math.max(1, b.next - b.s)), tt = easeOut(clamp((age + 2) / 6));
    const cds = b.words.filter(w => w.cd);
    const vanishNow = sp.vanish && cds.length >= 2 && f >= cds[1].s - 1 && f < cds[cds.length - 1].e + 4;
    ['left', 'right'].forEach((side, i) => {
      const d = sp[side], feat = country(d.country), x0 = i * 540, cx = x0 + 270, c = col(d.color);
      const was = sideOn(prevSp, side), now = sideOn(sp, side), on = lerp(was, now, tt);
      const k = X.punch(f, starts, 0.025, 12) * (1 + 0.05 * easeOut(prog)), [dx, dy] = X.drift(f + i * 40, 8);
      const proj = d3.geoMercator().scale(S * k).center(d3.geoCentroid(feat)).translate([cx + dx, 880 + dy]);
      ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, 540, H); ctx.clip();
      const skip = vanishNow ? [country(sp.vanish)] : null;
      const path = X.flatMap(ctx, proj, { skip });
      const isWin = sp.win === side;
      X.highlight(ctx, path, feat, { color: c, glow: 30 + 30 * on, depth: 12 + (isWin ? 22 * easeOutBack(clamp(age / 14)) : 0) });
      // stage lights: beams from below sweep over the lit side
      if (on > 0.02) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let j = 0; j < 3; j++) {
          const a = -Math.PI / 2 + Math.sin(f / 22 + j * 2.1 + i) * 0.45, bx = cx + (j - 1) * 150, by = H + 40, len = 1500;
          const g = ctx.createLinearGradient(bx, by, bx + Math.cos(a) * len, by + Math.sin(a) * len);
          g.addColorStop(0, X.mix(c, c, 0, 0.20 * on)); g.addColorStop(1, X.mix(c, c, 0, 0));
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a - 0.09) * len, by + Math.sin(a - 0.09) * len); ctx.lineTo(bx + Math.cos(a + 0.09) * len, by + Math.sin(a + 0.09) * len); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      // the unlit side goes dark; a side that switches on flashes once
      if (on < 1) { ctx.fillStyle = `rgba(3,5,14,${0.66 * (1 - on)})`; ctx.fillRect(x0, 0, 540, H); }
      if (now > was) { ctx.fillStyle = `rgba(255,255,255,${0.22 * (1 - clamp(age / 7))})`; ctx.fillRect(x0, 0, 540, H); }
      // glowing frame on the lit side
      if (on > 0.02) {
        ctx.save(); ctx.globalAlpha = on; ctx.strokeStyle = c; ctx.lineWidth = 8; ctx.shadowColor = c; ctx.shadowBlur = 30;
        L.roundRect(ctx, x0 + 14, 470, 512, 790, 28); ctx.stroke(); ctx.restore();
      }
      ctx.restore();
      const pop = now > was ? 1 + 0.25 * (1 - easeOut(clamp(age / 8))) : 1;
      X.heroText(ctx, (d.label || d.country).toUpperCase(), cx, 1185, { size: 66, maxW: 460, color: c, alpha: 0.4 + 0.6 * on, pop });
      if (isWin) L.chip(ctx, 'BIGGER', cx, 545, { bg: c, size: 36, alpha: clamp(age / 6) });
    });
    // divider with a VS badge
    ctx.save(); const g = ctx.createLinearGradient(0, 470, 0, 1260);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(538, 470, 4, 790);
    if (!sp.win) {
      ctx.fillStyle = '#0A0F22'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.shadowColor = 'rgba(255,255,255,0.6)'; ctx.shadowBlur = 20;
      ctx.beginPath(); ctx.arc(540, 880, 54, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0; X.fitFont(ctx, 'VS', 46, 'IDBlack', 200); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('VS', 540, 883);
    }
    ctx.restore();
    if (cds.length) drawCountdown(ctx, f, s, cds);
  }

  // where a reveal happens on screen (for the burst)
  function revealPoint(s, proj) {
    if (s.quiz && s.quiz.reveal) { const p = proj(d3.geoCentroid(country(s.quiz.country))); if (p) return p; }
    if (s.split && s.split.win) return [s.split.win === 'left' ? 270 : 810, 880];
    if (s.big) return [s.big.x || 540, s.big.y || 640];
    if (s.counter) return [540, s.counter.y || 600];
    if (s.highlight && s.highlight.length) { const p = proj(d3.geoCentroid(featOf(s.highlight[s.highlight.length - 1]))); if (p) return p; }
    return [540, 900];
  }

  const coverF = script.cover_at != null ? Math.round(script.cover_at * 30) : 0;
  function draw(ctx, f0) {
    // Instagram shows frame 0 as the cover: render it from the cover moment, with the big title and no captions
    const isCover = f0 === 0 && coverF > 0;
    const f = isCover ? coverF : f0;
    const si = stateIndex(f), s = states[si], b = s.beat;
    let cam = camAt(f, si);
    const tail0 = last.e + 2;
    let loopT = 0;
    if (loop && f > tail0) { loopT = easeInOut(clamp((f - tail0) / Math.max(1, tl.frames - 1 - tail0))); cam = scene === 'globe' ? X.fly(loopT, cam, states[0].cam) : { center: [lerp(cam.center[0], states[0].cam.center[0], loopT), lerp(cam.center[1], states[0].cam.center[1], loopT)], scale: Math.exp(lerp(Math.log(cam.scale), Math.log(states[0].cam.scale), loopT)) }; }
    const proj = projFor(cam, f);
    const off = X.drift(f, 30);
    if (scene === 'globe' || s.quiz) X.space(ctx, f, off); else X.oceanBg(ctx);

    if (s.quiz && !s.quiz.reveal) {
      drawQuizSilhouette(ctx, f, s);
    } else if (s.split) {
      drawSplit(ctx, f, s);
    } else {
      const layers = (path, pr) => {
        if (s.circle) {
          const c = s.circle, cs = states.findIndex(x => x.circle === c), c0 = states[cs].beat.s;
          const circ = d3.geoCircle().center(c.center).radius(c.radius_km / 6371 * 180 / Math.PI).precision(1)();
          const drawT = easeOut(clamp((f - c0) / ((c.draw || 0.8) * 30)));
          if (c.fill !== false && drawT > 0.6) {
            ctx.save(); ctx.beginPath(); path(circ); ctx.clip();
            ctx.globalAlpha = clamp((drawT - 0.6) / 0.4);
            ctx.beginPath(); path(circ); ctx.fillStyle = 'rgba(255,200,61,0.10)'; ctx.fill();
            ctx.beginPath(); path(scene === 'globe' ? L.land110 : L.land50); ctx.fillStyle = col(c.color); ctx.fill();
            ctx.restore();
          }
          const ring = circ.coordinates[0], n = Math.max(2, Math.floor(ring.length * drawT));
          ctx.save(); ctx.shadowColor = col(c.color); ctx.shadowBlur = 26; ctx.beginPath(); path({ type: 'LineString', coordinates: ring.slice(0, n) });
          ctx.strokeStyle = col(c.color); ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
        }
        drawFound(ctx, f, s, path);
        // highlights: fade new in, old out
        const fadeIn = clamp((f - b.s + 2) / 8);
        const prevOnly = (s.prevHighlight || []).filter(h => !s.highlight.some(n => n.country === h.country));
        prevOnly.forEach(h => X.highlight(ctx, path, featOf(h), { color: col(h.color), alpha: 1 - fadeIn, relief: !/^Antipode of /.test(h.country) }));
        s.highlight.forEach(h => {
          const pw = (s.prevHighlight || []).find(p => p.country === h.country), was = !!pw;
          // depth: how far the tile rises (px). A change of depth between beats grows smoothly (e.g. a high plateau)
          const d1 = h.depth != null ? h.depth : 12, d0 = pw && pw.depth != null ? pw.depth : 12;
          const depth = was ? lerp(d0, d1, easeOutBack(clamp((f - b.s) / 16))) : d1;
          X.highlight(ctx, path, featOf(h), { color: col(h.color), alpha: was ? 1 : fadeIn, depth, relief: !/^Antipode of /.test(h.country) });
          if (h.outline) X.drawOn(ctx, pr, featOf(h), clamp((f - b.s) / 24), { color: '#fff', width: 3 });
        });
        // lines that draw themselves: parallels line:{lat, from, to} (from/to = longitudes) or meridians line:{lon, from, to} (from/to = latitudes)
        (s.lines || []).forEach(l => {
          const n = Math.max(2, Math.ceil(Math.abs(l.to - l.from) * 2)), t = easeInOut(clamp((f - l.s + 2) / ((l.draw || 1.2) * 30)));
          const at = v => (l.lon != null ? [l.lon, v] : [v, l.lat]);
          const pts = Array.from({ length: n + 1 }, (_, i) => at(lerp(l.from, l.to, i / n)));
          const k = t * n, full = Math.floor(k), part = pts.slice(0, full + 1);
          if (full < n) part.push(at(lerp(l.from, l.to, k / n)));
          if (part.length < 2) return;
          const c = col(l.color || 'yellow');
          ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = l.width || 5; ctx.lineCap = 'round'; ctx.shadowColor = c; ctx.shadowBlur = 18;
          if (l.dash) ctx.setLineDash(l.dash);
          ctx.beginPath(); path({ type: 'LineString', coordinates: part }); ctx.stroke(); ctx.restore();
          const head = pr(part[part.length - 1]);
          if (head && t < 1) { ctx.save(); ctx.fillStyle = '#fff'; ctx.shadowColor = c; ctx.shadowBlur = 24; ctx.beginPath(); ctx.arc(head[0], head[1], 9, 0, 6.283); ctx.fill(); ctx.restore(); }
        });
        if (s.quiz && s.quiz.reveal) {
          const feat = country(s.quiz.country);
          X.highlight(ctx, path, feat, { color: col(s.quiz.color || 'yellow'), alpha: clamp((f - b.s) / 6) });
          X.drawOn(ctx, pr, feat, clamp((f - b.s) / 18), { color: '#fff', width: 4 });
        }
      };
      let path;
      if (scene === 'globe' || (s.quiz && s.quiz.reveal)) {
        path = X.globe(ctx, proj, { layers });
        drawOrbit(ctx, f, s, proj);
        drawMoon(ctx, f, s, proj, path);
      } else {
        const skip = s.moved ? [s.moved.feat] : null;
        path = X.flatMap(ctx, proj, { skip, dim: s.dim });
        layers(path, proj);
      }
      // true-size move (map scene)
      if (s.moved && scene === 'map') {
        const mv = s.moving, feat = s.moved.feat;
        const t = mv ? easeInOut(clamp((f - mv.s) / mv.dur)) : 1;
        const from = mv ? mv.from : s.moved.to, to = s.moved.to;
        const cur = d3.geoInterpolate(from, to)(t);
        const fn = mover(s.moved.origin, cur, 1);
        const g = { type: 'Feature', geometry: mapCoords(feat.geometry, fn) };
        ctx.save(); ctx.setLineDash([12, 10]); ctx.beginPath(); path(feat); ctx.strokeStyle = 'rgba(143,216,255,0.85)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
        X.highlight(ctx, path, g, { color: C.ice, glow: 40, lift: 6, relief: false });
        s._movedNow = d3.geoCentroid(g);
      }
      // true-size copies placed somewhere else (this beat only): place:[{country, to:[lon,lat], color}]
      (s.place || []).forEach(pl => {
        const feat = country(pl.country), fn = mover(d3.geoCentroid(feat), pl.to, 1);
        const g = { type: 'Feature', geometry: feat.type === 'FeatureCollection' ? { type: 'GeometryCollection', geometries: feat.features.map(x => mapCoords(x.geometry, fn)) } : mapCoords(feat.geometry, fn) };
        const t = easeOutBack(clamp((f - b.s + 2) / 9));
        const c = proj(pl.to);
        ctx.save(); if (c) { ctx.translate(c[0], c[1]); ctx.scale(t, t); ctx.translate(-c[0], -c[1]); }
        X.highlight(ctx, path, g, { color: col(pl.color || 'coral'), glow: 36, lift: 4, alpha: clamp((f - b.s + 2) / 5), relief: false });
        ctx.restore();
      });
      // labels & pulses
      s.labels.forEach(lb => {
        const at = lb.xy ? null : lb.at === '@moved' ? s._movedNow : (typeof lb.at === 'string' ? d3.geoCentroid(country(lb.at)) : lb.at);
        const p = lb.xy || (at && proj(at));   // xy: fixed screen position (e.g. something floating in space)
        if (p) X.label(ctx, lb.text, p[0], p[1] + (lb.dy || 0), { alpha: clamp((f - b.s) / 6), size: lb.size || 38, color: lb.color ? col(lb.color) : '#fff' });
      });
      if (s.pulse) {
        const list = Array.isArray(s.pulse) && (Array.isArray(s.pulse[0]) || typeof s.pulse[0] === 'object') ? s.pulse : [s.pulse];
        list.forEach(pu => { const at = typeof pu === 'string' ? d3.geoCentroid(country(pu)) : (Array.isArray(pu) ? pu : pu.at); const p = proj(at); if (p) X.pulse(ctx, p[0], p[1], f, pu.color ? col(pu.color) : C.yellow); });
      }
    }
    if (s.whip && f >= b.s - 3 && f < b.s - 3 + s.moveDur) {   // motion streak on the picture only, never on text
      const c0 = projFor(camAt(f - 1, si), f - 1)(s.cam.center) || [540, 960], c1 = proj(s.cam.center) || [540, 960];
      X.streak(ctx, (c1[0] - c0[0]) * 0.8, (c1[1] - c0[1]) * 0.8, 6);
    }
    // hero numbers / words
    if ((b.reveal || (s.quiz && s.quiz.reveal)) && !isCover) {
      const rp = revealPoint(s, proj), c = s.quiz ? col(s.quiz.color || 'yellow') : col((s.big && s.big.color) || (s.counter && s.counter.color) || 'yellow');
      X.burst(ctx, rp[0], rp[1], f - b.s - 1, c);
    }
    const sweep = clamp((f - b.s - 5) / 16);
    if (s.big) X.heroText(ctx, s.big.text, s.big.x || 540, s.big.y || 640, { maxW: s.big.maxW || 960, size: s.big.size || 190, color: col(s.big.color), pop: 0.6 + 0.4 * easeOutBack(clamp((f - b.s) / 7)), alpha: clamp((f - b.s) / 3), sweep });
    if (s.counter) { const c = s.counter; const txt = X.countText(f, b.s, b.s + Math.max(12, Math.round((b.e - b.s) * 0.75)), c.from || 0, c.to, c.format) + (c.suffix || ''); X.heroText(ctx, txt, 540, c.y || 600, { size: c.size || 110, color: col(c.color), alpha: clamp((f - b.s) / 3) }); }
    if (s.quiz && s.quiz.reveal) X.heroText(ctx, (s.quiz.label || s.quiz.country).toUpperCase(), 540, 470, { size: 130, color: col(s.quiz.color || 'yellow'), pop: 0.5 + 0.5 * easeOutBack(clamp((f - b.s) / 8)), alpha: clamp((f - b.s) / 3), sweep });

    // quiz loop: the opening silhouette (frame 0 / cover) fades back in over space, so the last frame flows into the first
    if (loop && loopT > 0 && !isCover && !s.quiz && states[0].quiz && !states[0].quiz.reveal && script.quiz_loop !== false) {
      const a = clamp((loopT - 0.3) / 0.6);
      if (a > 0) { const f0 = coverF || 0; ctx.save(); ctx.globalAlpha = a; X.space(ctx, f0, X.drift(f0, 30)); drawQuizSilhouette(ctx, f0, states[0]); ctx.restore(); }
    }
    drawProgress(ctx, f, s, b, isCover ? 0 : 1 - clamp((loopT - 0.3) / 0.2));
    // legibility gradient at the top, title, captions, follow card
    const g = ctx.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, 'rgba(4,6,15,0.92)'); g.addColorStop(1, 'rgba(4,6,15,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 420);
    L.watermark(ctx, 0.7);
    const collapse = Math.max(12, Math.min(tl.beats[0].e, 30));
    let titleF = f;
    if (loop && loopT > 0) titleF = Math.round(lerp(f, 0, loopT));   // title grows back for the loop
    X.titleCard(ctx, isCover || (loop && loopT > 0.5) ? 0 : titleF, { title: script.title, chip: script.chip, collapse });
    if (!isCover && !(loop && loopT > 0.6)) X.captions(ctx, f, tl, { accent: col(script.caption_accent || 'yellow'), skip: ch => ch.words.some(w => w.cd) });
    const fol = s.follow; if (!isCover && fol && !(loop && loopT > 0.5)) X.followChip(ctx, f, fol.s, { line: fol.line });
    X.vignette(ctx, 0.5);
    X.grain(ctx, f, 0.05);
    if (s.flash) X.flash(ctx, 0.55 * (1 - clamp((f - b.s) / 6)));
  }
  return { script, tl, frames: tl.frames, draw, states };
}

module.exports = { makeReel, mover, mapCoords, countryCam, country, REGIONS };
