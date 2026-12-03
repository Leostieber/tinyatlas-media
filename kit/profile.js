// Profile picture + profile preview mockup
const L = require('./lib');
const { createCanvas, C, d3, land110, roundRect, BRAND } = L;
const fs = require('fs');
const { loadImage } = require('@napi-rs/canvas');

(async () => {
  // 1) profile picture 1080x1080 (Instagram crops to a circle)
  const pc = createCanvas(1080, 1080); const p = pc.getContext('2d');
  const g = p.createRadialGradient(540, 540, 50, 540, 540, 760); g.addColorStop(0, '#16224a'); g.addColorStop(1, C.bg);
  p.fillStyle = g; p.fillRect(0, 0, 1080, 1080);
  L.logoMark(p, 540, 540, 360, 0.15);
  fs.writeFileSync('' + __dirname + '/out/profilbild.png', await pc.encode('png'));

  // 2) profile preview (phone-like)
  const Wm = 1080, Hm = 1700;
  const c = createCanvas(Wm, Hm); const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, Wm, Hm);
  x.fillStyle = '#fff'; x.font = '44px IDXBold'; x.textBaseline = 'middle';
  x.fillText(BRAND.handle.replace('@', ''), 48, 80);
  const av = await loadImage('' + __dirname + '/out/profilbild.png');
  x.save(); x.beginPath(); x.arc(150, 260, 105, 0, Math.PI * 2); x.clip(); x.drawImage(av, 45, 155, 210, 210); x.restore();
  const stats = [['3', 'posts'], ['0', 'followers'], ['0', 'following']];
  stats.forEach(([n, l], i) => {
    const cx = 450 + i * 210;
    x.textAlign = 'center'; x.font = '44px IDXBold'; x.fillStyle = '#fff'; x.fillText(n, cx, 235);
    x.font = '32px IDSemi'; x.fillText(l, cx, 290);
  });
  x.textAlign = 'left'; x.font = '36px IDXBold'; x.fillStyle = '#fff'; x.fillText('Tiny Atlas | Daily Maps', 48, 420);
  x.font = '34px IDSemi'; x.fillStyle = '#ddd';
  ['🌍 Maps that change how you see the world', '🧠 Daily map quizzes & map lies', '👇 Follow – a new map every day']
    .forEach((l, i) => x.fillText(l.replace(/^[^\w]+\s/, '• '), 48, 475 + i * 48));
  // buttons
  [['Follow', '#0095F6'], ['Message', '#363636']].forEach(([t, col], i) => {
    x.fillStyle = col; roundRect(x, 48 + i * 500, 640, 480, 80, 16); x.fill();
    x.fillStyle = '#fff'; x.font = '34px IDXBold'; x.textAlign = 'center'; x.fillText(t, 48 + i * 500 + 240, 682);
  });
  // grid of reel covers (9:16 crop in 3:4 tiles)
  const covers = ['reel1_f40.png', 'reel3_f105.png', 'reel2_f30.png'];
  const tw = Wm / 3 - 4, th = tw * 4 / 3;
  for (let i = 0; i < 3; i++) {
    const im = await loadImage('' + __dirname + '/out/' + covers[i]);
    const sx = 0, sh = 1080 * 4 / 3, sy = (1920 - sh) / 2 - 200;
    x.drawImage(im, sx, Math.max(0, sy), 1080, sh, i * (tw + 6), 780, tw, th);
  }
  fs.writeFileSync('' + __dirname + '/out/profil_vorschau.png', await c.encode('png'));
})();
