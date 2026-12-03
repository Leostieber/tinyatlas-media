// Reel 2: Guess the country by its shape – 3 rounds, gets harder
const L = require('../lib');
const { W, H, C, d3, land110, byName, clamp, lerp, easeInOut, easeOut, easeOutBack, prog, env, background, headline, chip, richText, watermark } = L;

const ROUNDS = [
  { name: 'Italy', level: 'EASY', color: '#3DDC97' },
  { name: 'Madagascar', level: 'MEDIUM', color: C.yellow },
  { name: 'Austria', level: 'HARD', color: C.coral },
];
ROUNDS.forEach(r => { r.f = byName(r.name); });

const INTRO = 66, ROUND = 150, COUNT = 90, OUTRO = 72;
const total = INTRO + ROUNDS.length * ROUND + OUTRO;

function drawShape(ctx, feat, alpha, scale, reveal, color) {
  const proj = d3.geoMercator().fitExtent([[150, 560], [930, 1300]], feat);
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.translate(540, 930); ctx.scale(scale, scale); ctx.translate(-540, -930);
  const path = d3.geoPath(proj, ctx);
  ctx.shadowColor = reveal > 0 ? color : 'rgba(255,255,255,0.35)'; ctx.shadowBlur = 40;
  ctx.beginPath(); path(feat);
  ctx.fillStyle = reveal > 0 ? color : C.white; ctx.fill();
  ctx.restore();
}

function locator(ctx, feat, x, y, r, alpha, color) {
  if (alpha <= 0) return;
  const c = d3.geoCentroid(feat);
  const proj = d3.geoOrthographic().scale(r).translate([x, y]).rotate([-c[0], -c[1] + 10]).clipAngle(90);
  const path = d3.geoPath(proj, ctx);
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = C.ocean; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.stroke();
  ctx.beginPath(); path(land110); ctx.fillStyle = C.land; ctx.fill();
  ctx.beginPath(); path(feat); ctx.fillStyle = color; ctx.fill();
  // pin ring
  const p = proj(c);
  ctx.beginPath(); ctx.arc(p[0], p[1], 26, 0, Math.PI * 2); ctx.lineWidth = 5; ctx.strokeStyle = color; ctx.stroke();
  ctx.restore();
}

function countdownRing(ctx, f, x, y, r, color) {
  // f: 0..COUNT
  const t = clamp(f / COUNT);
  const n = 3 - Math.floor(t * 3);
  ctx.save();
  ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - t)); ctx.stroke();
  const local = (t * 3) % 1; const pop = 1 + 0.25 * (1 - easeOut(clamp(local * 4)));
  ctx.translate(x, y); ctx.scale(pop, pop);
  ctx.font = '96px IDBlack'; ctx.fillStyle = C.white; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (n > 0) ctx.fillText(String(n), 0, 6);
  ctx.restore();
}

function draw(ctx, f) {
  background(ctx);
  watermark(ctx);
  // intro
  if (f < INTRO + 6) {
    const a = clamp((INTRO + 6 - f) / 8); // visible from frame 0 (cover)
    chip(ctx, 'MAP QUIZ', W / 2, 168, { size: 30, alpha: a });
    headline(ctx, f, 0, INTRO + 6, 'Guess the country\nfrom its *shape*.', 560, { size: 100, fin: 5 });
    headline(ctx, f, 0, INTRO + 6, '3 rounds. It gets harder.\nOnly real map nerds get #3.', 900, { size: 54, font: 'IDBold', color: C.sub, accent: C.white });
    ROUNDS.forEach((r, i) => {
      const da = a;
      chip(ctx, `${i + 1} · ${r.level}`, W / 2 + (i - 1) * 260, 1200, { bg: r.color, size: 34, alpha: da });
    });
    if (f < INTRO) return;
  }
  // rounds
  const rf = f - INTRO;
  const ri = Math.floor(rf / ROUND);
  if (ri < ROUNDS.length && rf >= 0) {
    const r = ROUNDS[ri], lf = rf - ri * ROUND;
    const inA = clamp(lf / 8), outA = clamp((ROUND - lf) / 8);
    const a = Math.min(inA, outA);
    chip(ctx, `ROUND ${ri + 1}/3 · ${r.level}`, W / 2, 168, { bg: r.color, size: 30, alpha: a });
    const reveal = lf >= COUNT ? 1 : 0;
    const sc = lf < 12 ? easeOutBack(clamp(lf / 12)) : 1 + (reveal ? 0.03 * easeOut(clamp((lf - COUNT) / 10)) : 0);
    if (!reveal) {
      headline(ctx, lf, 0, COUNT, 'Which country\nis this?', 330, { size: 92, fin: 6, fout: 4 });
      drawShape(ctx, r.f, a, sc, 0, r.color);
      countdownRing(ctx, lf - 6, W / 2, 1440, 92, r.color);
    } else {
      const rl = lf - COUNT;
      drawShape(ctx, r.f, a, sc, 1, r.color);
      const nameA = Math.min(clamp(rl / 6), outA);
      const pop = easeOutBack(clamp(rl / 10));
      ctx.save(); ctx.translate(W / 2, 360); ctx.scale(pop, pop); ctx.translate(-W / 2, -360);
      richText(ctx, r.name.toUpperCase(), W / 2, 380, { size: 120, color: r.color, alpha: nameA });
      ctx.restore();
      locator(ctx, r.f, W / 2, 1450, 125 * easeOutBack(clamp(rl / 12)), nameA, r.color);
    }
  }
  // outro
  const of = f - INTRO - ROUNDS.length * ROUND;
  if (of >= 0) {
    chip(ctx, 'MAP QUIZ', W / 2, 168, { size: 30, alpha: clamp(of / 8) });
    headline(ctx, of, 0, OUTRO + 20, 'How many did\nyou get?', 600, { size: 104, fin: 6, fout: 1 });
    headline(ctx, of, 8, OUTRO + 20, 'Drop your score\nin the comments.', 960, { size: 64, font: 'IDXBold', color: C.yellow, fout: 1 });
    ROUNDS.forEach((r, i) => {
      const da = clamp((of - 14 - i * 5) / 8);
      chip(ctx, `${i + 1} · ${r.name.toUpperCase()}`, W / 2, 1210 + i * 105, { bg: r.color, size: 38, alpha: da });
    });
  }
}

module.exports = { draw, frames: total };

if (require.main === module) {
  const mode = process.argv[2] || 'stills';
  const out = require('path').join(__dirname, '..', 'out', 'reel2');
  (async () => {
    if (mode === 'stills') await L.stillsOnly(out, [30, INTRO + 40, INTRO + 110, INTRO + 2 * ROUND + 50, INTRO + 2 * ROUND + 120, total - 20], draw);
    else {
      await L.renderScene(out + '_main.mp4', total, draw);
      await L.renderScene(out + '_end.mp4', 96, (ctx, f) => L.endCard(ctx, f, 96, { cta: 'Follow for a\n*map quiz* every day', sub: 'Tomorrow: 3 new countries' }));
    }
  })();
}
