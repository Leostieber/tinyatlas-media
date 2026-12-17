// Mobility Minute logo for the follow card: mint ring with a lunging figure
module.exports.draw = (ctx, x, y, r, t = 0) => {
  ctx.save(); ctx.translate(x, y);
  const g = ctx.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#0E2A3A'); g.addColorStop(1, '#0B5E57');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#5CFFD2'; ctx.lineWidth = r * 0.1; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.8, -Math.PI / 2 + t, -Math.PI / 2 + t + 4.7); ctx.stroke();
  const s = r / 540, L = (a, b, c, d, w) => { ctx.strokeStyle = '#fff'; ctx.lineWidth = w * s; ctx.beginPath(); ctx.moveTo((a - 540) * s, (b - 540) * s); ctx.lineTo((c - 540) * s, (d - 540) * s); ctx.stroke(); };
  L(540, 620, 690, 640, 66); L(690, 640, 700, 800, 66); L(540, 620, 430, 735, 66); L(430, 735, 320, 790, 66); L(540, 620, 540, 400, 84);
  L(540, 400, 470, 270, 50); L(470, 270, 440, 170, 46); L(540, 400, 610, 270, 50); L(610, 270, 640, 170, 46);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, (315 - 540) * s, 58 * s, 0, 6.283); ctx.fill();
  ctx.restore();
};
