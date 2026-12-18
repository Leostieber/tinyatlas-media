// New Me promo reels (@thenewme.app): music-driven, no voice, same look as the app (white, black, one colour per habit).
//
// Script: name, module: "promo.js", brand{…}, chip, cover_at, bpm, key, screen_dir, sections: [...]
// Section scenes (every section also takes bars, parts, drop for beatmusic.py):
//   {scene:"stat",  bg, label, value, prefix, suffix, decimals, sub}      big number counting up on a full-bleed colour
//   {scene:"phone", bg, text, screens:[names], per:1}                     phone with real app screens, one swap per `per` beats
//   {scene:"words", bg, fg, text, sub}                                    big statement on a colour (hooks, tips, countdowns)
//   {scene:"pick",  bg, text, options:[{label, color}], sub}              fast flicker game: "screenshot now – that's your resolution"
//   {scene:"end",   text, sub, pill, follow, final:true}                  logo, name, call to action, follow chip
// Text: \n for lines, *word* = accent colour. No emoji in video text (the font has none).
const fs = require('fs');
const path = require('path');
const { Image } = require('@napi-rs/canvas');
const L = require('./lib');
const X = require('./fx');
const { W, H, clamp, easeOut, easeOutBack } = L;

const INK = '#0B0B0D', SUB = '#86868B';
const img = file => { const im = new Image(); im.src = fs.readFileSync(file); return im; };

function fitFont(ctx, text, size, font, maxW) {
  ctx.font = `${size}px ${font}`;
  const w = ctx.measureText(text).width;
  return w > maxW ? Math.floor(size * maxW / w) : size;
}

function lines(ctx, text, x, y, { size = 72, font = 'IDBlack', color = '#fff', accent = '#FF6A3D', lineH = 1.08, alpha = 1, maxW = 940, align = 'center' } = {}) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha; ctx.textBaseline = 'middle';
  const rows = text.split('\n');
  let s = size;
  rows.forEach(r => { s = Math.min(s, fitFont(ctx, r.replace(/\*/g, ''), size, font, maxW)); });
  ctx.font = `${s}px ${font}`;
  rows.forEach((r, i) => {
    const parts = r.split('*'), total = ctx.measureText(r.replace(/\*/g, '')).width;
    let cx = align === 'center' ? x - total / 2 : x;
    const cy = y + (i - (rows.length - 1) / 2) * s * lineH;
    ctx.textAlign = 'left';
    parts.forEach((p, k) => { ctx.fillStyle = k % 2 ? accent : color; ctx.fillText(p, cx, cy); cx += ctx.measureText(p).width; });
  });
  ctx.restore();
}

function pill(ctx, text, x, y, { size = 34, font = 'IDXBold', bg = 'rgba(255,255,255,0.18)', fg = '#fff', padX = 30, h = 72, alpha = 1 } = {}) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha; ctx.font = `${size}px ${font}`;
  const w = ctx.measureText(text).width + padX * 2;
  ctx.fillStyle = bg; L.roundRect(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 2);
  ctx.restore();
}

// The screenshots are the app's content area; the phone adds the iOS status bar above it (time, island, battery).
function phone(ctx, im, cx, top, w, { tilt = 0, alpha = 1, shadow = true, dark = false } = {}) {
  const st = w * 0.12, sh = w * im.height / im.width + st, bez = w * 0.035, R = w * 0.14;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.translate(cx, top + sh / 2); ctx.rotate(tilt); ctx.translate(-cx, -(top + sh / 2));
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.28)'; ctx.shadowBlur = 70; ctx.shadowOffsetY = 30; }
  ctx.fillStyle = '#111'; L.roundRect(ctx, cx - w / 2 - bez, top - bez, w + bez * 2, sh + bez * 2, R + bez); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save(); L.roundRect(ctx, cx - w / 2, top, w, sh, R); ctx.clip();
  ctx.fillStyle = dark ? '#000' : '#fff'; ctx.fillRect(cx - w / 2, top, w, st + 2);
  ctx.drawImage(im, cx - w / 2, top + st, w, sh - st);
  const ink = dark ? '#fff' : '#000', yy = top + w * 0.0725;
  ctx.fillStyle = ink; ctx.font = `${Math.round(w * 0.042)}px IDBold`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('20:30', cx - w * 0.3, yy);
  ctx.strokeStyle = ink; ctx.lineWidth = w * 0.004; ctx.globalAlpha = alpha * 0.45;
  L.roundRect(ctx, cx + w * 0.27, yy - w * 0.014, w * 0.062, w * 0.028, w * 0.008); ctx.stroke();
  ctx.globalAlpha = alpha; L.roundRect(ctx, cx + w * 0.275, yy - w * 0.009, w * 0.045, w * 0.018, w * 0.005); ctx.fill();
  for (let i = 0; i < 4; i++) { const bh = w * (0.008 + i * 0.005); ctx.fillRect(cx + w * 0.17 + i * w * 0.013, yy + w * 0.012 - bh, w * 0.008, bh); }
  ctx.restore();
  // dynamic island
  ctx.fillStyle = '#000'; L.roundRect(ctx, cx - w * 0.15, top + w * 0.03, w * 0.3, w * 0.085, w * 0.0425); ctx.fill();
  ctx.restore();
}

const fmtNum = (v, d = 0) => (d ? v.toFixed(d) : Math.round(v).toString()).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

function makeReel(scriptFile, timelineFile) {
  const script = JSON.parse(fs.readFileSync(scriptFile, 'utf8'));
  const tl = JSON.parse(fs.readFileSync(timelineFile, 'utf8'));
  const fps = tl.fps || 30, T = f => f / fps, beat = 60 / tl.bpm;
  const secs = script.sections;
  tl.beats = tl.sections.map((s, i) => ({ ...secs[i], ...s, id: s.id || 's' + i, s: Math.round(s.start * fps), e: Math.round(s.end * fps) }));
  tl.beats.forEach((b, i) => { b.next = i + 1 < tl.beats.length ? tl.beats[i + 1].s : tl.frames; });
  const dir = path.resolve(path.dirname(scriptFile), script.screen_dir || '../screens');
  const cache = {};
  const screen = n => (cache[n] = cache[n] || img(path.join(dir, n + '.jpg')));
  tl.beats.forEach(b => (b.screens || []).forEach(screen));
  const ev = tl.events;
  const kick = t => { let v = 0; for (let i = ev.kick.length - 1; i >= 0; i--) { const d = t - ev.kick[i]; if (d < 0) continue; if (d > 0.6) break; v = Math.max(v, Math.exp(-d * 8)); } return v; };
  const sectionAt = f => { let cur = tl.beats[0]; tl.beats.forEach(b => { if (f >= b.s) cur = b; }); return cur; };
  const coverF = script.cover_at != null ? Math.round(script.cover_at * fps) : 0;
  const handle = L.BRAND.handle;

  function handleMark(ctx, dark) {
    ctx.save(); ctx.font = '30px IDBold'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.75)' : SUB; ctx.fillText(handle, W / 2, 110); ctx.restore();
  }

  function stat(ctx, b, f, t, age, kE) {
    ctx.fillStyle = b.bg; ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    handleMark(ctx, true);
    if (script.chip) pill(ctx, script.chip, W / 2, 300, { alpha: clamp(age / 5) });
    const a = clamp(age / 5), up = (1 - easeOut(clamp(age / 9))) * 50;
    lines(ctx, b.label, W / 2, 560 + up, { size: 66, font: 'IDXBold', alpha: a });
    const cnt = easeOut(clamp(age / (fps * beat * 3)));
    const v = (b.value || 0) * cnt, txt = (b.prefix || '') + fmtNum(v, b.decimals || 0) + (b.suffix || '');
    const final = (b.prefix || '') + fmtNum(b.value || 0, b.decimals || 0) + (b.suffix || '');
    const size = fitFont(ctx, final, 300, 'IDBlack', 980);
    const pop = 1 + 0.035 * kE + 0.18 * (1 - easeOutBack(clamp(age / 10)));
    ctx.save(); ctx.translate(W / 2, 860); ctx.scale(pop, pop);
    ctx.font = `${size}px IDBlack`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,0.18)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12;
    ctx.fillText(txt, 0, 0); ctx.restore();
    if (b.sub) lines(ctx, b.sub, W / 2, 1120 + up * 0.6, { size: 46, font: 'IDSemi', alpha: clamp((age - 8) / 6) * 0.95, lineH: 1.3 });
    if (b.screens && b.screens.length) {   // the matching app screen peeks in from the bottom
      const k = easeOut(clamp((age - 10) / 14));
      phone(ctx, screen(b.screens[0]), W / 2, 1980 - k * 560, 560, { tilt: -0.04, dark: /-dark$/.test(b.screens[0]) });
    }
  }

  function phoneScene(ctx, b, f, t, age, kE) {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, b.bg || '#FFFFFF'); g.addColorStop(1, '#ECECEF');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    handleMark(ctx, false);
    lines(ctx, b.text, W / 2, 290, { size: 76, color: INK, accent: b.accent || '#FF6A3D', alpha: clamp(age / 5) });
    const per = (b.per || 1) * beat * fps, k = Math.min(b.screens.length - 1, Math.floor(age / per)), since = age - k * per;
    const enter = easeOut(clamp(age / 12)), swapPop = 1 + 0.02 * (1 - easeOut(clamp(since / 6)));
    ctx.save(); ctx.translate(W / 2, 1200); ctx.scale(swapPop, swapPop); ctx.translate(-W / 2, -1200);
    phone(ctx, screen(b.screens[k]), W / 2, 462 + (1 - enter) * 500 + Math.sin(t * 1.6) * 8, 616, { tilt: Math.sin(t * 0.9) * 0.012, dark: /-dark$/.test(b.screens[k]) });
    ctx.restore();
  }

  function words(ctx, b, f, t, age, kE) {
    ctx.fillStyle = b.bg || INK; ctx.fillRect(0, 0, W, H);
    const dark = (b.fg || '#fff') === '#fff';
    handleMark(ctx, dark);
    const pop = 1 + 0.025 * kE + 0.12 * (1 - easeOutBack(clamp(age / 10)));
    ctx.save(); ctx.translate(W / 2, 860); ctx.scale(pop, pop);
    lines(ctx, b.text, 0, 0, { size: b.size || 120, color: b.fg || '#fff', accent: b.accent || '#FFC53D', alpha: clamp(age / 4) });
    ctx.restore();
    if (b.sub) lines(ctx, b.sub, W / 2, 1180, { size: 48, font: 'IDSemi', color: b.fg || '#fff', alpha: clamp((age - 8) / 6) * 0.9, lineH: 1.3 });
  }

  function pickScene(ctx, b, f, t, age, kE) {
    const opts = b.options, step = Math.max(2, b.step || 3), i = Math.floor(f / step) % opts.length, o = opts[i];
    ctx.fillStyle = o.color; ctx.fillRect(0, 0, W, H);
    handleMark(ctx, true);
    lines(ctx, b.text, W / 2, 360, { size: 70, color: '#fff', accent: '#fff', alpha: 1 });
    lines(ctx, o.label, W / 2, 900, { size: 132, color: '#fff' });
    if (b.sub) lines(ctx, b.sub, W / 2, 1240, { size: 46, font: 'IDSemi', color: '#fff', alpha: 0.92, lineH: 1.3 });
  }

  function end(ctx, b, f, t, age, kE) {
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
    handleMark(ctx, false);
    const k = easeOutBack(clamp(age / 12)), r = 150 * k * (1 + 0.03 * kE);
    if (r > 1) L.logoMark(ctx, W / 2, 560, r, t);
    lines(ctx, b.text || 'New Me', W / 2, 820, { size: 150, color: INK, alpha: clamp((age - 4) / 6) });
    if (b.sub) lines(ctx, b.sub, W / 2, 950, { size: 50, font: 'IDSemi', color: SUB, alpha: clamp((age - 8) / 6) });
    if (b.pill) pill(ctx, b.pill, W / 2, 1100, { size: 44, font: 'IDXBold', bg: INK, fg: '#fff', h: 96, padX: 44, alpha: clamp((age - 12) / 6) });
    X.followChip(ctx, f, b.s + 20, { line: b.follow || 'Launching January 1', y: 1400 });
  }

  const SCENES = { stat, phone: phoneScene, words, pick: pickScene, end };

  function draw(ctx, f0) {
    const isCover = f0 === 0 && coverF > 0, f = isCover ? coverF : f0, t = T(f);
    const b = sectionAt(f), age = f - b.s, kE = kick(t);
    (SCENES[b.scene] || words)(ctx, b, f, t, age, isCover ? 0 : kE);
    // quick white flash on every cut keeps the cuts on the beat feeling punchy
    if (age < 3 && b.s > 0 && !isCover) X.flash(ctx, 0.35 * (1 - age / 3));
    X.grain(ctx, f, 0.03);
  }
  return { script, tl, frames: tl.frames, draw };
}
module.exports = { makeReel };
