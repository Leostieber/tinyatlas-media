// Spielpause logo for the follow card: pause bars with googly eyes on a hot gradient
module.exports.draw = (ctx, x, y, r, t = 0) => {
  ctx.save(); ctx.translate(x, y);
  const g = ctx.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#FF3D7F'); g.addColorStop(1, '#FF9A1F');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
  const s = r / 540, rr = (x0, y0, w, h, q) => { ctx.beginPath(); ctx.moveTo(x0 + q, y0); ctx.arcTo(x0 + w, y0, x0 + w, y0 + h, q); ctx.arcTo(x0 + w, y0 + h, x0, y0 + h, q); ctx.arcTo(x0, y0 + h, x0, y0, q); ctx.arcTo(x0, y0, x0 + w, y0, q); ctx.closePath(); };
  ctx.fillStyle = '#fff'; rr((300 - 540) * s, (260 - 540) * s, 170 * s, 560 * s, 70 * s); ctx.fill(); rr((610 - 540) * s, (260 - 540) * s, 170 * s, 560 * s, 70 * s); ctx.fill();
  [[385, 430], [695, 430]].forEach(([ex, ey]) => {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc((ex - 540) * s, (ey - 540) * s, 96 * s, 0, 6.283); ctx.fill();
    ctx.lineWidth = 10 * s; ctx.strokeStyle = '#1B1030'; ctx.stroke();
    ctx.fillStyle = '#1B1030'; ctx.beginPath(); ctx.arc((ex - 540 + 30 * Math.cos(t * 3)) * s, (ey - 510) * s, 44 * s, 0, 6.283); ctx.fill();
  });
  ctx.restore();
};
