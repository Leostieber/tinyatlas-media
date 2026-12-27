// Shared helpers for map reels: canvas, fonts, colours, text, easing, ffmpeg output
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const { spawn } = require('child_process');
const fs = require('fs');
const topo = require('topojson-client');
const d3 = require('d3-geo');

const W = 1080, H = 1920, FPS = 30;

const FONT_DIR = '/usr/share/fonts/opentype/inter/';
GlobalFonts.registerFromPath(FONT_DIR + 'InterDisplay-Black.otf', 'IDBlack');
GlobalFonts.registerFromPath(FONT_DIR + 'InterDisplay-ExtraBold.otf', 'IDXBold');
GlobalFonts.registerFromPath(FONT_DIR + 'InterDisplay-Bold.otf', 'IDBold');
GlobalFonts.registerFromPath(FONT_DIR + 'InterDisplay-SemiBold.otf', 'IDSemi');

const C = {
  bg: '#0A0F1F', bg2: '#111a33', ocean: '#0E1730', grid: 'rgba(120,150,220,0.10)',
  land: '#26324D', border: '#0A0F1F', yellow: '#FFC83D', coral: '#FF5D5D',
  ice: '#8FD8FF', white: '#FFFFFF', sub: '#AAB4CF',
};

// brand of the account being rendered; render.js overrides it from script.brand (name, handle, accent, logo module)
const BRAND = { name: 'Tiny Atlas', handle: process.env.HANDLE || '@tinyatlas.daily', accent: '#FFC83D', logo: null };

const world50 = require('world-atlas/countries-50m.json');
const world110 = require('world-atlas/countries-110m.json');
const countries50 = topo.feature(world50, world50.objects.countries).features;
const countries110 = topo.feature(world110, world110.objects.countries).features;
const borders110 = topo.mesh(world110, world110.objects.countries, (a, b) => a !== b);
const land110 = topo.feature(world110, world110.objects.land);
const land50 = topo.feature(world50, world50.objects.land);
const byName = (name, list = countries50) => list.find(f => f.properties.name === name);

// easing
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
// progress of frame f inside [a,b]
const prog = (f, a, b) => clamp((f - a) / (b - a));
// visibility envelope: fade in over `fin` frames from a, fade out over `fout` frames before b
const env = (f, a, b, fin = 8, fout = 8) => {
  if (f < a || f > b) return 0;
  return Math.min(clamp((f - a) / fin), clamp((b - f) / fout));
};

function background(ctx) {
  const g = ctx.createRadialGradient(W / 2, H * 0.45, 100, W / 2, H * 0.5, H * 0.75);
  g.addColorStop(0, C.bg2); g.addColorStop(1, C.bg);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// Rich text: lines separated by \n, *word* toggles accent colour
function richText(ctx, text, x, y, { size = 80, font = 'IDBlack', color = C.white, accent = C.yellow,
  lineH = 1.12, align = 'center', alpha = 1, dy = 0, shadow = true, maxW = 960 } = {}) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  let s = size;
  ctx.font = `${s}px ${font}`;
  const lines = text.split('\n');
  const plain = l => l.replace(/\*/g, '');
  // shrink to fit
  while (Math.max(...lines.map(l => ctx.measureText(plain(l)).width)) > maxW && s > 30) {
    s -= 2; ctx.font = `${s}px ${font}`;
  }
  ctx.textBaseline = 'alphabetic';
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4; }
  let accentOn = false;
  lines.forEach((line, i) => {
    const total = ctx.measureText(plain(line)).width;
    let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    const cy = y + dy + i * s * lineH;
    const parts = line.split('*');
    parts.forEach((p, j) => {
      if (j > 0) accentOn = !accentOn;
      if (!p) return;
      ctx.fillStyle = accentOn ? accent : color;
      ctx.textAlign = 'left';
      ctx.fillText(p, cx, cy);
      cx += ctx.measureText(p).width;
    });
  });
  ctx.restore();
  return s;
}

// Animated headline: slide up + fade in, fade out
function headline(ctx, f, a, b, text, y, opts = {}) {
  const fin = opts.fin || 10, fout = opts.fout || 8;
  // a scene starting at frame 0 is fully visible on frame 0: Instagram uses the first frame as the cover
  const al = a <= 0 ? (f > b ? 0 : clamp((b - f) / fout)) : env(f, a, b, fin, fout);
  if (al <= 0) return;
  const dy = a <= 0 ? 0 : (1 - easeOut(clamp((f - a) / fin))) * 30;
  richText(ctx, text, W / 2, y, { ...opts, alpha: al, dy });
}

function chip(ctx, text, x, y, { bg = C.yellow, fg = C.bg, size = 34, alpha = 1, align = 'center' } = {}) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.font = `${size}px IDXBold`;
  const tw = ctx.measureText(text).width, padX = size * 0.7, h = size * 1.7, w = tw + padX * 2;
  const x0 = align === 'center' ? x - w / 2 : x;
  ctx.fillStyle = bg;
  roundRect(ctx, x0, y - h / 2, w, h, h / 2); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + padX, y + size * 0.04);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// small top watermark so shared copies carry the brand
function watermark(ctx, alpha = 0.75) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.font = '30px IDBold'; ctx.fillStyle = C.sub; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(BRAND.handle, W / 2, 96);
  ctx.restore();
}

// Globe logo mark
function logoMark(ctx, x, y, r, t = 0) {
  if (BRAND.logo) return BRAND.logo(ctx, x, y, r, t);
  ctx.save();
  const proj = d3.geoOrthographic().scale(r).translate([x, y]).rotate([-15 + t * 40, -20]).clipAngle(90);
  const path = d3.geoPath(proj, ctx);
  ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = C.yellow; ctx.fill();
  ctx.beginPath(); path(land110); ctx.fillStyle = C.bg; ctx.fill();
  ctx.beginPath(); path({ type: 'Sphere' }); ctx.lineWidth = r * 0.06; ctx.strokeStyle = C.yellow; ctx.stroke();
  ctx.restore();
}

// End card with strong follow CTA. f is local frame (0..dur)
function endCard(ctx, f, dur, { cta = 'Follow for a new\n*map* every day', sub = 'New map every day' } = {}) {
  background(ctx);
  const a = easeOutBack(clamp(f / 14));
  logoMark(ctx, W / 2, 560, 150 * a, f / dur);
  richText(ctx, BRAND.name, W / 2, 800, { size: 64, font: 'IDXBold', alpha: clamp(f / 10) });
  richText(ctx, cta, W / 2, 1010, { size: 92, alpha: clamp((f - 6) / 10), dy: (1 - easeOut(clamp((f - 6) / 12))) * 30 });
  // follow button with pulse
  const bp = clamp((f - 16) / 10);
  const pulse = 1 + 0.05 * Math.sin((f - 16) / 4);
  ctx.save();
  ctx.translate(W / 2, 1330); ctx.scale(easeOutBack(bp) * pulse, easeOutBack(bp) * pulse);
  ctx.fillStyle = C.yellow; roundRect(ctx, -250, -62, 500, 124, 62); ctx.fill();
  ctx.font = '56px IDBlack'; ctx.fillStyle = C.bg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('FOLLOW', 0, 4);
  ctx.restore();
  richText(ctx, BRAND.handle, W / 2, 1470, { size: 44, font: 'IDBold', color: C.sub, alpha: bp, shadow: false });
  if (sub) richText(ctx, sub, W / 2, 1540, { size: 34, font: 'IDSemi', color: C.sub, alpha: bp * 0.8, shadow: false });
}

// ffmpeg writer: rgba frames -> h264 mp4 (temp name, renamed on success)
function makeWriter(outPath) {
  const tmp = outPath.replace(/\.mp4$/, '.part.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`,
    '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', code => {
    if (code === 0) { fs.renameSync(tmp, outPath); res(); } else rej(new Error('ffmpeg ' + code));
  }));
  return {
    async write(ctx) {
      const buf = Buffer.from(ctx.getImageData(0, 0, W, H).data.buffer);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    },
    async end() { ff.stdin.end(); await done; },
  };
}

// render a scene: draw(ctx, f) for f in [0, frames)
async function renderScene(outPath, frames, draw, { stills = [] } = {}) {
  const canvas = createCanvas(W, H); const ctx = canvas.getContext('2d');
  const wr = makeWriter(outPath);
  for (let f = 0; f < frames; f++) {
    ctx.save(); await draw(ctx, f); ctx.restore();
    if (stills.includes(f)) fs.writeFileSync(outPath.replace(/\.mp4$/, `_f${f}.png`), await canvas.encode('png'));
    await wr.write(ctx);
  }
  await wr.end();
}

async function stillsOnly(prefix, frames, draw) {
  const canvas = createCanvas(W, H); const ctx = canvas.getContext('2d');
  for (const f of frames) {
    ctx.save(); draw(ctx, f); ctx.restore();
    fs.writeFileSync(`${prefix}_f${f}.png`, await canvas.encode('png'));
  }
}

module.exports = {
  W, H, FPS, C, BRAND, d3, topo, countries50, countries110, borders110, land110, land50, byName,
  clamp, lerp, easeInOut, easeOut, easeOutBack, prog, env, background, richText, headline, chip, roundRect,
  watermark, logoMark, endCard, makeWriter, renderScene, stillsOnly, createCanvas,
};
