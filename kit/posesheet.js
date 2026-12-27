// Pose sheet for figure.js: check new poses before scripting (side view must read clearly).
//   node posesheet.js out.png pose [pose ...]        each pose may carry a red target: name@muscle or name@muscle/near|far
//   add "+stool" to a pose to draw the stool prop (e.g. sit_slouch+stool@hipFlexor/near); +stool:300 shifts it,
//   +door:X, +wall:X, +wallR:X (wall in front), +desk:X0:X1:H draw the other props
const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const L = require('./lib');
const F = require('./figure');
const [out, ...names] = process.argv.slice(2);
if (!out || !names.length) { console.error('usage: node posesheet.js out.png pose[+stool][@muscle[/side]] ...'); process.exit(1); }
const tw = 360, th = 640, cols = Math.min(4, names.length), rows = Math.ceil(names.length / cols);
const sheet = createCanvas(tw * cols, (th + 40) * rows), sx = sheet.getContext('2d');
sx.fillStyle = '#000'; sx.fillRect(0, 0, sheet.width, sheet.height);
const cv = createCanvas(L.W, L.H), ctx = cv.getContext('2d');
names.forEach((spec, i) => {
  const [base, foc] = spec.split('@'), [name, ...flags] = base.split('+');
  const pose = F.POSES[name]; if (!pose) throw new Error('unknown pose ' + name);
  const focus = foc ? { muscle: foc.split('/')[0], side: foc.split('/')[1] } : null;
  const sk = F.solve(pose);
  ctx.save(); F.background(ctx, 0);
  const k = 1.22; ctx.translate(540, 1150); ctx.scale(k, k); ctx.translate(-540, -1150);
  F.floorAndMat(ctx, sk);
  const pr = {}; flags.forEach(fl => { const [k, ...v] = fl.split(':').map((x, i) => (i ? +x : x));
    if (k === 'stool') F.stool(ctx, 1, v[0] || 0); else if (k === 'door') pr.door = { x: v[0] }; else if (k === 'wall') pr.wall = { x: v[0] };
    else if (k === 'wallR') pr.wall = { x: v[0], side: 'right' }; else if (k === 'desk') pr.desk = { x0: v[0], x1: v[1], h: v[2] }; });
  F.propsExtra(ctx, pr, { door: 1, wall: 1, desk: 1 });
  F.drawFigure(ctx, sk, focus, 8); ctx.restore();
  const x = (i % cols) * tw, y = Math.floor(i / cols) * (th + 40);
  sx.drawImage(cv, 0, 0, L.W, L.H, x, y, tw, th);
  sx.fillStyle = '#fff'; sx.font = '24px IDBold'; sx.fillText(spec, x + 8, y + th + 28);
});
fs.writeFileSync(path.resolve(out), sheet.toBuffer('image/png'));
console.log('pose sheet:', out, names.length, 'poses');
