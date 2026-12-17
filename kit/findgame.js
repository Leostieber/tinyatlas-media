// Spielpause: "Finde ihn" search games set to music. No voice; the generated music is the clock (beatmusic.py).
// A crowd dances on the kick. Every dancer wears a number. ONE of them does exactly the same moves, only half a beat
// late. The viewer gets a clear task in the first second, a visible timer, and NO solution in the video: at "Zeit um!"
// they are asked to comment the number; the answer comes in the next game (script.last_answer shows yesterday's).
//
// Script: name, module: "findgame.js", brand{…}, chip, title, cover_at, bpm, key, hidden_n, seed, last_answer,
//   late (fraction of a beat, default 0.5; 0.3 = tricky), hidden_move ("bounce" = least visible), decoys (on-time swayers),
//   sections: [{id, bars, parts, text, sub, timer: true, tick_last, final: true, drop}]
const fs = require('fs');
const L = require('./lib');
const X = require('./fx');
const { W, H, clamp, easeOut, easeOutBack } = L;

const PAL = ['#FF8A3D', '#3DD6FF', '#FFD23D', '#FF5DA2', '#7CFF6B'];
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

// rows from the back (small) to the front (big); numbers run left→right, back→front
function makeCrowd(seed, hiddenN, opt = {}) {
  const r = rnd(seed), people = [];
  for (let row = 0; row < 5; row++) {
    const s = 0.8 + row * 0.12, y = 900 + row * 118, dx = 150 * s, n = Math.floor((W + 20) / dx), off = (W - (n - 1) * dx) / 2 + (row % 2 ? dx * 0.18 : -dx * 0.18);
    for (let i = 0; i < n; i++) {
      const x = off + i * dx + (r() - 0.5) * 16 * s;
      const mv = r();
      people.push({ x, y: y + (r() - 0.5) * 8 * s, s, row, col: PAL[Math.floor(r() * PAL.length)], w: 0.9 + r() * 0.22,
        move: mv < 0.42 ? 'arms' : mv < 0.7 ? 'pump' : 'bounce', hat: r() < 0.16 ? 'cap' : r() < 0.28 ? 'bun' : null,
        jit: (r() - 0.5) * 0.04, amp: 0.85 + r() * 0.3, br: r() * 6.28, tilt: (r() - 0.5) * 0.2 });
    }
  }
  people.forEach((p, i) => { p.n = i + 1; });
  const h = people.find(p => p.n === hiddenN); if (h) { h.hidden = true; if (opt.hiddenMove) h.move = opt.hiddenMove; }
  // decoys: on time, but with a different-looking move (side sway) – they draw the eye away from the real one
  const pool = people.filter(p => !p.hidden && p.row > 0 && p.row < 4); const r2 = rnd(seed * 3 + 1);
  for (let k = 0; k < (opt.decoys || 0) && pool.length; k++) { const i = Math.floor(r2() * pool.length); pool[i].move = 'sway'; pool.splice(i, 1); }
  return people;
}

function drawPerson(ctx, p, e, f, sw = 0) {
  const s = p.s, bounce = e * 24 * s * p.amp, y = p.y - bounce, x = p.x + (p.move === 'sway' ? sw * 16 * s : 0), bw = 60 * s * p.w, hr = 30 * s, c = p.col;
  const stroke = X.mix(c, c, 0, 0.78 + 0.22 * e);   // keep the glow pulse subtle: the motion is the clue, not the light
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // arms behind the body
  const up = p.move === 'arms' ? 0.55 + 0.45 * e : p.move === 'pump' ? e : p.move === 'sway' ? 0.7 : 0;
  [-1, 1].forEach(sd => {
    const sx = x + sd * bw * 0.6, sy = y + 18 * s;
    let ex, ey;
    if (up > 0.04) { const a = sd * (0.25 + 0.35 * up) + p.tilt + (p.move === 'sway' ? sw * 0.35 : 0); ex = sx + Math.sin(a) * 88 * s; ey = sy - Math.cos(a) * 88 * s * up - 8 * s * (1 - up); }
    else { ex = sx + sd * 14 * s; ey = sy + 70 * s; }
    if (up <= 0.04) return;
    ctx.lineWidth = 16 * s; ctx.strokeStyle = '#120E22'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.lineWidth = 3 * s; ctx.strokeStyle = stroke;
    ctx.beginPath(); ctx.moveTo(sx - 7 * s, sy); ctx.lineTo(ex - 7 * s, ey); ctx.moveTo(sx + 7 * s, sy); ctx.lineTo(ex + 7 * s, ey); ctx.stroke();
    ctx.fillStyle = '#120E22'; ctx.beginPath(); ctx.arc(ex, ey, 9.5 * s, 0, 6.283); ctx.fill(); ctx.stroke();
  });
  // body
  ctx.fillStyle = '#120E22'; ctx.lineWidth = 3.2 * s; ctx.strokeStyle = stroke;
  ctx.beginPath(); ctx.moveTo(x - bw, y + 170 * s); ctx.lineTo(x - bw, y + 34 * s); ctx.quadraticCurveTo(x - bw, y + 6 * s, x - bw * 0.55, y + 4 * s);
  ctx.lineTo(x + bw * 0.55, y + 4 * s); ctx.quadraticCurveTo(x + bw, y + 6 * s, x + bw, y + 34 * s); ctx.lineTo(x + bw, y + 170 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  // head (nods a little with the move)
  const hx = x + Math.sin(p.tilt * 3) * 3 * s, hy = y - hr * 0.55 + e * 5 * s;
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 6.283); ctx.fill(); ctx.stroke();
  if (p.hat === 'cap') { ctx.beginPath(); ctx.arc(hx, hy - hr * 0.15, hr * 1.02, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(hx + hr * 1.5, hy - hr * 0.07); ctx.stroke(); }
  if (p.hat === 'bun') { ctx.beginPath(); ctx.arc(hx, hy - hr * 1.1, hr * 0.42, 0, 6.283); ctx.fill(); ctx.stroke(); }
  // shirt number
  ctx.save(); ctx.font = `${Math.round(38 * s)}px IDBlack`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = stroke; ctx.fillText(String(p.n), x, y + 30 * s); ctx.restore();
}

function makeReel(scriptFile, timelineFile) {
  const script = JSON.parse(fs.readFileSync(scriptFile, 'utf8'));
  const tl = JSON.parse(fs.readFileSync(timelineFile, 'utf8'));
  const fps = tl.fps || 30, T = f => f / fps;
  tl.beats = tl.sections.map((s, i) => ({ ...s, id: s.id || 's' + i, s: Math.round(s.start * fps), e: Math.round(s.end * fps) }));
  tl.beats.forEach((b, i) => { b.next = i + 1 < tl.beats.length ? tl.beats[i + 1].s : tl.frames; });
  const accent = L.BRAND.accent, beat = 60 / tl.bpm, ev = tl.events;
  const crowd = makeCrowd(script.seed || 7, script.hidden_n, { hiddenMove: script.hidden_move, decoys: script.decoys || 0 });
  const late = script.late != null ? script.late : 0.5;     // how far behind the beat the hidden one is (fraction of a beat)
  const timerSecs = tl.beats.filter(b => b.timer), t0 = timerSecs.length ? timerSecs[0].start : 0, t1 = timerSecs.length ? timerSecs[timerSecs.length - 1].end : 0;
  const sectionAt = f => { let cur = tl.beats[0]; tl.beats.forEach(b => { if (f >= b.s) cur = b; }); return cur; };
  const env = (list, t, k = 9) => { let v = 0; for (let i = list.length - 1; i >= 0; i--) { const d = t - list[i]; if (d < 0) continue; if (d > 0.7) break; v = Math.max(v, Math.exp(-d * k)); } return v; };
  const coverF = script.cover_at != null ? Math.round(script.cover_at * fps) : 0;

  function draw(ctx, f0) {
    const isCover = f0 === 0 && coverF > 0, f = isCover ? coverF : f0, t = T(f);
    const sec = sectionAt(f), age = f - sec.s, fin = !!sec.final;
    const kE = env(ev.kick, t, 7);
    // background
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B0820'); g.addColorStop(0.5, '#17102E'); g.addColorStop(1, '#07060F');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // truss, lamps and coloured beams pulsing with the kick
    ctx.fillStyle = '#2A2347'; ctx.fillRect(80, 360, 920, 12);
    for (let i = 0; i < 8; i++) {
      const lx = 125 + i * 118, c = PAL[i % PAL.length];
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(lx, 384, 12, 0, 6.283); ctx.fill();
      const a = Math.sin(t * 1.3 + i * 1.7) * 0.45, len = 1150, al = 0.1 + 0.16 * kE;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const bg = ctx.createLinearGradient(lx, 384, lx + Math.sin(a) * len, 384 + Math.cos(a) * len);
      bg.addColorStop(0, X.mix(c, c, 0, al)); bg.addColorStop(1, X.mix(c, c, 0, 0));
      ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(lx, 384); ctx.lineTo(lx + Math.sin(a - 0.07) * len, 384 + Math.cos(a - 0.07) * len); ctx.lineTo(lx + Math.sin(a + 0.07) * len, 384 + Math.cos(a + 0.07) * len); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    // LED wall: timer, or the end message
    ctx.save(); ctx.fillStyle = '#0A0716'; ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 3; L.roundRect(ctx, 150, 410, 780, 240, 22); ctx.fill(); ctx.stroke();
    ctx.beginPath(); L.roundRect(ctx, 150, 410, 780, 240, 22); ctx.clip();
    for (let i = 0; i < 32; i++) {
      const c = PAL[i % PAL.length], hgt = (18 + 150 * kE * (0.5 + 0.5 * Math.abs(Math.sin(i * 1.3 + t * 7)))) * 0.45;
      ctx.globalAlpha = 0.35; ctx.fillStyle = c; L.roundRect(ctx, 170 + i * 23.5, 530 - hgt / 2, 11, hgt, 5); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.restore();
    const inTimer = t >= t0 && t < t1, preTimer = t < t0;
    if (inTimer || preTimer || isCover) {
      const left = isCover || preTimer ? t1 - t0 : t1 - t, n = Math.max(0, Math.ceil(left - 0.001)), last = n <= 3;
      const tickAge = (t - (t1 - n)) * fps;  // frames since the number changed
      X.heroText(ctx, String(n), 540, 520, { size: 190, color: last && !isCover ? '#FF4D4D' : '#FFFFFF', pop: isCover ? 1 : 1 + 0.25 * (1 - easeOut(clamp(tickAge / 6))), glow: 36 });
      const pr = isCover || preTimer ? 1 : clamp(left / (t1 - t0));
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; L.roundRect(ctx, 250, 612, 580, 12, 6); ctx.fill();
      ctx.fillStyle = last && !isCover ? '#FF4D4D' : accent; L.roundRect(ctx, 250, 612, 580 * pr, 12, 6); ctx.fill();
    } else if (fin) {
      const a = clamp(age / 6);
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '64px IDBlack'; ctx.fillStyle = '#FFFFFF'; ctx.fillText('AUFLÖSUNG', 540, 495);
      ctx.font = '50px IDXBold'; ctx.fillStyle = accent; ctx.fillText('im nächsten Spiel', 540, 568); ctx.restore();
    }
    // crowd: everybody on the kick (own tiny jitter), the hidden one half a beat late – nothing else differs
    const zoom = 1 + 0.012 * kE;
    ctx.save(); ctx.translate(540, 1150); ctx.scale(zoom, zoom); ctx.translate(-540, -1150);
    crowd.forEach(p => {
      const tp = t - p.jit - (p.hidden ? beat * late : 0);
      const e = env(ev.kick, tp, 8.5) + Math.sin(t * 2.1 + p.br) * 0.02;
      drawPerson(ctx, p, clamp(e), f, Math.sin(Math.PI * tp / beat));
    });
    ctx.restore();
    // "Zeit um!" flash
    if (fin && age < 6 && !isCover) X.flash(ctx, 0.5 * (1 - age / 6));
    // text band (task / end message)
    if (sec.text && !isCover) {
      const pop = 0.75 + 0.25 * easeOutBack(clamp(age / 8)), al = clamp(age / 4);
      const g2 = ctx.createLinearGradient(0, 660, 0, 850); g2.addColorStop(0, 'rgba(7,6,15,0)'); g2.addColorStop(0.35, 'rgba(7,6,15,0.7)'); g2.addColorStop(1, 'rgba(7,6,15,0)');
      ctx.fillStyle = g2; ctx.fillRect(0, 660, W, 190);
      ctx.save(); ctx.translate(540, 722); ctx.scale(pop, pop);
      L.richText(ctx, sec.text, 0, 0, { size: fin ? 84 : 64, alpha: al, maxW: 1000, accent });
      if (sec.sub) L.richText(ctx, sec.sub, 0, fin ? 84 : 72, { size: 42, font: 'IDXBold', alpha: al * 0.92, maxW: 980, accent });
      ctx.restore();
    }
    if (fin && script.last_answer && !isCover) {
      ctx.save(); ctx.globalAlpha = clamp((age - 20) / 6) * 0.85; ctx.font = '30px IDSemi'; ctx.textAlign = 'center'; ctx.fillStyle = '#C9C3E6';
      ctx.fillText(`Letztes Spiel: ${script.last_answer}`, 540, 870); ctx.restore();
    }
    // header
    const hg = ctx.createLinearGradient(0, 0, 0, 380); hg.addColorStop(0, 'rgba(5,4,12,0.95)'); hg.addColorStop(1, 'rgba(5,4,12,0)');
    ctx.fillStyle = hg; ctx.fillRect(0, 0, W, 380);
    L.watermark(ctx, 0.7);
    X.titleCard(ctx, isCover ? 0 : f, { title: script.title, chip: script.chip, collapse: Math.max(12, Math.min(tl.beats[0].next - 6, 45)) });
    if (fin && !isCover) X.followChip(ctx, f, sec.s + 16, { line: script.follow_line || 'Jeden Tag ein neues Spiel' });
    X.vignette(ctx, 0.5);
    X.grain(ctx, f, 0.05);
  }
  return { script, tl, frames: tl.frames, draw };
}
module.exports = { makeReel };
