// High-end building blocks for Tiny Atlas reels (voice-first).
// Everything here is timed in frames (30 fps) and reads a narrate.py timeline.
const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const L = require('./lib');
const { W, H, C, d3, clamp, lerp, easeOut, easeInOut, easeOutBack } = L;

// ---------------------------------------------------------------- timeline
function buildChunks(words, maxWords = 3, maxChars = 16) {
  const chunks = []; let cur = [];
  const flush = () => { if (cur.length) { chunks.push(cur); cur = []; } };
  words.forEach(w => {
    const len = cur.reduce((a, x) => a + x.w.length + 1, 0) + w.w.length;
    if (cur.length && (cur.length >= maxWords || len > maxChars)) flush();
    cur.push(w);
    if (/[.!?,:;—]["”]?$/.test(w.raw)) flush();
  });
  flush();
  // never leave a lonely tiny word ("A", "OF") as its own chunk
  for (let i = chunks.length - 1; i > 0; i--) {
    const c = chunks[i];
    if (c.length === 1 && c[0].w.length <= 3 && !/[.!?]$/.test(chunks[i - 1][chunks[i - 1].length - 1].raw)) {
      chunks[i - 1] = chunks[i - 1].concat(c); chunks.splice(i, 1);
    }
  }
  return chunks.map((c, i) => {
    const next = chunks[i + 1];
    const lastEnd = c[c.length - 1].e;
    let end = next ? next[0].s : lastEnd + 14;
    if (next && next[0].s - lastEnd > 12) end = lastEnd + 8;   // hide during deliberate pauses
    return { words: c, s: c[0].s, end };
  });
}

function loadTimeline(file) {
  const tl = JSON.parse(fs.readFileSync(file, 'utf8'));
  const fps = tl.fps || 30, F = s => Math.round(s * fps);
  tl.B = {};
  tl.beats.forEach((b, i) => {
    b.s = F(b.start); b.e = F(b.end); b.i = i;
    b.words.forEach(w => { w.s = F(w.start); w.e = F(w.end); });
    tl.B[b.id] = b;
  });
  tl.beats.forEach((b, i) => { b.next = i + 1 < tl.beats.length ? tl.beats[i + 1].s : tl.frames; });
  tl.words = tl.beats.flatMap(b => b.words);
  tl.chunks = buildChunks(tl.words);
  tl.beatAt = f => { let cur = tl.beats[0]; for (const b of tl.beats) if (f >= b.s) cur = b; return cur; };
  tl.F = F;
  return tl;
}

// ---------------------------------------------------------------- camera motion
// small zoom kick at each beat start (the "cut" feeling without cutting)
function punch(f, starts, amp = 0.035, len = 12) {
  let k = 0;
  for (const s of starts) if (f >= s && f < s + len) k += amp * (1 - easeOut((f - s) / len));
  return 1 + k;
}
// slow organic drift so no frame is ever static
const drift = (f, amp = 8) => [Math.sin(f / 47) * amp, Math.cos(f / 61) * amp * 0.7];
// globe flight between two cameras {center:[lon,lat], scale}; zooms out a bit on long flights
function fly(t, a, b) {
  const c = d3.geoInterpolate(a.center, b.center)(t);
  const dip = Math.min(0.4, d3.geoDistance(a.center, b.center) * 0.33);
  const s = Math.exp(lerp(Math.log(a.scale), Math.log(b.scale), t)) * (1 - dip * Math.sin(Math.PI * t));
  return { center: c, scale: s };
}

// ---------------------------------------------------------------- backgrounds & finish
const rnd = (() => { let s = 1234567; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const STARS = Array.from({ length: 240 }, () => ({ x: rnd() * W, y: rnd() * H, r: 0.6 + rnd() * 1.8, p: rnd() * 6.28, d: 0.3 + rnd() * 0.7 }));
function space(ctx, f, off = [0, 0]) {
  const g = ctx.createRadialGradient(W / 2, H * 0.46, 60, W / 2, H * 0.5, H * 0.8);
  g.addColorStop(0, '#121c3d'); g.addColorStop(0.55, '#0a1026'); g.addColorStop(1, '#04060f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.fillStyle = '#cfe0ff';
  for (const s of STARS) {
    ctx.globalAlpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(f / 18 + s.p)) * s.d;
    const x = ((s.x + off[0] * s.d) % W + W) % W, y = ((s.y + off[1] * s.d) % H + H) % H;
    ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.283); ctx.fill();
  }
  ctx.restore();
}
function oceanBg(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0b1430'); g.addColorStop(1, '#070b1a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function vignette(ctx, strength = 0.55) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.78);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
let GRAIN = null;
function grain(ctx, f, alpha = 0.05) {
  if (!GRAIN) {
    GRAIN = [0, 1, 2].map(() => {
      const c = createCanvas(256, 256), x = c.getContext('2d'), im = x.createImageData(256, 256);
      for (let i = 0; i < im.data.length; i += 4) { const v = Math.floor(rnd() * 255); im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      x.putImageData(im, 0, 0); return c;
    });
  }
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'overlay';
  const p = ctx.createPattern(GRAIN[f % 3], 'repeat');
  ctx.translate((f * 37) % 256, (f * 53) % 256); ctx.fillStyle = p; ctx.fillRect(-256, -256, W + 512, H + 512);
  ctx.restore();
}
function flash(ctx, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
// motion streak for whip moves: smears the current frame along (dx, dy)
function streak(ctx, dx, dy, n = 6) {
  if (Math.abs(dx) + Math.abs(dy) < 1) return;
  const src = createCanvas(W, H); src.getContext('2d').drawImage(ctx.canvas, 0, 0);
  ctx.save();
  for (let i = 1; i <= n; i++) { ctx.globalAlpha = 0.5 / i; ctx.drawImage(src, dx * i / n, dy * i / n); }
  ctx.restore();
}

// ---------------------------------------------------------------- colour helpers
const rgbOf = c => {
  if (c[0] === '#') { const h = c.length === 4 ? c.slice(1).split('').map(x => x + x).join('') : c.slice(1, 7); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
  const m = c.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [255, 255, 255];
};
const mix = (a, b, t, alpha = 1) => { const x = rgbOf(a), y = rgbOf(b); return `rgba(${x.map((v, i) => Math.round(lerp(v, y[i], t))).join(',')},${alpha})`; };

// ---------------------------------------------------------------- relief
// Hillshade from NASA-derived elevation (data/earth-topology.png via the three-globe npm package; see data/README.md).
// 128 = flat; rendered per frame at half size for the current projection and laid over land with 'hard-light'.
const REL = (() => {
  const buf = fs.readFileSync(path.join(__dirname, 'data', 'relief_2048x1024.u8'));
  return { w: 2048, h: 1024, d: new Uint8Array(buf.buffer, buf.byteOffset, buf.length) };
})();
const RW = 540, RH = 960;
let RCAN = null, RIMG = null;
function sampleRel(lon, lat) {
  const w = REL.w, d = REL.d;
  let u = (lon + 180) / 360 * w - 0.5; u = ((u % w) + w) % w;
  const v = clamp((90 - lat) / 180 * REL.h - 0.5, 0, REL.h - 1.001);
  const x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0, x1 = (x0 + 1) % w, r0 = y0 * w, r1 = r0 + w;
  return (d[r0 + x0] * (1 - fx) + d[r0 + x1] * fx) * (1 - fy) + (d[r1 + x0] * (1 - fx) + d[r1 + x1] * fx) * fy;
}
// kind: 'globe' (d3 orthographic) or 'map' (any d3 projection with invert, e.g. Mercator)
function reliefCanvas(proj, kind) {
  // the texture has ~20 km pixels: fade the relief out as the camera zooms past what it can resolve
  const mag = 19.5 * proj.scale() / 6371;
  RELIEF.k = clamp((8 - mag) / 5);
  if (RELIEF.k <= 0) return null;
  if (!RCAN) { RCAN = createCanvas(RW, RH); RIMG = RCAN.getContext('2d').createImageData(RW, RH); }
  const px = RIMG.data, sx = W / RW, D = Math.PI / 180;
  if (kind === 'globe') {
    const [tx, ty] = proj.translate(), k = proj.scale(), rot = proj.rotate(), rl = rot[0], cp = Math.cos(rot[1] * D), sp = Math.sin(rot[1] * D);
    for (let j = 0; j < RH; j++) {
      const Y = -((j + 0.5) * sx - ty) / k;
      for (let i = 0; i < RW; i++) {
        const X = ((i + 0.5) * sx - tx) / k, r2 = X * X + Y * Y, o = (j * RW + i) * 4;
        let v = 128;
        if (r2 < 1) {
          const dep = Math.sqrt(1 - r2);
          const lon = Math.atan2(X, dep * cp + Y * sp) / D - rl, lat = Math.asin(clamp(Y * cp - dep * sp, -1, 1)) / D;
          v = 128 + (sampleRel(lon, lat) - 128) * Math.min(1, dep * 3);   // calm at the limb
        }
        px[o] = px[o + 1] = px[o + 2] = v; px[o + 3] = 255;
      }
    }
  } else {
    const a = proj.invert([0, H / 2]), b = proj.invert([W, H / 2]);
    let dl = b[0] - a[0]; if (dl < 0) dl += 360;
    for (let j = 0; j < RH; j++) {
      const ll = proj.invert([W / 2, (j + 0.5) * sx]), lat = ll ? ll[1] : 0;
      for (let i = 0; i < RW; i++) {
        const o = (j * RW + i) * 4, v = sampleRel(a[0] + dl * (i + 0.5) / RW, lat);
        px[o] = px[o + 1] = px[o + 2] = v; px[o + 3] = 255;
      }
    }
  }
  RCAN.getContext('2d').putImageData(RIMG, 0, 0);
  return RCAN;
}
const RELIEF = { canvas: null, alpha: 0.75, k: 1 };
function drawRelief(ctx, canvas, { alpha = RELIEF.alpha, dy = 0 } = {}) {
  if (!canvas || RELIEF.k <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'hard-light'; ctx.globalAlpha = alpha * RELIEF.k;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, dy, W, H); ctx.restore();
}

// ---------------------------------------------------------------- globe & map
function globe(ctx, proj, { layers = null, landColor = '#2E4070', detail = null, relief = true } = {}) {
  const [cx, cy] = proj.translate(), r = proj.scale();
  const fine = detail === null ? r > 900 : detail;
  const path = d3.geoPath(proj, ctx);
  // atmosphere
  const at = ctx.createRadialGradient(cx, cy, r * 0.96, cx, cy, r * 1.2);
  at.addColorStop(0, 'rgba(110,170,255,0.38)'); at.addColorStop(1, 'rgba(110,170,255,0)');
  ctx.fillStyle = at; ctx.beginPath(); ctx.arc(cx, cy, r * 1.2, 0, 6.283); ctx.fill();
  // ocean with light from upper left
  const oc = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r * 1.05);
  oc.addColorStop(0, '#22397a'); oc.addColorStop(0.55, '#0f1c47'); oc.addColorStop(1, '#060b1e');
  ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = oc; ctx.fill();
  ctx.beginPath(); path(d3.geoGraticule10()); ctx.strokeStyle = 'rgba(140,175,255,0.08)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.beginPath(); path(fine ? L.land50 : L.land110); ctx.fillStyle = landColor; ctx.fill();
  RELIEF.canvas = relief ? reliefCanvas(proj, 'globe') : null;
  if (relief) { ctx.save(); ctx.beginPath(); path({ type: 'Sphere' }); ctx.clip(); drawRelief(ctx, RELIEF.canvas); ctx.restore(); }
  ctx.beginPath(); path(L.borders110); ctx.strokeStyle = 'rgba(8,12,28,0.55)'; ctx.lineWidth = 1; ctx.stroke();
  if (layers) layers(path, proj);
  // terminator shading + specular + rim
  ctx.save(); ctx.beginPath(); path({ type: 'Sphere' }); ctx.clip();
  const sh = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.2, cx, cy, r * 1.02);
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(0.7, 'rgba(0,0,12,0.18)'); sh.addColorStop(1, 'rgba(0,0,12,0.62)');
  ctx.fillStyle = sh; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  const sp = ctx.createRadialGradient(cx - r * 0.38, cy - r * 0.42, 0, cx - r * 0.38, cy - r * 0.42, r * 0.55);
  sp.addColorStop(0, 'rgba(255,255,255,0.10)'); sp.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sp; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  ctx.beginPath(); path({ type: 'Sphere' }); ctx.strokeStyle = 'rgba(170,205,255,0.35)'; ctx.lineWidth = 2.5; ctx.stroke();
  return path;
}

function flatMap(ctx, proj, { features = L.countries50, landColor = '#2A3A63', skip = null, dim = 0, relief = true } = {}) {
  const path = d3.geoPath(proj, ctx);
  ctx.beginPath(); path(d3.geoGraticule10()); ctx.strokeStyle = 'rgba(140,175,255,0.07)'; ctx.lineWidth = 1; ctx.stroke();
  const fs_ = skip ? features.filter(x => !skip.includes(x)) : features;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 10;
  ctx.beginPath(); fs_.forEach(x => path(x));
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#34477a'); g.addColorStop(1, landColor);
  ctx.fillStyle = g; ctx.fill(); ctx.restore();
  RELIEF.canvas = relief ? reliefCanvas(proj, 'map') : null;
  if (relief) drawRelief(ctx, RELIEF.canvas);
  ctx.beginPath(); fs_.forEach(x => path(x)); ctx.strokeStyle = 'rgba(8,12,28,0.6)'; ctx.lineWidth = 1; ctx.stroke();
  if (dim > 0) { ctx.save(); ctx.globalAlpha = dim; ctx.fillStyle = '#060a18'; ctx.beginPath(); fs_.forEach(x => path(x)); ctx.fill(); ctx.restore(); }
  return path;
}

// a country raised out of the map like a 3D tile: drop shadow, side walls, lit top face with relief, glow
function highlight(ctx, path, feat, { color = C.yellow, alpha = 1, glow = 34, lift = 5, depth = 12, stroke = 'rgba(255,255,255,0.85)', relief = true } = {}) {
  if (alpha <= 0) return;
  const h = (lift + depth) * easeOut(clamp(alpha)), wall = mix(color, '#05070f', 0.5), b = path.bounds(feat);
  ctx.save(); ctx.globalAlpha = clamp(alpha * 1.4);
  // soft shadow on the ground
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 26 + h; ctx.shadowOffsetX = 4 + h * 0.3; ctx.shadowOffsetY = 8 + h * 0.6;
  ctx.beginPath(); path(feat); ctx.fillStyle = wall; ctx.fill(); ctx.restore();
  // side walls
  ctx.fillStyle = wall;
  for (let y = 1.5; y < h; y += 1.5) { ctx.save(); ctx.translate(0, -y); ctx.beginPath(); path(feat); ctx.fill(); ctx.restore(); }
  // top face: glow, light from the upper left, relief, rim
  ctx.translate(0, -h);
  const g = ctx.createLinearGradient(b[0][0], b[0][1], b[1][0], b[1][1]);
  g.addColorStop(0, mix(color, '#ffffff', 0.32)); g.addColorStop(0.55, color); g.addColorStop(1, mix(color, '#05070f', 0.12));
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = glow; ctx.beginPath(); path(feat); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  if (relief && RELIEF.canvas) { ctx.save(); ctx.beginPath(); path(feat); ctx.clip(); drawRelief(ctx, RELIEF.canvas, { alpha: 0.55 }); ctx.restore(); }
  ctx.beginPath(); path(feat); ctx.lineJoin = 'round'; ctx.lineWidth = 2; ctx.strokeStyle = stroke; ctx.stroke();
  ctx.restore();
}

// reveal burst: shockwave ring + sparkles flying out (t = frames since the reveal)
const SPARKS = Array.from({ length: 26 }, (_, i) => ({ a: i / 26 * 6.283 + rnd() * 0.3, d: 170 + rnd() * 260, s: 7 + rnd() * 9, w: rnd() }));
function burst(ctx, x, y, t, color = C.yellow, size = 1) {
  if (t < 0 || t > 30) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(size, size); ctx.translate(-x, -y);
  const p = easeOut(clamp(t / 22));
  ctx.save();
  ctx.globalAlpha = 0.9 * (1 - clamp(t / 20)); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 12 * (1 - p) + 1.5; ctx.shadowColor = color; ctx.shadowBlur = 30;
  ctx.beginPath(); ctx.arc(x, y, 40 + p * 520, 0, 6.283); ctx.stroke();
  ctx.globalAlpha = 0.6 * (1 - clamp(t / 16)); ctx.strokeStyle = color; ctx.lineWidth = 6 * (1 - p) + 1;
  ctx.beginPath(); ctx.arc(x, y, 20 + p * 330, 0, 6.283); ctx.stroke();
  SPARKS.forEach(s => {
    const k = easeOut(clamp((t - s.w * 3) / 24)), r = s.s * (1 - k);
    if (r <= 0.3) return;
    const sx = x + Math.cos(s.a) * s.d * k, sy = y + Math.sin(s.a) * s.d * k;
    ctx.globalAlpha = 1 - k * 0.6; ctx.fillStyle = s.w > 0.5 ? '#ffffff' : color; ctx.shadowColor = color; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.moveTo(sx, sy - r * 2); ctx.quadraticCurveTo(sx, sy, sx + r * 2, sy); ctx.quadraticCurveTo(sx, sy, sx, sy + r * 2); ctx.quadraticCurveTo(sx, sy, sx - r * 2, sy); ctx.quadraticCurveTo(sx, sy, sx, sy - r * 2); ctx.fill();
  });
  ctx.restore(); ctx.restore();
}

// outline that draws itself (t 0..1)
function drawOn(ctx, proj, feat, t, { color = '#fff', width = 4, glow = 16 } = {}) {
  if (t <= 0) return;
  const polys = []; let cur = null;
  const rec = { moveTo(x, y) { cur = [[x, y]]; polys.push(cur); }, lineTo(x, y) { cur && cur.push([x, y]); }, closePath() { cur && cur.length && cur.push(cur[0]); }, arc() {} };
  d3.geoPath(proj, rec)(feat);
  const segs = []; let total = 0;
  for (const p of polys) for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); segs.push([p[i - 1], p[i], l, p]); total += l; }
  let left = total * clamp(t);
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = color; ctx.shadowBlur = glow;
  ctx.beginPath(); let lastPoly = null;
  for (const [a, b, l, p] of segs) {
    if (left <= 0) break;
    if (p !== lastPoly) { ctx.moveTo(a[0], a[1]); lastPoly = p; }
    if (left >= l) ctx.lineTo(b[0], b[1]); else { const k = left / l; ctx.lineTo(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); }
    left -= l;
  }
  ctx.stroke(); ctx.restore();
}

function pulse(ctx, x, y, f, color = C.yellow) {
  ctx.save();
  for (let k = 0; k < 2; k++) {
    const t = ((f / 36) + k * 0.5) % 1;
    ctx.globalAlpha = (1 - t) * 0.9; ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, 12 + t * 70, 0, 6.283); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 10, 0, 6.283); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- type
function fitFont(ctx, text, size, font, maxW) {
  let s = size; ctx.font = `${s}px ${font}`;
  while (ctx.measureText(text).width > maxW && s > 24) { s -= 2; ctx.font = `${s}px ${font}`; }
  return s;
}
function heroText(ctx, text, x, y, { size = 150, color = C.yellow, alpha = 1, pop = 1, font = 'IDBlack', glow = 30, maxW = 960, sweep = null } = {}) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.scale(pop, pop);
  const s = fitFont(ctx, text, size, font, maxW), tw = ctx.measureText(text).width;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = s * 0.12; ctx.strokeStyle = '#05070f';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8; ctx.strokeText(text, 0, 0);
  const g = ctx.createLinearGradient(0, -s * 0.45, 0, s * 0.45);
  g.addColorStop(0, mix(color, '#ffffff', 0.45)); g.addColorStop(0.5, color); g.addColorStop(1, mix(color, '#05070f', 0.15));
  ctx.shadowColor = color; ctx.shadowBlur = glow; ctx.shadowOffsetY = 0; ctx.fillStyle = g; ctx.fillText(text, 0, 0);
  if (sweep != null && sweep > 0 && sweep < 1) {   // a light band passing over the letters
    const cx = lerp(-tw * 0.75, tw * 0.75, easeInOut(sweep)), sg = ctx.createLinearGradient(cx - s * 0.6, -s * 0.5, cx + s * 0.6, s * 0.5);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.85)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.shadowBlur = 0; ctx.fillStyle = sg; ctx.fillText(text, 0, 0);
  }
  ctx.restore();
}
function label(ctx, text, x, y, { size = 38, color = '#fff', alpha = 1, bg = 'rgba(6,10,24,0.72)' } = {}) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha; ctx.font = `${size}px IDXBold`;
  const w = ctx.measureText(text).width + size * 0.9, h = size * 1.45;
  ctx.fillStyle = bg; L.roundRect(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + size * 0.04);
  ctx.restore();
}

// word-synced captions (2-3 words at a time, active word pops)
function captions(ctx, f, tl, { y = 1290, size = 86, maxW = 880, accent = C.yellow, x = 520, skip = null } = {}) {
  const ch = tl.chunks.find(c => f >= c.s - 1 && f < c.end);
  if (!ch || (skip && skip(ch))) return;
  const age = f - (ch.s - 1), pop = 0.72 + 0.28 * easeOutBack(clamp(age / 5));
  ctx.save();
  let s = size; ctx.font = `${s}px IDBlack`;
  const gapOf = sz => sz * 0.42;
  let widths = ch.words.map(w => ctx.measureText(w.w).width), total = widths.reduce((a, b) => a + b, 0) + gapOf(s) * (ch.words.length - 1);
  if (total > maxW) { s = Math.floor(s * maxW / total); ctx.font = `${s}px IDBlack`; widths = ch.words.map(w => ctx.measureText(w.w).width); total = widths.reduce((a, b) => a + b, 0) + gapOf(s) * (ch.words.length - 1); }
  ctx.translate(x, y); ctx.scale(pop, pop); ctx.globalAlpha = clamp(age / 2);
  let cx = -total / 2;
  ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ch.words.forEach((w, i) => {
    const nextS = ch.words[i + 1] ? ch.words[i + 1].s : w.e + 4;
    const active = f >= w.s - 1 && f < nextS;
    const k = active ? 1 + 0.07 * easeOutBack(clamp((f - w.s + 1) / 4)) : 1;
    ctx.save(); ctx.translate(cx + widths[i] / 2, 0); ctx.scale(k, k);
    ctx.textAlign = 'center';
    ctx.lineWidth = s * 0.17; ctx.strokeStyle = '#05070f';
    ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 7;
    ctx.strokeText(w.w, 0, 0);
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.fillStyle = w.emph || active ? accent : '#ffffff';
    ctx.fillText(w.w, 0, 0);
    ctx.restore();
    cx += widths[i] + gapOf(s);
  });
  ctx.restore();
}

// cover title: big poster title on frame 0 that collapses into a header
function titleCard(ctx, f, { title, chip, collapse = 26, persist = true }) {
  if (chip) L.chip(ctx, chip, W / 2, 168, { size: 30, bg: L.BRAND.accent });
  if (!title) return;
  const t = easeInOut(clamp((f - collapse) / 10));
  const big = { y: 330, size: 104 }, small = { y: 250, size: 44 };
  const alpha = persist ? 1 - 0.15 * t : 1 - t;
  if (alpha <= 0) return;
  L.richText(ctx, title, W / 2, lerp(big.y, small.y, t), { size: lerp(big.size, small.size, t), alpha, maxW: lerp(960, 900, t), accent: L.BRAND.accent });
}

// small follow card for the CTA beat (replaces the old full-screen end card)
function followChip(ctx, f, s, { line = 'A new map every day', y = 1435 } = {}) {
  if (f < s) return;
  const t = easeOutBack(clamp((f - s) / 9)), yy = y + (1 - t) * 180, pulseK = 1 + 0.04 * Math.sin((f - s) / 3.5);
  ctx.save(); ctx.globalAlpha = clamp((f - s) / 4);
  const w = 800, h = 128, x0 = W / 2 - w / 2;
  ctx.fillStyle = 'rgba(6,10,24,0.9)'; L.roundRect(ctx, x0, yy - h / 2, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = mix(L.BRAND.accent, L.BRAND.accent, 0, 0.6); ctx.lineWidth = 3; ctx.stroke();
  L.logoMark(ctx, x0 + 68, yy, 44, f / 90);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const room = w - 128 - 250;   // text must end before the button
  ctx.font = '36px IDXBold'; const hs = Math.min(36, Math.floor(36 * room / ctx.measureText(L.BRAND.handle).width));
  ctx.font = hs + 'px IDXBold'; ctx.fillStyle = '#fff'; ctx.fillText(L.BRAND.handle, x0 + 128, yy - 18);
  ctx.font = '28px IDSemi'; const ls = Math.min(28, Math.floor(28 * room / ctx.measureText(line).width));
  ctx.font = ls + 'px IDSemi'; ctx.fillStyle = C.sub; ctx.fillText(line, x0 + 128, yy + 22);
  ctx.save(); ctx.translate(x0 + w - 130, yy); ctx.scale(pulseK, pulseK);
  ctx.fillStyle = L.BRAND.accent; L.roundRect(ctx, -100, -38, 200, 76, 38); ctx.fill();
  ctx.fillStyle = C.bg; ctx.font = '34px IDBlack'; ctx.textAlign = 'center'; ctx.fillText(L.BRAND.follow || 'FOLLOW', 0, 3);
  ctx.restore();
  ctx.restore();
}

function countText(f, s, e, from, to, fmt = 'int') {
  const v = lerp(from, to, easeOut(clamp((f - s) / Math.max(1, e - s))));
  if (fmt === 'compact') {
    if (Math.abs(to) >= 1e9) return (v / 1e9).toFixed(v / 1e9 < 10 ? 1 : 0) + ' BILLION';
    if (Math.abs(to) >= 1e6) return (v / 1e6).toFixed(v / 1e6 < 10 ? 1 : 0) + ' MILLION';
  }
  return Math.round(v).toLocaleString('en-US');
}

module.exports = { loadTimeline, buildChunks, punch, drift, fly, space, oceanBg, vignette, grain, flash, streak, globe, flatMap,
  highlight, drawOn, pulse, heroText, label, captions, titleCard, followChip, countText, fitFont,
  mix, reliefCanvas, drawRelief, RELIEF, burst };
