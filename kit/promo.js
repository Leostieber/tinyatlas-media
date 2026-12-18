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
//   {scene:"story", set:"night"|"night_grey"|"goals"|"tiny"|"montage", notes, blocks, vignettes}   illustrated person story.
//     Beats before the reveal beat look like a normal creator story: creator-style captions, no handle, no logo.
// Text: \n for lines, *word* = accent colour. No emoji in video text (the font has none).
const fs = require('fs');
const path = require('path');
const { Image } = require('@napi-rs/canvas');
const L = require('./lib');
const X = require('./fx');
const PS = require('./person');
const { W, H, clamp, easeOut, easeOutBack, easeInOut } = L;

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

// Match the shown tokens to the spoken words in order (by spelling); unmatched tokens take the previous word's time.
function alignTokens(tokens, words) {
  const nz = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const out = []; let j = 0, last = null;
  tokens.forEach(tok => {
    let k = j; while (k < words.length && nz(words[k].raw || words[k].w) !== nz(tok)) k++;
    if (k < words.length) { last = words[k]; j = k + 1; }
    out.push(last || words[0] || null);
  });
  return out;
}
// Words of a scene line appear as they are spoken (aligned by spelling to the beat's words).
function kinetic(ctx, text, words, f, x, y, { size = 96, font = 'IDBlack', color = '#fff', accent = '#FF6A3D', lineH = 1.08, maxW = 960, all = false } = {}) {
  const rows = text.split('\n').map(r => r.split(' ').filter(Boolean));
  const plain = rows.map(r => r.map(w => w.replace(/\*/g, '')).join(' '));
  let s = size; plain.forEach(r => { s = Math.min(s, fitFont(ctx, r, size, font, maxW)); });
  ctx.save(); ctx.font = `${s}px ${font}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const space = ctx.measureText(' ').width;
  const ws = words || [], al = alignTokens(rows.flat().map(w => w.replace(/\*/g, '')), ws);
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
      const w = al[k]; k++;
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
    // visuals always come from the current script (the timeline only owns timing and words)
    const byId = Object.fromEntries((script.beats || []).map(b => [b.id, b]));
    tl.beats.forEach(b => { const sb = byId[b.id]; if (sb) for (const [k, v] of Object.entries(sb)) if (!['say', 'start', 'end', 'words', 's', 'e', 'next', 'i'].includes(k)) b[k] = v; });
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
  let curBeat = null;

  function handleMark(ctx, dark) {
    if (curBeat && voice && tl.beats.indexOf(curBeat) < Math.max(0, tl.beats.findIndex(b => b.reveal))) return;   // story half: no branding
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
    if (b.badge) { const kb = easeOutBack(clamp((age - 8) / 8)); if (kb > 0) { ctx.save(); ctx.translate(W / 2 + 300, 470); ctx.rotate(0.18); ctx.scale(kb, kb);
      PS.circle(ctx, 0, 0, 92, '#FF6A3D'); ctx.fillStyle = '#fff'; ctx.font = '50px IDBlack'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.badge, 0, 4); ctx.restore(); } }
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


  // ------------------------------------------------------------ illustrated story (person)
  const revealIdx = Math.max(0, tl.beats.findIndex(b => b.reveal));
  const isStoryHalf = b => voice && revealIdx > 0 && tl.beats.indexOf(b) < revealIdx;
  const nrm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const wordAt = (b, w0) => { const w = (b.words || []).find(x => nrm(x.raw) === nrm(w0)); return w ? w.s : b.s; };

  // creator-style caption: white heavy text with a dark outline, spoken words pop in
  function creatorCaption(ctx, b, f, text, y = 330) {
    ctx.save();
    const rows = text.split('\n'); let s = 96; rows.forEach(r => { s = Math.min(s, fitFont(ctx, r.replace(/\*/g, ''), 96, 'IDBlack', 960)); });
    ctx.font = `${s}px IDBlack`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    const ws = b.words || [], toks = rows.map(r => r.split(' ')), al = alignTokens(toks.flat().map(w => w.replace(/\*/g, '')), ws);
    let k = 0;
    toks.forEach((r, ri) => {
      const plain = r.map(w => w.replace(/\*/g, '')), widths = plain.map(w => ctx.measureText(w).width), sp = ctx.measureText(' ').width;
      let cx = W / 2 - (widths.reduce((a, c) => a + c, 0) + sp * (r.length - 1)) / 2; const cy = y + (ri - (rows.length - 1) / 2) * s * 1.12;
      r.forEach((w, i) => {
        const wd = al[k]; k++;
        const age = wd ? f - (wd.s - 1) : 99;
        if (age >= 0) {
          const pop = 0.85 + 0.15 * easeOutBack(clamp(age / 5));
          ctx.save(); ctx.translate(cx + widths[i] / 2, cy); ctx.scale(pop, pop); ctx.globalAlpha = clamp(age / 2);
          ctx.lineWidth = s * 0.2; ctx.strokeStyle = '#0A0A0C'; ctx.strokeText(plain[i], 0, 0);
          ctx.fillStyle = w.includes('*') ? '#FFC53D' : '#FFFFFF'; ctx.fillText(plain[i], 0, 0); ctx.restore();
        }
        cx += widths[i] + sp;
      });
    });
    ctx.restore();
  }

  function stickyNotes(ctx, b, f, notes, crumpled) {
    if (crumpled) {   // the same notes, now crumpled on the floor
      [[260, 1690], [470, 1760], [700, 1700]].forEach(([x, y], i) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(i * 0.7);
        ctx.fillStyle = ['#8E8A6A', '#7F7B60', '#8A8670'][i]; ctx.beginPath();
        for (let a = 0; a < 6.283; a += 0.7) { const r = 34 + ((a * 13 + i * 7) % 11); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8); }
        ctx.closePath(); ctx.fill(); ctx.restore();
      });
      return;
    }
    notes.forEach((note, i) => {
      const at = wordAt(b, note.split(' ')[0]), age = f - at; if (age < 0) return;
      const k = easeOutBack(clamp(age / 8)), x = 560 + i * 150, y = 560 + (i % 2) * 120, rot = [-0.08, 0.06, -0.03][i % 3];
      ctx.save(); ctx.translate(x + 70, y + 60); ctx.rotate(rot); ctx.scale(k, k);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-66, -52, 140, 120);
      ctx.fillStyle = ['#FFE27A', '#FFB4A8', '#B8F0D2'][i % 3]; ctx.fillRect(-70, -60, 140, 120);
      ctx.fillStyle = '#3A3020'; ctx.font = '26px IDXBold'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      note.split(' ').forEach((w, j, arr) => ctx.fillText(w, 0, (j - (arr.length - 1) / 2) * 30));
      ctx.restore();
    });
  }

  const GOAL_COL = ['#7D8597', '#6C7486', '#8B92A3', '#5F6676'];
  function goalBlocks(ctx, blocks, age, shrink = 0, t = 0, bpm = 128) {
    const beat = t * bpm / 60, ph = beat % 1, on = Math.floor(beat) % blocks.length;
    blocks.forEach((label, i) => {
      const bw = 560 - i * 40, bh = 140, x = 540 + (i % 2 ? 18 : -18), y = 800 - i * 140 + Math.sin(age / 6 + i) * 6;
      const k = 1 - shrink;                         // shrink → tiny colourful cubes that hop on the beat, one tick each
      const hop = shrink >= 1 && i === on ? -Math.sin(ph * Math.PI) * 70 : 0;
      const tx = 690 + i * 95, ty = 1640 + hop;
      const cx = x + (tx - x) * shrink, cy = y + (ty - y) * shrink, sw = bw * k + 60 * shrink, sh = bh * k + 60 * shrink;
      ctx.save(); ctx.translate(cx, cy);
      ctx.fillStyle = shrink > 0 ? X.mix(GOAL_COL[i], CONF_COL[i], shrink) : GOAL_COL[i];
      L.roundRect(ctx, -sw / 2, -sh / 2, sw, sh, 18 * k + 10 * shrink); ctx.fill();
      if (k > 0.5 && shrink < 0.5) { ctx.globalAlpha = (k - 0.5) * 2; ctx.fillStyle = '#FFFFFF'; ctx.font = `${Math.round(46 * k)}px IDBlack`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 0, 2); }
      if (shrink >= 1) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-4, 13); ctx.lineTo(17, -12); ctx.stroke(); }
      ctx.restore();
    });
  }

  function habitPill(ctx, label, color, age) {
    const k = easeOutBack(clamp(age / 8)); if (k <= 0) return;
    ctx.save(); ctx.translate(W / 2, 640); ctx.scale(k, k);
    ctx.font = '46px IDXBold'; const w = ctx.measureText(label).width + 150;
    ctx.fillStyle = '#FFFFFF'; ctx.shadowColor = 'rgba(0,0,0,0.15)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
    L.roundRect(ctx, -w / 2, -48, w, 96, 48); ctx.fill(); ctx.shadowColor = 'transparent';
    PS.circle(ctx, -w / 2 + 52, 0, 28, color);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-w / 2 + 40, 0); ctx.lineTo(-w / 2 + 49, 10); ctx.lineTo(-w / 2 + 65, -10); ctx.stroke();
    ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(label, -w / 2 + 98, 2);
    ctx.restore();
  }

  function storyScene(ctx, b, f, t, age, kE) {
    const set = b.set, storyHalf = isStoryHalf(b);
    if (set === 'night' || set === 'night_grey') {
      const grey = set === 'night_grey' ? 1 : 0, len = Math.max(1, (b.e || b.s + 90) - b.s);
      const z = 1 + 0.07 * easeInOut(clamp(age / len));                 // slow push-in, like a phone camera creeping closer
      ctx.save(); ctx.translate(540, 1300); ctx.scale(z, z); ctx.translate(-540, -1300);
      PS.bedroom(ctx, { grey, clock: b.clock || (grey ? '01:37' : '23:58'), date: b.date || (grey ? 'Jan 14' : 'Dec 31'), t });
      stickyNotes(ctx, b, f, b.notes || [], grey);
      PS.drawPerson(ctx, grey ? 'slouch_phone' : 'sit_phone', { x: 520, y: 1660, s: 1.55, hoodie: '#7C8AA8', mood: grey ? 'tired' : 'down', night: 0.45, t, lit: true });
      PS.blanket(ctx, { grey });
      // the screen light changes as he scrolls: a new post every ~0.4 s
      const step = Math.floor(f / 11), rnd = n => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
      const hue = ['#7AA7FF', '#FFB07A', '#B58CFF', '#7AFFD0', '#FF7AA2'][Math.floor(rnd(step) * 5)];
      const g = ctx.createRadialGradient(520, 1330, 40, 520, 1330, 520); g.addColorStop(0, hue); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.16 + 0.14 * rnd(step + 7); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(0, 700, W, 1200);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
      if (grey) { ctx.fillStyle = 'rgba(20,20,24,0.25)'; ctx.fillRect(0, 0, W, H); }
    } else if (set === 'goals') {
      ctx.fillStyle = '#E7E5E1'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#D6D3CD'; ctx.fillRect(0, 1560, W, H - 1560);
      goalBlocks(ctx, b.blocks || [], age);
      PS.drawPerson(ctx, 'hold_up', { x: 540, y: 1390, s: 1.15, hoodie: '#7C8AA8', mood: 'strained', t });
    } else if (set === 'tiny') {
      const k = easeInOut(clamp(age / 16));
      ctx.fillStyle = X.mix('#E7E5E1', '#FFFFFF', k); ctx.fillRect(0, 0, W, H);
      goalBlocks(ctx, b.blocks || [], age, k, t, tl.bpm);
      const late = b.words && b.words.length ? f >= wordAt(b, 'one') : age > 40;
      const ph = (t * tl.bpm / 60) % 1, jump = k >= 1 ? -Math.abs(Math.sin(ph * Math.PI)) * 26 : 0;   // bounces to the beat
      PS.drawPerson(ctx, late ? 'phone_show' : 'cheer', { x: 430, y: 1330 + jump, s: 1.2, hoodie: k > 0.5 ? '#FF6A3D' : '#7C8AA8', mood: 'happy', t, lit: 'tick' });
    } else if (set === 'montage') {
      const vs = b.vignettes || [];
      let i = 0; vs.forEach((v, j) => { if (f >= wordAt(b, v.cue)) i = j; });
      const v = vs[i], vAge = f - wordAt(b, v.cue);
      ctx.fillStyle = v.bg; ctx.fillRect(0, 0, W, H);
      if (v.pose === 'sleep') {
        ctx.fillStyle = X.mix(v.bg, '#000000', 0.25); L.roundRect(ctx, 140, 1300, 800, 160, 40); ctx.fill();
        PS.drawPerson(ctx, 'sleep', { x: 600, y: 1330, s: 1.25, hoodie: '#4F46E5', t });
        PS.circle(ctx, 860, 860, 60, '#FFF1C2'); PS.circle(ctx, 836, 846, 58, v.bg);
      } else if (v.pose === 'read') {
        ctx.fillStyle = X.mix(v.bg, '#000000', 0.18); L.roundRect(ctx, 250, 1000, 580, 620, 90); ctx.fill();   // armchair back
        PS.drawPerson(ctx, 'read', { x: 540, y: 1420, s: 1.25, hoodie: '#FF6A3D', mood: 'calm', t });
        ctx.fillStyle = X.mix(v.bg, '#000000', 0.28); L.roundRect(ctx, 190, 1380, 150, 300, 60); ctx.fill(); L.roundRect(ctx, 740, 1380, 150, 300, 60); ctx.fill();
      } else {
        PS.drawPerson(ctx, v.pose || 'stretch', { x: 600, y: 1350, s: 1.2, hoodie: v.hoodie || '#8B5CF6', mood: 'happy', t });
        // the phone, face down on a little table
        ctx.fillStyle = X.mix(v.bg, '#000000', 0.25); L.roundRect(ctx, 120, 1450, 260, 30, 12); ctx.fill(); ctx.fillRect(235, 1480, 30, 200);
        ctx.fillStyle = '#111'; L.roundRect(ctx, 175, 1426, 150, 26, 8); ctx.fill();
      }
      habitPill(ctx, v.pill, v.color, vAge);
    }
    if (storyHalf) creatorCaption(ctx, b, f, b.text, set === 'goals' ? 205 : 330);
    else say(ctx, b, f, b.text, W / 2, 300, { size: 84, color: INK, accent: b.accent || '#FF6A3D' });
  }

  const SCENES = { stat, phone: phoneScene, words, pick: pickScene, end, date: dateScene, turn, story: storyScene };

  function draw(ctx, f0) {
    if (f0 <= 2 && script.cover === 'split') { splitCover(ctx); X.grain(ctx, 0, 0.03); return; }   // held 0.1 s: it is also Instagram's cover frame
    const isCover = f0 === 0 && coverF > 0, f = isCover ? coverF : f0, t = T(f);
    const b = sectionAt(f), age = f - b.s, kE = kick(t); curBeat = b;
    (SCENES[b.scene] || words)(ctx, b, f, t, age, isCover ? 0 : kE);
    if (age < 3 && b.s > 0 && !isCover && (b.flash ?? true)) X.flash(ctx, 0.3 * (1 - age / 3));
    X.grain(ctx, f, 0.03);
  }
  return { script, tl, frames: tl.frames, draw };
}
module.exports = { makeReel };
