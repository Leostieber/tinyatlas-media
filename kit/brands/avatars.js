const { createCanvas } = require('/home/claude/tinyatlas-media/kit/node_modules/@napi-rs/canvas');
const fs = require('fs');
const S = 1080;
function save(c, f) { fs.writeFileSync(f, c.toBuffer('image/png')); }
function cap(ctx, x1, y1, x2, y2, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
// ---------- Mobility Minute: figure in a deep side lunge with overhead reach, minute arc around it
{
  const c = createCanvas(S, S), ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#0E2A3A'); g.addColorStop(1, '#0B5E57'); ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  const rg = ctx.createRadialGradient(540, 460, 60, 540, 540, 620); rg.addColorStop(0, 'rgba(80,255,210,0.25)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, S, S);
  // minute arc (3/4 full)
  ctx.lineCap = 'round'; ctx.lineWidth = 34; ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.beginPath(); ctx.arc(540, 540, 400, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = '#5CFFD2'; ctx.shadowColor = '#5CFFD2'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(540, 540, 400, -Math.PI / 2, -Math.PI / 2 + 6.283 * 0.75); ctx.stroke(); ctx.shadowBlur = 0;
  // figure: low lunge, torso upright, both arms overhead in a V
  const W = '#ffffff', w = 66;
  const hip = [540, 620], kneeF = [690, 640], footF = [700, 800], kneeB = [430, 735], footB = [320, 790];
  const sh = [540, 400];
  cap(ctx, ...hip, ...kneeF, w, W); cap(ctx, ...kneeF, ...footF, w, W);
  cap(ctx, ...hip, ...kneeB, w, W); cap(ctx, ...kneeB, ...footB, w, W);
  cap(ctx, ...hip, ...sh, w + 18, W);
  cap(ctx, ...sh, 470, 270, w - 16, W); cap(ctx, 470, 270, 440, 170, w - 20, W);
  cap(ctx, ...sh, 610, 270, w - 16, W); cap(ctx, 610, 270, 640, 170, w - 20, W);
  ctx.fillStyle = W; ctx.beginPath(); ctx.arc(540, 315, 58, 0, 6.283); ctx.fill();
  save(c, '/home/claude/newaccts/mobility_avatar.png');
}
// ---------- Spielpause: pause button with googly eyes on a hot gradient
{
  const c = createCanvas(S, S), ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#FF3D7F'); g.addColorStop(1, '#FF9A1F'); ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  ctx.shadowColor = 'rgba(80,0,40,0.45)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
  ctx.fillStyle = '#ffffff'; rr(300, 260, 170, 560, 70); ctx.fill(); rr(610, 260, 170, 560, 70); ctx.fill();
  ctx.shadowColor = 'transparent';
  [[385, 430, 1], [695, 430, -1]].forEach(([x, y, d]) => {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 96, 0, 6.283); ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = '#1B1030'; ctx.stroke();
    ctx.fillStyle = '#1B1030'; ctx.beginPath(); ctx.arc(x + 34 * (d > 0 ? 1 : 0.6), y + 30, 44, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + 46 * (d > 0 ? 1 : 0.6), y + 16, 13, 0, 6.283); ctx.fill();
  });
  ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.strokeStyle = '#1B1030';
  ctx.beginPath(); ctx.arc(540, 690, 80, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  save(c, '/home/claude/newaccts/spielpause_avatar.png');
}
