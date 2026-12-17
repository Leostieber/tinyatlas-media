// Spielpause: beat-game reels. No voice; the generated music is the clock (beatmusic.py writes the timeline).
// A stage with an LED wall at the top, a crowd split into two colours below. A side lights up and moves with
// "its" instrument (left = drums, right = bass). Text cues tell viewers what to do. The groove runs from frame 0.
// Rewatch hook: one person in the crowd dances exactly like everyone else, only half a beat late (every dancer has a
// little timing jitter and idle nodding, so the late one only shows if you really look); the last section points at them.
//
// Script: name, module: "beatgame.js", brand{…}, chip, title, cover_at, bpm, key,
//   sections: [{id, bars, parts, lit, text, sub, accent, countdown, drop, reveal: "hidden"}]
//   hidden: {side: "right", row: 3, x: 790}
const fs = require('fs');
const L = require('./lib');
const X = require('./fx');
const { W, H, clamp, lerp, easeOut, easeInOut, easeOutBack } = L;

const COL = { left: '#FF8A3D', right: '#3DD6FF', both: '#FFD23D', none: '#FFFFFF' };
const DIM = 'rgba(150,140,190,0.28)';

// ---------------------------------------------------------------- crowd
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function makeCrowd(hidden) {
  const r = rnd(42), people = [];
  for (let row = 0; row < 7; row++) {
    const s = 0.55 + row * 0.11, y = 905 + row * 96, dx = 112 * s, off = (row % 2) * dx / 2 - 30;
    for (let x = off; x < W + 60; x += dx) {
      const px = x + (r() - 0.5) * 18 * s;
      if (Math.abs(px - 540) < 18 * s) continue;       // a thin aisle in the middle
      people.push({ x: px, y: y + (r() - 0.5) * 10 * s, s, side: px < 540 ? 'left' : 'right', phase: r() * 0.12, hat: r() < 0.18 ? 'cap' : r() < 0.3 ? 'bun' : null, w: 0.9 + r() * 0.25, armL: r() < 0.5,
        jit: (r() - 0.5) * 0.05, amp: 0.8 + r() * 0.35, br: r() * 6.28 });
    }
  }
  // the one who never stops
  let best = null, bd = 1e9;
  people.forEach(p => { const d = Math.abs(p.x - hidden.x) + Math.abs(p.y - (905 + hidden.row * 96)) * 3; if (p.side === hidden.side && d < bd) { bd = d; best = p; } });
  if (best) best.hidden = true;
  return people;
}
function drawPerson(ctx, p, c, lit, up, bounce) {
  const s = p.s, y = p.y - bounce, x = p.x;
  const bw = 62 * s * p.w, hr = 30 * s;
  const stroke = lit > 0.02 ? X.mix(c, c, 0, 0.35 + 0.65 * lit) : DIM;
  ctx.lineWidth = 3.2 * s; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // arms (behind the body): from shoulders up when "up"
  if (up > 0.02) {
    [-1, 1].forEach(sd => {
      const sx = x + sd * bw * 0.62, sy = y + 18 * s, a = (sd * 0.42 + Math.sin((p.phase + bounce * 0.01) * 20) * 0.08) * up;
      const ex = sx + Math.sin(a) * 92 * s, ey = sy - Math.cos(a) * 92 * s * up - 10 * s * (1 - up);
      ctx.lineWidth = 17 * s; ctx.strokeStyle = '#120E22'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.lineWidth = 3.2 * s; ctx.strokeStyle = stroke;
      ctx.beginPath(); ctx.moveTo(sx - 8 * s, sy); ctx.lineTo(ex - 8 * s, ey); ctx.moveTo(sx + 8 * s, sy); ctx.lineTo(ex + 8 * s, ey); ctx.stroke();
      ctx.fillStyle = '#120E22'; ctx.beginPath(); ctx.arc(ex, ey, 10 * s, 0, 6.283); ctx.fill(); ctx.stroke();
    });
  }
  // body
  ctx.fillStyle = '#120E22'; ctx.lineWidth = 3.2 * s; ctx.strokeStyle = stroke;
  ctx.beginPath(); ctx.moveTo(x - bw, y + 160 * s); ctx.lineTo(x - bw, y + 34 * s); ctx.quadraticCurveTo(x - bw, y + 6 * s, x - bw * 0.55, y + 4 * s);
  ctx.lineTo(x + bw * 0.55, y + 4 * s); ctx.quadraticCurveTo(x + bw, y + 6 * s, x + bw, y + 34 * s); ctx.lineTo(x + bw, y + 160 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  // head
  ctx.beginPath(); ctx.arc(x, y - hr * 0.55, hr, 0, 6.283); ctx.fill(); ctx.stroke();
  if (p.hat === 'cap') { ctx.beginPath(); ctx.arc(x, y - hr * 0.7, hr * 1.02, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(x + hr * 1.5, y - hr * 0.62); ctx.stroke(); }
  if (p.hat === 'bun') { ctx.beginPath(); ctx.arc(x, y - hr * 1.65, hr * 0.42, 0, 6.283); ctx.fill(); ctx.stroke(); }
  // glow line on the lit side's shoulders
  if (lit > 0.4) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (lit - 0.4) * 0.5; ctx.lineWidth = 9 * s; ctx.strokeStyle = c;
    ctx.beginPath(); ctx.arc(x, y - hr * 0.55, hr, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.restore(); }
}

// ---------------------------------------------------------------- reel
function makeReel(scriptFile, timelineFile) {
  const script = JSON.parse(fs.readFileSync(scriptFile, 'utf8'));
  const tl = JSON.parse(fs.readFileSync(timelineFile, 'utf8'));
  const fps = tl.fps || 30, T = f => f / fps;
  tl.beats = tl.sections.map((s, i) => ({ ...s, id: s.id || 's' + i, s: Math.round(s.start * fps), e: Math.round(s.end * fps) }));
  tl.beats.forEach((b, i) => { b.next = i + 1 < tl.beats.length ? tl.beats[i + 1].s : tl.frames; });
  const accent = L.BRAND.accent;
  const crowd = makeCrowd(script.hidden || { side: 'right', row: 3, x: 790 });
  const hiddenP = crowd.find(p => p.hidden);
  const ev = tl.events, beat = 60 / tl.bpm;
  const sectionAt = f => { let cur = tl.beats[0]; tl.beats.forEach(b => { if (f >= b.s) cur = b; }); return cur; };
  const env = (list, t, k = 9) => { let v = 0; for (let i = list.length - 1; i >= 0; i--) { const d = t - list[i]; if (d < 0) continue; if (d > 0.6) break; v = Math.max(v, Math.exp(-d * k)); } return v; };
  function litAt(t, side) {           // 1 = this side is lit now, 0.5 = soft (outro)
    let v = 0;
    for (const [a, b, sd] of tl.lit) {
      if (t < a || t >= b) continue;
      if (sd === side || sd === 'both') v = 1; else if (sd === 'both_soft') v = Math.max(v, 0.5);
    }
    return v;
  }
  const CONF = Array.from({ length: 90 }, (_, i) => ({ x: (i * 97) % 1080, v: 4 + (i * 13) % 7, w: (i * 31) % 360, c: ['#FF8A3D', '#3DD6FF', '#FFD23D', '#FF5DA2'][i % 4], s: 8 + (i % 5) * 2 }));

  const coverF = script.cover_at != null ? Math.round(script.cover_at * fps) : 0;
  function draw(ctx, f0) {
    const isCover = f0 === 0 && coverF > 0, f = isCover ? coverF : f0, t = T(f);
    const sec = sectionAt(f), age = f - sec.s;
    const dEnv = env(ev.drum, t), bEnv = env(ev.bass, t, 11), kEnv = env(ev.kick, t, 7);
    const litL = litAt(t, 'left'), litR = litAt(t, 'right');
    const drop = !!sec.drop, reveal = sec.reveal === 'hidden';
    // ---- background & stage
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B0820'); g.addColorStop(0.5, '#17102E'); g.addColorStop(1, '#07060F');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const zoom = 1 + (drop ? 0.018 * kEnv : 0);
    ctx.save(); ctx.translate(540, 900); ctx.scale(zoom, zoom); ctx.translate(-540, -900);
    // side haze
    [['left', litL, 0], ['right', litR, 540]].forEach(([sd, l, x0]) => {
      if (l <= 0) return; const hz = ctx.createRadialGradient(x0 + 270, 1150, 40, x0 + 270, 1150, 620);
      hz.addColorStop(0, X.mix(COL[sd], COL[sd], 0, 0.28 * l)); hz.addColorStop(1, X.mix(COL[sd], COL[sd], 0, 0)); ctx.fillStyle = hz; ctx.fillRect(x0, 700, 540, 1000);
    });
    // truss + lamps + beams
    ctx.fillStyle = '#2A2347'; ctx.fillRect(80, 360, 920, 14);
    for (let i = 0; i < 8; i++) {
      const lx = 125 + i * 118, sd = lx < 540 ? 'left' : 'right', l = sd === 'left' ? litL : litR, c = COL[sd];
      ctx.fillStyle = l > 0.1 ? c : '#3A3360'; ctx.beginPath(); ctx.arc(lx, 386, 13, 0, 6.283); ctx.fill();
      if (l > 0.05) {
        const a = Math.sin(t * 1.7 + i) * 0.35 + (sd === 'left' ? 0.2 : -0.2), len = 1100;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const bg = ctx.createLinearGradient(lx, 386, lx + Math.sin(a) * len, 386 + Math.cos(a) * len);
        bg.addColorStop(0, X.mix(c, c, 0, 0.22 * l * (0.6 + 0.4 * (sd === 'left' ? dEnv : bEnv)))); bg.addColorStop(1, X.mix(c, c, 0, 0));
        ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(lx, 386);
        ctx.lineTo(lx + Math.sin(a - 0.08) * len, 386 + Math.cos(a - 0.08) * len); ctx.lineTo(lx + Math.sin(a + 0.08) * len, 386 + Math.cos(a + 0.08) * len); ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }
    // LED wall with live bars
    ctx.save(); ctx.fillStyle = '#0A0716'; ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 3; L.roundRect(ctx, 120, 420, 840, 300, 22); ctx.fill(); ctx.stroke();
    ctx.beginPath(); L.roundRect(ctx, 120, 420, 840, 300, 22); ctx.clip();
    for (let i = 0; i < 36; i++) {
      const left = i < 18, c = left ? COL.left : COL.right, l = left ? litL : litR, e = left ? dEnv : bEnv;
      const k = left ? 17 - i : i - 18, hgt = (24 + 200 * e * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7 + t * 9)))) * (0.25 + 0.75 * l) * Math.exp(-k * 0.06);
      const bx = 150 + i * 22.5, by = 570;
      ctx.fillStyle = l > 0.05 ? c : 'rgba(255,255,255,0.12)'; L.roundRect(ctx, bx, by - hgt / 2, 12, hgt, 6); ctx.fill();
    }
    ctx.restore();
    // meters / labels
    [['DRUMS', 'left', litL, 150], ['BASS', 'right', litR, 930]].forEach(([txt, sd, l, x]) => {
      ctx.save(); ctx.font = '40px IDBlack'; ctx.textAlign = sd === 'left' ? 'left' : 'right'; ctx.textBaseline = 'middle';
      ctx.fillStyle = l > 0.1 ? COL[sd] : 'rgba(255,255,255,0.35)'; if (l > 0.1) { ctx.shadowColor = COL[sd]; ctx.shadowBlur = 20; }
      ctx.fillText(txt, x, 760); ctx.restore();
    });
    // ---- crowd (back rows first)
    crowd.forEach(p => {
      const sd = p.side, c = COL[sd];
      // everybody has their own tiny timing and size of move; the hidden one is half a beat late, nothing else
      const tp = t - p.jit - (p.hidden && !isCover ? beat / 2 : 0);
      let l = sd === 'left' ? litL : litR, e = env(sd === 'left' ? ev.drum : ev.bass, tp, sd === 'left' ? 9 : 11), ke = env(ev.kick, tp, 7);
      let up = clamp(l * 1.2), bounce = e * 22 * p.s * l * p.amp;
      bounce += ke * 5 * p.s * (1 - l) + Math.sin(t * 2.1 + p.br) * 1.2 * p.s;   // unlit people still nod a little; breathing
      if (reveal && !p.hidden) { l *= 0.3; up *= 0.3; bounce *= 0.3; }
      if (reveal && p.hidden && !isCover) { l = 1; up = 1; bounce = e * 22 * p.s * p.amp; }
      drawPerson(ctx, p, c, l, up, bounce);
    });
    ctx.restore();
    // ---- drop: flash + confetti
    if (drop) {
      if (age < 6) X.flash(ctx, 0.6 * (1 - age / 6));
      CONF.forEach(cf => {
        const yy = -40 + ((age * cf.v + cf.w * 3) % 1500), xx = cf.x + Math.sin(age / 9 + cf.w) * 30;
        ctx.save(); ctx.translate(xx, yy + 300); ctx.rotate(age / 7 + cf.w); ctx.fillStyle = cf.c; ctx.fillRect(-cf.s / 2, -cf.s / 4, cf.s, cf.s / 2); ctx.restore();
      });
    }
    // ---- countdown digits on the LED wall
    if (sec.countdown) {
      let k = -1; ev.tick.forEach((tk, i) => { if (t >= tk - 0.03) k = i; });
      if (k >= 0) { const tk = ev.tick[k], a = (t - tk) * fps; X.heroText(ctx, String(3 - k), 540, 575, { size: 220, color: '#FFFFFF', pop: 1 + 0.45 * (1 - easeOut(clamp(a / 7))), glow: 40 }); }
    }
    // ---- hidden reveal: spotlight + ring + arrow
    if (reveal && hiddenP && !isCover) {
      const p = hiddenP, a = clamp(age / 10), cy = p.y - 30 * p.s;
      ctx.save(); ctx.globalAlpha = a;
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 7; ctx.shadowColor = '#fff'; ctx.shadowBlur = 24; ctx.setLineDash([16, 12]); ctx.lineDashOffset = -f * 2;
      ctx.beginPath(); ctx.arc(p.x, cy, 95 * p.s + 20 + 6 * Math.sin(f / 4), 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
      const ay = cy - 150 * p.s - 40 - 10 * Math.abs(Math.sin(f / 5));
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(p.x, ay + 60); ctx.lineTo(p.x - 26, ay + 20); ctx.lineTo(p.x - 10, ay + 20); ctx.lineTo(p.x - 10, ay - 40); ctx.lineTo(p.x + 10, ay - 40); ctx.lineTo(p.x + 10, ay + 20); ctx.lineTo(p.x + 26, ay + 20); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // ---- text cue band
    const g2 = ctx.createLinearGradient(0, 800, 0, 1000); g2.addColorStop(0, 'rgba(7,6,15,0)'); g2.addColorStop(0.3, 'rgba(7,6,15,0.55)'); g2.addColorStop(1, 'rgba(7,6,15,0)');
    if (sec.text && !isCover) {
      const pop = 0.7 + 0.3 * easeOutBack(clamp(age / 8)), al = clamp(age / 4), ac = sec.accent ? (COL[sec.accent] || sec.accent) : accent;
      ctx.save(); ctx.translate(540, 845); ctx.scale(pop, pop);
      L.richText(ctx, sec.text, 0, 0, { size: 70, alpha: al, maxW: 1000, accent: ac });
      if (sec.sub) L.richText(ctx, sec.sub, 0, 78, { size: 44, font: 'IDXBold', alpha: al * 0.9, maxW: 960, accent: ac });
      ctx.restore();
    }
    // header
    const hg = ctx.createLinearGradient(0, 0, 0, 380); hg.addColorStop(0, 'rgba(5,4,12,0.95)'); hg.addColorStop(1, 'rgba(5,4,12,0)');
    ctx.fillStyle = hg; ctx.fillRect(0, 0, W, 380);
    L.watermark(ctx, 0.7);
    X.titleCard(ctx, isCover ? 0 : f, { title: script.title, chip: script.chip, collapse: Math.max(12, Math.min(tl.beats[0].next - 6, 40)) });
    if (reveal && !isCover) X.followChip(ctx, f, sec.s + 20, { line: script.follow_line || 'Jeden Tag ein neues Spiel' });
    X.vignette(ctx, 0.5);
    X.grain(ctx, f, 0.05);
  }
  return { script, tl, frames: tl.frames, draw };
}
module.exports = { makeReel };
