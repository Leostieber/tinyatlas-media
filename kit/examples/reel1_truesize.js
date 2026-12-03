// Reel 1: "Map lies #1" – Greenland vs Africa (true size)
const L = require('../lib');
const { W, H, C, d3, countries50, byName, clamp, lerp, easeInOut, easeOut, prog, env, background, headline, chip, richText, watermark } = L;

const AFRICA_IDS = new Set(['012','024','204','072','854','108','120','132','140','148','174','178','180','384','262','818','226','232','748','231','266','270','288','324','624','404','426','430','434','450','454','466','478','480','504','508','516','562','566','646','678','686','690','694','706','710','728','729','834','768','788','800','894','716','732']);
const africa = countries50.filter(f => AFRICA_IDS.has(f.id) || f.properties.name === 'Somaliland');
const africaFC = { type: 'FeatureCollection', features: africa };
const greenland = byName('Greenland');
const others = countries50.filter(f => f !== greenland && !africa.includes(f) && f.properties.name !== 'Antarctica');

// --- spherical rotation moving Greenland ---
const toVec = ([lon, lat]) => { const l = lon * Math.PI / 180, p = lat * Math.PI / 180; return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)]; };
const toLL = ([x, y, z]) => [Math.atan2(y, x) * 180 / Math.PI, Math.asin(clamp(z, -1, 1)) * 180 / Math.PI];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function rotator(from, to) {
  const a = toVec(from), b = toVec(to);
  let k = cross(a, b); const n = Math.hypot(...k);
  if (n < 1e-9) return p => p;
  k = k.map(v => v / n); const th = Math.acos(clamp(dot(a, b), -1, 1));
  const c = Math.cos(th), s = Math.sin(th);
  return p => { const v = toVec(p); const kv = cross(k, v), kd = dot(k, v);
    return toLL([0, 1, 2].map(i => v[i] * c + kv[i] * s + k[i] * kd * (1 - c))); };
}
function mapCoords(geom, fn) {
  const m = c => (typeof c[0] === 'number' ? fn(c) : c.map(m));
  return { ...geom, coordinates: m(geom.coordinates) };
}
const g0 = d3.geoCentroid(greenland);
const target = [21, 4];   // centre of Africa (approx.)
// Upright move: shift longitude, then slide along the meridian (keeps north up, like true-size tools)
function mover(t) {
  const dLon = (target[0] - g0[0]) * t, dLat = (target[1] - g0[1]) * t;
  const lon1 = g0[0] + dLon;
  const k = [-Math.sin(lon1 * Math.PI / 180), Math.cos(lon1 * Math.PI / 180), 0];
  const th = -dLat * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
  return ([lon, lat]) => {
    const v = toVec([lon + dLon, lat]); const kv = cross(k, v), kd = dot(k, v);
    return toLL([0, 1, 2].map(i => v[i] * c + kv[i] * s + k[i] * kd * (1 - c)));
  };
}
const interp = t => [g0[0] + (target[0] - g0[0]) * t, g0[1] + (target[1] - g0[1]) * t];

// --- camera states (Mercator) ---
function fitState(box) {
  const p = d3.geoMercator().fitExtent([[70, 470], [1010, 1490]], { type: 'MultiPoint', coordinates: box });
  return { scale: p.scale(), center: p.invert([540, 980]) };
}
const camA = fitState([[-75, -36], [55, -36], [-75, 83.6], [55, 83.6]]);
const camB = fitState([[-20, -37], [55, -37], [-20, 38], [55, 38]]);
function projAt(t) {
  const s = Math.exp(lerp(Math.log(camA.scale), Math.log(camB.scale), t));
  const c = [lerp(camA.center[0], camB.center[0], t), lerp(camA.center[1], camB.center[1], t)];
  return d3.geoMercator().scale(s).center(c).translate([540, 980]);
}

// timeline (frames @30fps)
const T = { hookEnd: 80, sameEnd: 155, liftStart: 155, moveStart: 168, moveEnd: 258, camStart: 190, camEnd: 275,
  factStart: 262, factEnd: 375, whyStart: 375, total: 460 };

function draw(ctx, f) {
  background(ctx);
  const camT = easeInOut(prog(f, T.camStart, T.camEnd));
  const proj = projAt(camT);
  const path = d3.geoPath(proj, ctx);
  const mapAlpha = 1; // frame 0 = cover, so no fade-in
  ctx.globalAlpha = mapAlpha;

  // graticule
  ctx.beginPath(); path(d3.geoGraticule10()); ctx.strokeStyle = C.grid; ctx.lineWidth = 1.2; ctx.stroke();
  // equator highlight during move
  const eqA = env(f, T.liftStart, T.factEnd, 15, 15);
  if (eqA > 0) {
    ctx.save(); ctx.globalAlpha = mapAlpha * eqA; ctx.setLineDash([14, 12]);
    ctx.beginPath(); path({ type: 'LineString', coordinates: [[-180, 0], [-90, 0], [0, 0], [90, 0], [180, 0]] });
    ctx.strokeStyle = 'rgba(255,200,61,0.55)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    ctx.globalAlpha = mapAlpha;
  }
  // other land
  ctx.beginPath(); others.forEach(c => path(c)); ctx.fillStyle = C.land; ctx.fill();
  ctx.lineWidth = 1; ctx.strokeStyle = C.border; ctx.stroke();
  // Africa
  ctx.beginPath(); path(africaFC); ctx.fillStyle = C.yellow; ctx.fill();
  ctx.strokeStyle = 'rgba(10,15,31,0.35)'; ctx.lineWidth = 1; ctx.stroke();

  // Greenland ghost (original position) after it starts moving
  const moveT = easeInOut(prog(f, T.moveStart, T.moveEnd));
  if (f >= T.moveStart) {
    ctx.save(); ctx.setLineDash([10, 9]); ctx.beginPath(); path(greenland);
    ctx.strokeStyle = 'rgba(143,216,255,0.8)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  }
  // moving Greenland
  const rot = mover(moveT);
  const gl = { type: 'Feature', geometry: mapCoords(greenland.geometry, rot) };
  const lift = env(f, T.liftStart, 9999, 12, 1);
  ctx.save();
  if (lift > 0) { ctx.shadowColor = 'rgba(143,216,255,0.9)'; ctx.shadowBlur = 30 * lift; }
  ctx.beginPath(); path(gl); ctx.fillStyle = C.ice; ctx.fill();
  ctx.restore();
  ctx.beginPath(); path(gl); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();

  // labels
  const labA = env(f, 88, T.liftStart + 6, 10, 8);
  if (labA > 0) {
    const pg = proj(d3.geoCentroid(greenland)), pa = proj([20, 8]);
    richText(ctx, 'GREENLAND', pg[0] + 10, pg[1] + 12, { size: 36, font: 'IDBlack', color: C.white, alpha: labA });
    richText(ctx, 'AFRICA', pa[0], pa[1] + 14, { size: 58, font: 'IDBlack', color: C.bg, alpha: labA, shadow: false });
  }
  const sizeA = env(f, T.factStart + 18, T.whyStart + 70, 10, 10);
  if (sizeA > 0) {
    const pg = proj(interp(1)), pa = proj([24, -18]);
    richText(ctx, 'Greenland\n2.2M km²', pg[0], pg[1] - 130, { size: 34, font: 'IDXBold', color: C.white, alpha: sizeA });
    richText(ctx, 'Africa\n30.4M km²', pa[0], pa[1], { size: 40, font: 'IDXBold', color: C.bg, alpha: sizeA, shadow: false });
  }
  ctx.globalAlpha = 1;

  // top gradient for legibility
  const g = ctx.createLinearGradient(0, 0, 0, 560);
  g.addColorStop(0, 'rgba(10,15,31,0.95)'); g.addColorStop(0.75, 'rgba(10,15,31,0.7)'); g.addColorStop(1, 'rgba(10,15,31,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);

  watermark(ctx);
  chip(ctx, 'MAP LIES #1', W / 2, 168, { size: 30 });

  headline(ctx, f, 0, T.hookEnd, 'Your map has *lied* to you\nyour whole life.', 300, { size: 84, fin: 6 });
  headline(ctx, f, T.hookEnd, T.sameEnd, 'Greenland looks almost\nas big as *Africa*…', 300, { size: 84 });
  headline(ctx, f, T.sameEnd, T.factStart, 'Now move it to\nthe *equator*.', 300, { size: 88 });
  headline(ctx, f, T.factStart, T.whyStart, 'Africa is *14×* bigger.', 330, { size: 104 });
  headline(ctx, f, T.whyStart, T.total + 20, 'This map was made for *sailors*\nin 1569 – it stretches\neverything near the poles.', 270, { size: 70, fout: 1 });
}

module.exports = { draw, T, frames: T.total };

if (require.main === module) {
  const mode = process.argv[2] || 'stills';
  const out = require('path').join(__dirname, '..', 'out', 'reel1');
  require('fs').mkdirSync(require('path').join(__dirname, '..', 'out'), { recursive: true });
  (async () => {
    if (mode === 'stills') await L.stillsOnly(out, [40, 120, 200, 240, 300, 420], draw);
    else {
      await L.renderScene(out + '_main.mp4', T.total, draw);
      await L.renderScene(out + '_end.mp4', 96, (ctx, f) => L.endCard(ctx, f, 96, { cta: 'Follow for\n*Map Lies #2*', sub: 'A new map every day' }));
    }
  })();
}
