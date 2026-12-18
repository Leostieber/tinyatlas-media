// New Me promo reels (@thenewme.app), same look as the app (white, black, one colour per habit).
// Two modes:
//  - voice (preferred, see accounts/newme/CREATIVE_BRIEF.md): script has "beats" with "say" → kit/make.sh SCRIPT voice|stills|all
//    (narrate.py → timeline; the music stays filtered until the beat with reveal:true, then drops in). Each beat is one scene,
//    its words appear on screen as they are spoken (the scene's `text`, mapped onto the last spoken words).
//  - music only: script has "sections" with bars → kit/beatmake.sh SCRIPT stills|all.
//
// Script: name, module: "promo.js", brand{…}, chip, cover_at, cover:"split" (Jan 1 / Jan 14 poster), screen_dir,
//   voice mode: voice, speed, music{bpm,key}, beats:[{id, say, scene, …scene fields, reveal, gap_before, sfx}]
//   music mode: bpm, key, sections: [...]
// Section scenes (every section also takes bars, parts, drop for beatmusic.py):
//   {scene:"stat",  bg, label, value, prefix, suffix, decimals, sub}      big number counting up on a full-bleed colour
//   {scene:"phone", bg, text, screens:[names], per:1}                     phone with real app screens, one swap per `per` beats
//   {scene:"words", bg, fg, text, sub}                                    big statement on a colour (hooks, tips, countdowns)
//   {scene:"pick",  bg, text, options:[{label, color}], sub}              fast flicker game: "screenshot now – that's your resolution"
//   {scene:"end",   text, sub, pill, follow, final:true}                  logo, name, call to action, follow chip
//   {scene:"date",  date, text, mood:"bright"|"grey"}                    the hook: "January 1 – New me." (confetti) / grey version
//   {scene:"turn",  text}                                                 the turn: white, the logo ring draws itself, big line
//   words also takes source (small line at the bottom, e.g. "Strava data")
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

// Words of a scene line appear as they are spoken: the line's tokens map onto the LAST spoken words of the beat.
function kinetic(ctx, text, words, f, x, y, { size = 96, font = 'IDBlack', color = '#fff', accent = '#FF6A3D', lineH = 1.08, maxW = 960, all = false } = {}) {
  const rows = text.split('\n').map(r => r.split(' ').filter(Boolean));
  const plain = rows.map(r => r.map(w => w.replace(/\*/g, '')).join(' '));
  let s = size; plain.forEach(r => { s = Math.min(s, fitFont(ctx, r, size, font, maxW)); });
  ctx.save(); ctx.font = `${s}px ${font}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const space = ctx.measureText(' ').width, n = rows.reduce((a, r) => a + r.length, 0);
  const ws = words || [], off = Math.max(0, ws.length - n);
  let k = 0, acc = false;
  rows.forEach((r, ri) => {
    const toks = r.map(w => {
      const st = w.startsWith('*'); if (st) acc = true;
      const res = { raw: w.replace(/\*/g, ''), accent: acc };
      if (w.endsWith('*') && (w.length > 1 || !st)) acc = false;
      return res;
    });
    const widths = toks.map(o => ctx.measureText(o.raw).width), total = widths.reduce((a, b) => a + b, 0) + space * (toks.length - 1);
    let cx = x - total / 2; const cy = y + (ri - (rows.length - 1) / 2) * s * lineH;
    toks.forEach((o, i) => {
      const w = ws[off + k]; k++;
      const age = all || !w ? 99 : f - (w.s - 1);
      if (age >= 0) {
        const a = clamp(age / 3), pop = 0.8 + 0.2 * easeOutBack(clamp(age / 6));
        ctx.save(); ctx.globalAlpha = a; ctx.translate(cx + widths[i] / 2, cy); ctx.scale(pop, pop);
        ctx.fillStyle = o.accent ? accent : color; ctx.textAlign = 'center'; ctx.fillText(o.raw, 0, (1 - clamp(age / 6)) * 20); ctx.restore();
      }
      cx += widths[i] + space;
    });
  });
  ctx.restore();
}

const CONF_COL = ['#FF6A3D', '#8B5CF6', '#14B8A6', '#6366F1', '#F43F5E', '#FFC53D', '#3B82F6'];
const CONFETTI = (() => { let s = 99; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 140 }, () => ({ x: r() * W, y: -r() * 900, vy: 6 + r() * 9, vx: (r() - 0.5) * 3, w: 10 + r() * 14, h: 6 + r() * 8, a: r() * 6.28, va: (r() - 0.5) * 0.3, c: CONF_COL[Math.floor(r() * CONF_COL.length)] })); })();
function confetti(ctx, age, { grey = false } = {}) {
  CONFETTI.forEach(p => {
    let y = grey ? H - 60 - (p.h * 2) - (p.x % 90) : p.y + age * p.vy * 1.6, x = p.x + (grey ? 0 : Math.sin(age / 9 + p.a) * 30 + age * p.vx);
    if (!grey && y > H + 40) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(grey ? p.a : p.a + age * p.va);
    ctx.globalAlpha = grey ? 0.35 : 0.95; ctx.fillStyle = grey ? '#4A4A4F' : p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
  });
}

function makeReel(scriptFile, timelineFile) {
  const script = JSON.parse(fs.readFileSync(scriptFile, 'utf8'));
  const raw = JSON.parse(fs.readFileSync(timelineFile, 'utf8'));
  const voice = Array.isArray(raw.beats);
  let tl;
  if (voice) {                         // narrate.py timeline: beats with words (frames), script keys copied onto each beat
    tl = X.loadTimeline(timelineFile);
    tl.bpm = (script.music && script.music.bpm) || 100;
  } else {
    tl = raw;
    const secs = script.sections;
    tl.beats = tl.sections.map((s, i) => ({ ...secs[i], ...s, id: s.id || 's' + i, s: Math.round(s.start * (tl.fps || 30)), e: Math.round(s.end * (tl.fps || 30)) }));
    tl.beats.forEach((b, i) => { b.next = i + 1 < tl.beats.length ? tl.beats[i + 1].s : tl.frames; });
  }
  const fps = tl.fps || 30, T = f => f / fps, beat = 60 / tl.bpm;
  const dir = path.resolve(path.dirname(scriptFile), script.screen_dir || '../screens');
  const cache = {};
  const screen = n => (cache[n] = cache[n] || img(path.join(dir, n + '.jpg')));
  tl.beats.forEach(b => (b.screens || []).forEach(screen));
  const ev = tl.events || { kick: [] };
  const dropT = voice ? ((tl.beats.find(b => b.reveal) || {}).start ?? 1e9) : 0;
  const kick = t => {
    if (voice) {                       // after the drop: pulse on every beat of the music; before it: nothing
      if (t < dropT) return 0;
      const ph = ((t - dropT) / beat) % 1; return Math.exp(-ph * beat * 8);
    }
    let v = 0; for (let i = ev.kick.length - 1; i >= 0; i--) { const d = t - ev.kick[i]; if (d < 0) continue; if (d > 0.6) break; v = Math.max(v, Math.exp(-d * 8)); } return v;
  };
  const sectionAt = f => { let cur = tl.beats[0]; tl.beats.forEach(b => { if (f >= b.s) cur = b; }); return cur; };
  const coverF = script.cover_at != null ? Math.round(script.cover_at * fps) : 0;
  const handle = L.BRAND.handle;

  function handleMark(ctx, dark) {
    ctx.save(); ctx.font = '30px IDBold'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.75)' : SUB; ctx.fillText(handle, W / 2, 110); ctx.restore();
  }
  // a scene's main line: spoken words appear as they are said (voice mode) or the whole line fades in (music mode)
  const say = (ctx, b, f, text, x, y, o) => voice ? kinetic(ctx, text, b.words, f, x, y, o) : lines(ctx, text, x, y, { ...o, alpha: clamp((f - b.s) / 5) });

  function stat(ctx, b, f, t, age, kE) {
    ctx.fillStyle = b.bg; ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    handleMark(ctx, true);
    if (script.chip && !voice) pill(ctx, script.chip, W / 2, 300, { alpha: clamp(age / 5) });
    const a = clamp(age / 5), up = (1 - easeOut(clamp(age / 9))) * 50;
    lines(ctx, b.label, W / 2, 560 + up, { size: 66, font: 'IDXBold', alpha: a });
    const cnt = easeOut(clamp(age / (voice ? Math.max(18, (b.next - b.s) * 0.6) : fps * beat * 3)));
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
    say(ctx, b, f, b.text, W / 2, 290, { size: 80, color: INK, accent: b.accent || '#FF6A3D' });
    // screens: one per music beat after the drop (voice) or per `per` beats (music); last screen holds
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
    const z = 1 + 0.03 * clamp(age / 60) + 0.025 * kE;   // slow push-in
    ctx.save(); ctx.translate(W / 2, 820); ctx.scale(z, z);
    say(ctx, b, f, b.text, 0, 0, { size: b.size || 130, color: b.fg || '#fff', accent: b.accent || '#FF6A3D' });
    ctx.restore();
    if (b.sub) lines(ctx, b.sub, W / 2, 1110, { size: 46, font: 'IDSemi', color: b.subColor || '#A1A1A6', alpha: clamp((age - 6) / 8), lineH: 1.32 });
    if (b.source) lines(ctx, b.source, W / 2, 1290, { size: 30, font: 'IDSemi', color: '#6E6E73', alpha: clamp((age - 10) / 8) });
  }

  function dateScene(ctx, b, f, t, age, kE) {
    const grey = b.mood === 'grey';
    if (grey) { ctx.fillStyle = '#1B1B1E'; ctx.fillRect(0, 0, W, H); }
    else {
      const g = ctx.createRadialGradient(W / 2, 760, 50, W / 2, 760, 1100); g.addColorStop(0, '#2A2140'); g.addColorStop(1, '#0B0B0D');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    handleMark(ctx, true);
    confetti(ctx, age, { grey });
    const dz = 1 + (grey ? -0.02 : 0.04) * clamp(age / 40);
    ctx.save(); ctx.translate(W / 2, 640); ctx.scale(dz, dz);
    lines(ctx, b.date, 0, 0, { size: 92, font: 'IDXBold', color: grey ? '#6E6E73' : '#FFFFFF', alpha: clamp(age / 4) });
    ctx.restore();
    ctx.save(); ctx.translate(W / 2, 860); ctx.scale(dz, dz);
    say(ctx, b, f, b.text, 0, 0, { size: 190, color: grey ? '#8E8E93' : '#FFFFFF', accent: '#FFC53D' });
    ctx.restore();
  }

  function turn(ctx, b, f, t, age, kE) {
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
    handleMark(ctx, false);
    // the logo's progress ring sweeps in segment by segment
    const k = easeOut(clamp(age / 18)), r = 130 * (1 + 0.04 * kE);
    ctx.save(); ctx.translate(W / 2, 520);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
    const SEG = ['#FF6A3D', '#8B5CF6', '#14B8A6', '#6366F1'], gap = 0.16, span = (5.24 - gap * 3) / 4;
    ctx.lineWidth = r * 0.14; ctx.lineCap = 'round';
    SEG.forEach((c, i) => {
      const p = clamp(k * 4 - i); if (p <= 0) return;
      const a0 = -Math.PI / 2 + i * (span + gap); ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(0, 0, r * 0.64, a0, a0 + span * p); ctx.stroke();
    });
    if (k > 0.9) { ctx.lineWidth = r * 0.13; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-r * 0.26, r * 0.02); ctx.lineTo(-r * 0.07, r * 0.21); ctx.lineTo(r * 0.29, -r * 0.18); ctx.stroke(); }
    ctx.restore();
    say(ctx, b, f, b.text, W / 2, 900, { size: 130, color: INK, accent: b.accent || '#FF6A3D' });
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

  // grid / link-preview cover: Jan 1 bright on top, Jan 14 grey below
  function splitCover(ctx) {
    const g = ctx.createRadialGradient(W / 2, 420, 50, W / 2, 420, 900); g.addColorStop(0, '#2A2140'); g.addColorStop(1, '#0B0B0D');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H / 2);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H / 2); ctx.clip(); confetti(ctx, 40); ctx.restore();
    ctx.fillStyle = '#1B1B1E'; ctx.fillRect(0, H / 2, W, H / 2);
    lines(ctx, 'January 1', W / 2, 520, { size: 80, font: 'IDXBold', color: '#fff' });
    lines(ctx, 'New me.', W / 2, 700, { size: 190, color: '#fff' });
    lines(ctx, 'January 14', W / 2, 1180, { size: 80, font: 'IDXBold', color: '#6E6E73' });
    lines(ctx, 'Same me.', W / 2, 1360, { size: 190, color: '#8E8E93' });
    handleMark(ctx, true);
  }

  const SCENES = { stat, phone: phoneScene, words, pick: pickScene, end, date: dateScene, turn };

  function draw(ctx, f0) {
    if (f0 <= 2 && script.cover === 'split') { splitCover(ctx); X.grain(ctx, 0, 0.03); return; }   // held 0.1 s: it is also Instagram's cover frame
    const isCover = f0 === 0 && coverF > 0, f = isCover ? coverF : f0, t = T(f);
    const b = sectionAt(f), age = f - b.s, kE = kick(t);
    (SCENES[b.scene] || words)(ctx, b, f, t, age, isCover ? 0 : kE);
    if (age < 3 && b.s > 0 && !isCover && (b.flash ?? true)) X.flash(ctx, 0.3 * (1 - age / 3));
    X.grain(ctx, f, 0.03);
  }
  return { script, tl, frames: tl.frames, draw };
}
module.exports = { makeReel };
