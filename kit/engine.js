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
const fs = require('fs');
const path = require('path');
const L = require('./lib');
const X = require('./fx');
const { W, H, C, d3, clamp, lerp, easeOut, easeInOut, easeOutBack } = L;

const COLORS = { yellow: C.yellow, coral: C.coral, ice: C.ice, green: '#3DDC97', white: '#ffffff', sub: C.sub };
const col = c => (c ? COLORS[c] || c : C.yellow);
// regions by ISO 3166 numeric code (stable across map versions); transcontinental Russia/Turkey/Kazakhstan left out
const REGIONS = {
  Africa: '012 024 204 072 854 108 120 132 140 148 174 178 180 384 262 818 226 232 748 231 266 270 288 324 624 404 426 430 434 450 454 466 478 480 504 508 516 562 566 646 678 686 690 694 706 710 728 729 834 768 788 800 894 716 732'.split(' '),
  Europe: '008 020 040 112 056 070 100 191 203 208 233 246 250 276 300 348 352 372 380 428 438 440 442 470 498 492 499 528 807 578 616 620 642 674 688 703 705 724 752 756 804 826 336'.split(' '),
  'South America': '032 068 076 152 170 218 328 600 604 740 858 862'.split(' '),
};
const cache = {};
// name of a country (Natural Earth short name, e.g. "United States of America", "Dem. Rep. Congo"), a region above,
// or an array of names → GeoJSON feature / feature collection
const country = name => {
  const key = Array.isArray(name) ? name.join('|') : name;
  if (cache[key]) return cache[key];
  let f;
  if (Array.isArray(name)) f = { type: 'FeatureCollection', features: name.map(n => country(n)) };
  else if (REGIONS[name]) f = { type: 'FeatureCollection', features: L.countries50.filter(c => REGIONS[name].includes(c.id) || (name === 'Africa' && c.properties.name === 'Somaliland') || (name === 'Europe' && c.properties.name === 'Kosovo')) };
  else f = L.byName(name);
  if (!f) {
    const near = L.countries50.map(c => c.properties.name).filter(n => n.toLowerCase().includes(String(name).toLowerCase().slice(0, 4)));
    throw new Error(`country not in map data: ${name}${near.length ? ' – did you mean: ' + near.join(', ') : ''}`);
  }
  return (cache[key] = f);
};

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
function mapCamFromBox(box) {
  const p = d3.geoMercator().fitExtent([[60, 430], [1020, 1500]], { type: 'MultiPoint', coordinates: [box[0], box[1], [box[0][0], box[1][1]], [box[1][0], box[0][1]]] });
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
  const st = []; let prev = { cam: null, highlight: [], circle: null, dim: 0, moved: null, follow: null };
  tl.beats.forEach((b, i) => {
    const sh = b.show || {};
    const s = { ...prev, beat: b, labels: sh.labels || [], pulse: sh.pulse || null, big: sh.big || null, counter: sh.counter || null,
      quiz: sh.quiz || null, flash: !!sh.flash, whip: !!(sh.camera && sh.camera.whip) };
    s.prevCam = prev.cam;
    if (sh.camera) s.cam = camOf(scene, sh.camera);
    if (sh.quiz && sh.quiz.reveal) s.cam = countryCam(country(sh.quiz.country));
    if (!s.cam) s.cam = prev.cam || camOf(scene, { center: [0, 20], zoom: 1 });
    s.moveDur = Math.round(((sh.camera && sh.camera.move && sh.camera.move.dur) || (s.whip ? 0.35 : 0.9)) * 30);
    if (sh.highlight) s.highlight = sh.highlight;
    if ('circle' in sh) s.circle = sh.circle;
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
    const q = s.quiz, feat = country(q.country), b = s.beat;
    const proj = d3.geoMercator().fitExtent([[150, 470], [930, 1180]], feat);
    const p = d3.geoPath(proj, ctx);
    const age = f - b.s, prog = clamp(age / Math.max(1, b.next - b.s));
    const k = (0.85 + 0.15 * easeOutBack(clamp(age / 8))) * (1 + 0.1 * prog), sway = Math.sin(f / 14) * 0.03;   // keeps moving while viewers think
    ctx.save(); ctx.translate(540, 825); ctx.scale(k, k); ctx.rotate(sway); ctx.translate(-540, -825);
    ctx.shadowColor = 'rgba(255,255,255,0.55)'; ctx.shadowBlur = 50;
    ctx.beginPath(); p(feat); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
    // timer bar over the beat
    const t = clamp((f - b.s) / Math.max(1, b.next - b.s));
    const bw = 700, x0 = 540 - bw / 2, y = 1180;
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.14)'; L.roundRect(ctx, x0, y, bw, 16, 8); ctx.fill();
    ctx.fillStyle = col(q.color); ctx.shadowColor = col(q.color); ctx.shadowBlur = 16; L.roundRect(ctx, x0, y, Math.max(16, bw * (1 - t)), 16, 8); ctx.fill(); ctx.restore();
    if (q.level) L.chip(ctx, q.level, 540, 420, { bg: col(q.color), size: 34 });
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
        // highlights: fade new in, old out
        const fadeIn = clamp((f - b.s + 2) / 8);
        const prevOnly = (s.prevHighlight || []).filter(h => !s.highlight.some(n => n.country === h.country));
        prevOnly.forEach(h => X.highlight(ctx, path, featOf(h), { color: col(h.color), alpha: 1 - fadeIn }));
        s.highlight.forEach(h => {
          const was = (s.prevHighlight || []).some(p => p.country === h.country);
          X.highlight(ctx, path, featOf(h), { color: col(h.color), alpha: was ? 1 : fadeIn });
          if (h.outline) X.drawOn(ctx, pr, featOf(h), clamp((f - b.s) / 24), { color: '#fff', width: 3 });
        });
        if (s.quiz && s.quiz.reveal) {
          const feat = country(s.quiz.country);
          X.highlight(ctx, path, feat, { color: col(s.quiz.color || 'yellow'), alpha: clamp((f - b.s) / 6) });
          X.drawOn(ctx, pr, feat, clamp((f - b.s) / 18), { color: '#fff', width: 4 });
        }
      };
      let path;
      if (scene === 'globe' || (s.quiz && s.quiz.reveal)) path = X.globe(ctx, proj, { layers });
      else {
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
        X.highlight(ctx, path, g, { color: C.ice, glow: 40, lift: 6 });
        s._movedNow = d3.geoCentroid(g);
      }
      // labels & pulses
      s.labels.forEach(lb => {
        const at = lb.at === '@moved' ? s._movedNow : (typeof lb.at === 'string' ? d3.geoCentroid(country(lb.at)) : lb.at);
        const p = at && proj(at);
        if (p) X.label(ctx, lb.text, p[0], p[1] + (lb.dy || 0), { alpha: clamp((f - b.s) / 6), size: lb.size || 38, color: lb.color ? col(lb.color) : '#fff' });
      });
      if (s.pulse) { const at = typeof s.pulse === 'string' ? d3.geoCentroid(country(s.pulse)) : s.pulse; const p = proj(at); if (p) X.pulse(ctx, p[0], p[1], f, C.yellow); }
    }
    if (s.whip && f >= b.s - 3 && f < b.s - 3 + s.moveDur) {   // motion streak on the picture only, never on text
      const c0 = projFor(camAt(f - 1, si), f - 1)(s.cam.center) || [540, 960], c1 = proj(s.cam.center) || [540, 960];
      X.streak(ctx, (c1[0] - c0[0]) * 0.8, (c1[1] - c0[1]) * 0.8, 6);
    }
    // hero numbers / words
    if (s.big) X.heroText(ctx, s.big.text, 540, s.big.y || 640, { size: s.big.size || 190, color: col(s.big.color), pop: 0.6 + 0.4 * easeOutBack(clamp((f - b.s) / 7)), alpha: clamp((f - b.s) / 3) });
    if (s.counter) { const c = s.counter; const txt = X.countText(f, b.s, b.s + Math.max(12, Math.round((b.e - b.s) * 0.75)), c.from || 0, c.to, c.format) + (c.suffix || ''); X.heroText(ctx, txt, 540, c.y || 600, { size: c.size || 110, color: col(c.color), alpha: clamp((f - b.s) / 3) }); }
    if (s.quiz && s.quiz.reveal) X.heroText(ctx, s.quiz.country.toUpperCase(), 540, 470, { size: 130, color: col(s.quiz.color || 'yellow'), pop: 0.5 + 0.5 * easeOutBack(clamp((f - b.s) / 8)), alpha: clamp((f - b.s) / 3) });

    // legibility gradient at the top, title, captions, follow card
    const g = ctx.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, 'rgba(4,6,15,0.92)'); g.addColorStop(1, 'rgba(4,6,15,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 420);
    L.watermark(ctx, 0.7);
    const collapse = Math.max(12, Math.min(tl.beats[0].e, 30));
    let titleF = f;
    if (loop && loopT > 0) titleF = Math.round(lerp(f, 0, loopT));   // title grows back for the loop
    X.titleCard(ctx, isCover || (loop && loopT > 0.5) ? 0 : titleF, { title: script.title, chip: script.chip, collapse });
    if (!isCover && !(loop && loopT > 0.6)) X.captions(ctx, f, tl, { accent: col(script.caption_accent || 'yellow') });
    const fol = s.follow; if (!isCover && fol && !(loop && loopT > 0.5)) X.followChip(ctx, f, fol.s, { line: fol.line });
    X.vignette(ctx, 0.5);
    X.grain(ctx, f, 0.05);
    if (s.flash) X.flash(ctx, 0.55 * (1 - clamp((f - b.s) / 6)));
  }
  return { script, tl, frames: tl.frames, draw, states };
}

module.exports = { makeReel, mover, mapCoords, countryCam, country, REGIONS };
