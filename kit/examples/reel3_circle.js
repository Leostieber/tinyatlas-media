// Reel 3: More than half of all humans live inside this circle
const L = require('../lib');
const { W, H, C, d3, countries110, land110, byName, clamp, lerp, easeInOut, easeOut, easeOutBack, prog, env, background, headline, chip, richText, watermark } = L;

const CENTER = [101.5, 24.5];          // Yunnan, China
const RADIUS_KM = 4000;
const RADIUS_DEG = RADIUS_KM / 6371 * 180 / Math.PI;
const circle = d3.geoCircle().center(CENTER).radius(RADIUS_DEG).precision(1)();
const mongolia = countries110.find(f => f.properties.name === 'Mongolia');

// verify which countries lie fully inside (for the on-screen claim)
if (require.main === module && process.argv[2] === 'check') {
  const names = ['China', 'India', 'Bangladesh', 'Vietnam', 'Mongolia', 'Japan', 'Indonesia', 'Pakistan', 'Philippines', 'Thailand', 'Myanmar', 'South Korea', 'Nepal'];
  names.forEach(n => {
    const f = countries110.find(c => c.properties.name === n);
    let max = 0; const walk = c => (typeof c[0] === 'number' ? (max = Math.max(max, d3.geoDistance(c, CENTER) * 6371)) : c.forEach(walk));
    walk(f.geometry.coordinates);
    console.log(n.padEnd(12), 'farthest point', Math.round(max), 'km', max <= RADIUS_KM ? 'INSIDE' : 'partly outside');
  });
  process.exit(0);
}

const R = 500, CY = 1010;
// rotation keyframes: [frame, lon, lat]
const KF = [[0, 10, 30], [95, CENTER[0], CENTER[1]], [255, CENTER[0], CENTER[1]], [300, 40, 18], [345, 40, 18], [395, CENTER[0], 32], [470, CENTER[0], 32]];
function rotAt(f) {
  for (let i = 0; i < KF.length - 1; i++) {
    const [f0, lo0, la0] = KF[i], [f1, lo1, la1] = KF[i + 1];
    if (f <= f1) { const t = easeInOut(clamp((f - f0) / (f1 - f0))); return [lerp(lo0, lo1, t), lerp(la0, la1, t)]; }
  }
  const k = KF[KF.length - 1]; return [k[1], k[2]];
}
const T = { hookEnd: 150, insideEnd: 255, outsideEnd: 350, twistEnd: 470, total: 470 };

function draw(ctx, f) {
  background(ctx);
  const [lon, lat] = rotAt(f);
  const zoomIn = 0.92 + 0.08 * easeOut(clamp(f / 40));
  const proj = d3.geoOrthographic().scale(R * zoomIn).translate([540, CY]).rotate([-lon, -lat]).clipAngle(90);
  const path = d3.geoPath(proj, ctx);

  // glow + ocean
  ctx.save(); ctx.shadowColor = 'rgba(80,140,255,0.35)'; ctx.shadowBlur = 80;
  ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = C.ocean; ctx.fill(); ctx.restore();
  ctx.beginPath(); path(d3.geoGraticule10()); ctx.strokeStyle = C.grid; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath(); path(land110); ctx.fillStyle = C.land; ctx.fill();
  ctx.beginPath(); path(L.borders110); ctx.strokeStyle = 'rgba(10,15,31,0.6)'; ctx.lineWidth = 1; ctx.stroke();

  // inside fill
  const fillA = easeOut(prog(f, 112, 150));
  if (fillA > 0) {
    ctx.save();
    ctx.beginPath(); path(circle); ctx.clip();
    ctx.globalAlpha = fillA;
    ctx.beginPath(); path(circle); ctx.fillStyle = 'rgba(255,200,61,0.10)'; ctx.fill();
    ctx.beginPath(); path(land110); ctx.fillStyle = C.yellow; ctx.fill();
    ctx.beginPath(); path(L.borders110); ctx.strokeStyle = 'rgba(10,15,31,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }
  // Mongolia twist
  const mA = env(f, T.outsideEnd + 30, 9999, 12, 1);
  if (mA > 0) {
    ctx.save(); ctx.globalAlpha = mA; ctx.shadowColor = C.coral; ctx.shadowBlur = 30 * (0.6 + 0.4 * Math.sin(f / 5));
    ctx.beginPath(); path(mongolia); ctx.fillStyle = C.coral; ctx.fill(); ctx.restore();
    const p = proj(d3.geoCentroid(mongolia));
    if (p) richText(ctx, 'MONGOLIA', p[0], p[1] - 70, { size: 40, font: 'IDBlack', alpha: mA });
  }
  // circle stroke drawing
  const drawT = easeInOut(prog(f, 88, 128));
  if (drawT > 0) {
    const ring = circle.coordinates[0];
    const n = Math.max(2, Math.floor(ring.length * drawT));
    ctx.save(); ctx.shadowColor = C.yellow; ctx.shadowBlur = 24;
    ctx.beginPath(); path({ type: 'LineString', coordinates: ring.slice(0, n) });
    ctx.strokeStyle = C.yellow; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
  }
  // sphere rim
  ctx.beginPath(); path({ type: 'Sphere' }); ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 3; ctx.stroke();

  // top gradient + texts
  const g = ctx.createLinearGradient(0, 0, 0, 520);
  g.addColorStop(0, 'rgba(10,15,31,0.95)'); g.addColorStop(0.7, 'rgba(10,15,31,0.6)'); g.addColorStop(1, 'rgba(10,15,31,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 520);
  watermark(ctx);
  chip(ctx, 'WORLD IN 1 MAP', W / 2, 168, { size: 30 });

  headline(ctx, f, 0, T.hookEnd, 'More than *half* of all\nhumans live inside\nthis circle.', 290, { size: 82, fin: 6 });
  headline(ctx, f, T.hookEnd, T.insideEnd, 'Inside: *4+ billion* people.\nAll of China, India,\nBangladesh, Vietnam…', 290, { size: 72 });
  headline(ctx, f, T.insideEnd, T.outsideEnd, 'Outside: *everyone else*.\nEurope, Africa, the Americas,\nAustralia – combined.', 290, { size: 70 });
  headline(ctx, f, T.outsideEnd, T.total + 20, 'Plot twist: *Mongolia*,\nthe emptiest country on Earth,\nis inside too.', 290, { size: 72, accent: C.coral, fout: 1 });
  // radius label
  const rA = env(f, 130, T.insideEnd, 10, 10);
  if (rA > 0) chip(ctx, 'radius 4,000 km', W / 2, CY + R + 70, { bg: 'rgba(255,255,255,0.12)', fg: C.white, size: 32, alpha: rA });
}

module.exports = { draw, frames: T.total };

if (require.main === module) {
  const mode = process.argv[2] || 'stills';
  const out = require('path').join(__dirname, '..', 'out', 'reel3');
  (async () => {
    if (mode === 'stills') await L.stillsOnly(out, [40, 105, 200, 320, 440], draw);
    else {
      await L.renderScene(out + '_main.mp4', T.total, draw);
      await L.renderScene(out + '_end.mp4', 96, (ctx, f) => L.endCard(ctx, f, 96, { cta: 'Follow to see the\nworld *differently*', sub: 'A new map every day' }));
    }
  })();
}
