// New Me logo: black disc, a progress ring made of four habit colours, white tick in the middle.
const SEG = ['#FF6A3D', '#8B5CF6', '#14B8A6', '#6366F1'];

module.exports.draw = (ctx, x, y, r, t = 0, { ring = true, border = true } = {}) => {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#0B0B0D'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
  if (border) { ctx.lineWidth = Math.max(1.5, r * 0.04); ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.stroke(); }
  if (ring) {
    const rr = r * 0.64, gap = 0.16, span = (5.24 - gap * 3) / 4;   // ring covers ~300°, open at the top right
    ctx.lineWidth = r * 0.14; ctx.lineCap = 'round';
    SEG.forEach((c, i) => {
      const a0 = -Math.PI / 2 + i * (span + gap);
      ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(0, 0, rr, a0, a0 + span); ctx.stroke();
    });
  }
  // tick
  ctx.lineWidth = r * 0.13; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#FFFFFF';
  ctx.beginPath(); ctx.moveTo(-r * 0.26, r * 0.02); ctx.lineTo(-r * 0.07, r * 0.21); ctx.lineTo(r * 0.29, -r * 0.18); ctx.stroke();
  ctx.restore();
};
