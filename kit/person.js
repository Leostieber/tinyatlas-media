// New Me story person: a flat-illustration character (hoodie, messy hair, expressive face) and the rooms it lives in.
// Front view. drawPerson(ctx, pose, {x, y, s, hoodie, mood, night, t}) – (x, y) is the hip centre, s the scale.
// Poses: sit_phone, slouch_phone, hold_up (pushing heavy goals up), cheer, phone_show, read, stretch, wave, sleep (lying).
// Moods: neutral, down (looking at the phone), tired, strained, happy, calm (eyes closed, smile).
const L = require('./lib');
const X = require('./fx');

const SKIN = '#EDB98A', SKIN_SH = '#D69B6E', HAIR = '#2E2622', PANTS = '#2B2F45', SHOE = '#F4F4F6';
const shade = (c, k) => X.mix(c, '#0B1030', k);
const night = (c, n) => (n ? shade(c, n) : c);

// joints relative to the hip centre at scale 1 (y up is negative)
const POSES = {
  sit_phone:    { head: [0, -345], tilt: 0.06, sh: -238, el: [[-108, -128], [108, -128]], ha: [[-32, -178], [32, -178]], phone: [0, -188], legs: 'sit' },
  slouch_phone: { head: [14, -300], tilt: 0.22, sh: -205, el: [[-112, -95], [108, -100]], ha: [[-30, -140], [36, -142]], phone: [4, -150], legs: 'sit', slouch: 0.12 },
  hold_up:      { head: [0, -345], tilt: 0, sh: -238, el: [[-150, -330], [150, -330]], ha: [[-110, -450], [110, -450]], legs: 'stand_wide' },
  cheer:        { head: [0, -350], tilt: -0.05, sh: -240, el: [[-112, -120], [140, -360]], ha: [[-100, -20], [150, -480]], legs: 'stand' },
  phone_show:   { head: [0, -348], tilt: -0.04, sh: -240, el: [[-112, -120], [118, -140]], ha: [[-100, -20], [150, -230]], phone: [175, -250], phoneBig: true, legs: 'stand' },
  read:         { head: [0, -335], tilt: 0.1, sh: -232, el: [[-118, -110], [118, -110]], ha: [[-70, -165], [70, -165]], book: [0, -175], legs: 'sit' },
  stretch:      { head: [0, -352], tilt: 0, sh: -242, el: [[-70, -400], [70, -400]], ha: [[-22, -505], [22, -505]], legs: 'stand' },
  wave:         { head: [0, -350], tilt: -0.04, sh: -240, el: [[-112, -120], [150, -330]], ha: [[-100, -20], [175, -440]], legs: 'stand', waveHand: 1 },
};

function limb(ctx, pts, w, color) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
}
function circle(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }

function face(ctx, mood, n, blink) {
  const ink = night('#2A1F1A', n * 0.4);
  ctx.fillStyle = ink; ctx.strokeStyle = ink; ctx.lineCap = 'round';
  const eyeY = mood === 'down' ? 10 : 0;
  // brows
  ctx.lineWidth = 6;
  const brow = { strained: [10, -6], tired: [0, 4], down: [0, 2], happy: [-4, -4], calm: [-2, -2], neutral: [0, 0] }[mood] || [0, 0];
  [[-1, brow[0]], [1, brow[1]]].forEach(([sd, d], i) => {
    ctx.beginPath(); ctx.moveTo(sd * 36, -30 + (i ? brow[1] : brow[0]) * (sd < 0 ? 1 : 1) + (mood === 'strained' ? (sd < 0 ? 6 : 6) : 0));
    ctx.lineTo(sd * 14, -34 + (mood === 'strained' ? -4 : 0) + (mood === 'tired' ? 4 : 0)); ctx.stroke();
  });
  // eyes
  if (mood === 'happy' || mood === 'calm' || blink) {
    ctx.lineWidth = 6;
    [-24, 24].forEach(ex => { ctx.beginPath(); if (mood === 'happy') ctx.arc(ex, eyeY + 2, 9, Math.PI * 1.1, Math.PI * 1.9); else ctx.arc(ex, eyeY - 2, 9, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); });
  } else if (mood === 'tired') {
    [-24, 24].forEach(ex => { circle(ctx, ex, eyeY + 3, 6, ink); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(ex - 11, eyeY - 2); ctx.lineTo(ex + 11, eyeY - 2); ctx.stroke(); });
    ctx.strokeStyle = night('#B9826A', n * 0.4); ctx.lineWidth = 3;
    [-24, 24].forEach(ex => { ctx.beginPath(); ctx.arc(ex, eyeY + 9, 9, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); });
  } else {
    [-24, 24].forEach(ex => { ctx.beginPath(); ctx.ellipse(ex, eyeY, 7, mood === 'strained' ? 5 : 9, 0, 0, 6.283); ctx.fill(); });
  }
  // mouth
  ctx.strokeStyle = ink; ctx.lineWidth = 6;
  ctx.beginPath();
  if (mood === 'happy') { ctx.fillStyle = night('#7A2E2A', n * 0.3); ctx.moveTo(-22, 26); ctx.quadraticCurveTo(0, 56, 22, 26); ctx.closePath(); ctx.fill(); }
  else if (mood === 'calm') { ctx.arc(0, 22, 14, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); }
  else if (mood === 'strained') { ctx.moveTo(-16, 36); ctx.quadraticCurveTo(0, 26, 16, 36); ctx.stroke(); }
  else if (mood === 'tired' || mood === 'down') { ctx.moveTo(-12, 34); ctx.lineTo(12, 33); ctx.stroke(); }
  else { ctx.arc(0, 24, 12, Math.PI * 0.25, Math.PI * 0.75); ctx.stroke(); }
  if (mood === 'happy' || mood === 'calm') { ctx.globalAlpha = 0.35; circle(ctx, -40, 18, 10, '#F06A5A'); circle(ctx, 40, 18, 10, '#F06A5A'); ctx.globalAlpha = 1; }
  if (mood === 'strained') { ctx.fillStyle = '#7CC8FF'; ctx.beginPath(); ctx.moveTo(52, -30); ctx.quadraticCurveTo(62, -8, 52, -2); ctx.quadraticCurveTo(42, -8, 52, -30); ctx.fill(); }
}

function head(ctx, hx, hy, tilt, mood, n, t, blink) {
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(tilt);
  circle(ctx, -68, 6, 16, night(SKIN_SH, n)); circle(ctx, 68, 6, 16, night(SKIN_SH, n));
  circle(ctx, 0, 0, 70, night(SKIN, n));
  // hair: cap + messy fringe
  ctx.fillStyle = night(HAIR, n * 0.3);
  ctx.beginPath(); ctx.arc(0, -6, 74, Math.PI * 1.02, Math.PI * 1.98); ctx.lineTo(72, -18);
  const tufts = [[52, -40], [34, -22], [18, -44], [-2, -26], [-20, -46], [-38, -28], [-56, -44], [-72, -16]];
  tufts.forEach(([x, y]) => ctx.lineTo(x, y + Math.sin(t * 2 + x) * 1.5));
  ctx.closePath(); ctx.fill();
  circle(ctx, 30, -78, 16, night(HAIR, n * 0.3)); circle(ctx, 8, -84, 14, night(HAIR, n * 0.3));
  face(ctx, mood, n, blink);
  ctx.restore();
}

function legs(ctx, kind, pants, n) {
  const c = night(pants, n), sh = night(SHOE, n);
  if (kind === 'sit') {
    limb(ctx, [[-44, 0], [-58, 40], [-64, 190]], 62, c); limb(ctx, [[44, 0], [58, 40], [64, 190]], 62, c);
    [[-68, 210], [68, 210]].forEach(([x, y]) => { ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(x, y, 42, 20, 0, 0, 6.283); ctx.fill(); });
  } else {
    const w = kind === 'stand_wide' ? 70 : 46;
    limb(ctx, [[-40, 0], [-w, 170], [-w - 4, 320]], 60, c); limb(ctx, [[40, 0], [w, 170], [w + 4, 320]], 60, c);
    [[-w - 12, 338], [w + 12, 338]].forEach(([x, y]) => { ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(x, y, 44, 20, 0, 0, 6.283); ctx.fill(); });
  }
}

function hoodieBody(ctx, P, hoodie, n) {
  const c = night(hoodie, n), dk = night(X.mix(hoodie, '#000000', 0.22), n);
  const top = P.sh, sl = P.slouch || 0;
  ctx.save(); ctx.transform(1, 0, -sl, 1, 0, 0);
  // hood behind the neck
  ctx.fillStyle = dk; ctx.beginPath(); ctx.ellipse(0, top - 2, 78, 34, 0, 0, 6.283); ctx.fill();
  // torso
  ctx.fillStyle = c; ctx.beginPath();
  ctx.moveTo(-96, top + 10); ctx.quadraticCurveTo(-104, top - 8, -70, top - 10); ctx.lineTo(70, top - 10); ctx.quadraticCurveTo(104, top - 8, 96, top + 10);
  ctx.lineTo(88, 20); ctx.quadraticCurveTo(0, 34, -88, 20); ctx.closePath(); ctx.fill();
  // pocket and strings
  ctx.fillStyle = dk; L.roundRect(ctx, -58, -70, 116, 58, 22); ctx.fill();
  ctx.strokeStyle = night('#FFFFFF', n * 0.8); ctx.globalAlpha = 0.85; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-16, top + 14); ctx.lineTo(-18, top + 70); ctx.moveTo(16, top + 14); ctx.lineTo(18, top + 70); ctx.stroke();
  ctx.restore();
}

function phoneProp(ctx, x, y, big, n, lit) {
  const w = big ? 84 : 60, h = big ? 160 : 112;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#111'; L.roundRect(ctx, -w / 2, -h / 2, w, h, 12); ctx.fill();
  ctx.fillStyle = lit ? '#BFD6FF' : '#2A2F3A'; L.roundRect(ctx, -w / 2 + 6, -h / 2 + 8, w - 12, h - 16, 8); ctx.fill();
  if (big && lit === 'tick') {   // the New Me tick on the little screen
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.lineCap = 'round'; circle(ctx, 0, 0, 24, '#FF6A3D');
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-2, 9); ctx.lineTo(12, -9); ctx.stroke();
  }
  ctx.restore();
}

function bookProp(ctx, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#6366F1'; ctx.beginPath(); ctx.moveTo(-96, -8); ctx.lineTo(0, 6); ctx.lineTo(96, -8); ctx.lineTo(96, 70); ctx.lineTo(0, 84); ctx.lineTo(-96, 70); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#FFFDF6'; ctx.beginPath(); ctx.moveTo(-88, -14); ctx.lineTo(-4, 0); ctx.lineTo(-4, 74); ctx.lineTo(-88, 62); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(88, -14); ctx.lineTo(4, 0); ctx.lineTo(4, 74); ctx.lineTo(88, 62); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#D9D6CC'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-76, 8 + i * 14); ctx.lineTo(-16, 18 + i * 14); ctx.moveTo(16, 18 + i * 14); ctx.lineTo(76, 8 + i * 14); ctx.stroke(); }
  ctx.restore();
}

function drawPerson(ctx, poseName, { x = 540, y = 1300, s = 1, hoodie = '#7C8AA8', mood = 'neutral', night: n = 0, t = 0, lit = false, bob = 0 } = {}) {
  if (poseName === 'sleep') return sleeping(ctx, { x, y, s, hoodie, n, t });
  const P = POSES[poseName];
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2.2) * 3 * bob); ctx.scale(s, s);
  // soft floor shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, P.legs === 'sit' ? 232 : 352, 150, 22, 0, 0, 6.283); ctx.fill();
  legs(ctx, P.legs, PANTS, n);
  hoodieBody(ctx, P, hoodie, n);
  // neck + head
  const c = night(hoodie, n);
  ctx.fillStyle = night(SKIN_SH, n); L.roundRect(ctx, P.head[0] * 0.5 - 22, P.sh - 40, 44, 50, 16); ctx.fill();
  const blink = ((t * 0.7) % 3.1) < 0.09;
  head(ctx, P.head[0], P.head[1], P.tilt, mood, n, t, blink);
  // arms (in front of the body)
  const shL = [-88, P.sh + 14], shR = [88, P.sh + 14];
  let haR = P.ha[1].slice(), elR = P.el[1];
  if (P.waveHand) { const a = Math.sin(t * 9) * 0.35; haR = [elR[0] + (P.ha[1][0] - elR[0]) * Math.cos(a) - (P.ha[1][1] - elR[1]) * Math.sin(a), elR[1] + (P.ha[1][0] - elR[0]) * Math.sin(a) + (P.ha[1][1] - elR[1]) * Math.cos(a)]; }
  if (P.book) bookProp(ctx, P.book[0], P.book[1]);
  limb(ctx, [shL, P.el[0], P.ha[0]], 48, c); limb(ctx, [shR, elR, haR], 48, c);
  if (P.phone) phoneProp(ctx, P.phone[0], P.phone[1], P.phoneBig, n, lit);
  circle(ctx, P.ha[0][0], P.ha[0][1], 24, night(SKIN, n)); circle(ctx, haR[0], haR[1], 24, night(SKIN, n));
  // phone light on the face at night
  if (P.phone && n > 0 && lit) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(P.phone[0], P.phone[1] - 60, 10, P.head[0], P.head[1], 260);
    g.addColorStop(0, 'rgba(120,170,255,0.55)'); g.addColorStop(1, 'rgba(120,170,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(P.head[0], P.head[1] + 40, 260, 0, 6.283); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

function sleeping(ctx, { x, y, s, hoodie, n, t }) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // pillow, head on its side, blanket
  ctx.fillStyle = night('#F2F0EA', n); L.roundRect(ctx, -330, -150, 240, 120, 50); ctx.fill();
  const br = 1 + Math.sin(t * 1.6) * 0.012;
  ctx.save(); ctx.translate(-210, -110); ctx.rotate(-1.35); head(ctx, 0, 0, 0, 'calm', n, t, false); ctx.restore();
  ctx.save(); ctx.scale(1, br);
  ctx.fillStyle = night(hoodie, n); L.roundRect(ctx, -150, -150, 470, 170, 80); ctx.fill();
  ctx.fillStyle = night(X.mix(hoodie, '#000000', 0.18), n); L.roundRect(ctx, -150, -60, 470, 80, 40); ctx.fill();
  ctx.restore();
  // zzz
  ctx.fillStyle = night('#FFFFFF', n * 0.3); ctx.textAlign = 'center';
  [0, 1, 2].forEach(i => { const k = ((t * 0.6 + i / 3) % 1); ctx.globalAlpha = Math.sin(k * Math.PI); ctx.font = `${Math.round(36 + i * 10)}px IDBlack`; ctx.fillText('z', -120 + k * 80 + i * 30, -250 - k * 120 - i * 20); });
  ctx.globalAlpha = 1; ctx.restore();
}

// ---------------------------------------------------------------- rooms
function bedroom(ctx, { grey = 0, clock = '23:58', date = 'Dec 31', t = 0 } = {}) {
  const W = L.W, H = L.H;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, X.mix('#18204A', '#222226', grey)); g.addColorStop(1, X.mix('#070A1C', '#0E0E10', grey));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // window with moon and stars
  ctx.fillStyle = X.mix('#22306A', '#2A2A2E', grey); L.roundRect(ctx, 90, 420, 300, 380, 26); ctx.fill();
  ctx.fillStyle = X.mix('#0B1233', '#131316', grey); L.roundRect(ctx, 110, 440, 260, 340, 18); ctx.fill();
  circle(ctx, 290, 530, 46, X.mix('#FFF1C2', '#8E8E93', grey)); circle(ctx, 270, 516, 44, X.mix('#0B1233', '#131316', grey));
  [[150, 500], [200, 620], [320, 680], [160, 720], [240, 470]].forEach(([sx, sy], i) => { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + i); circle(ctx, sx, sy, 3, '#FFFFFF'); });
  ctx.globalAlpha = 1;
  ctx.fillStyle = X.mix('#22306A', '#2A2A2E', grey); ctx.fillRect(236, 440, 8, 340); ctx.fillRect(110, 606, 260, 8);
  // bed
  ctx.fillStyle = X.mix('#3A2E58', '#2C2C30', grey); L.roundRect(ctx, 180, 980, 720, 330, 40); ctx.fill();          // headboard
  ctx.fillStyle = X.mix('#6F78A8', '#4A4A50', grey); L.roundRect(ctx, 300, 1120, 480, 130, 56); ctx.fill();   // pillow
  // nightstand + clock
  ctx.fillStyle = X.mix('#2E2650', '#26262A', grey); L.roundRect(ctx, 820, 1330, 200, 260, 18); ctx.fill();
  ctx.fillStyle = '#05060C'; L.roundRect(ctx, 840, 1260, 160, 74, 14); ctx.fill();
  ctx.font = '50px IDBlack'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = grey > 0.5 ? '#C94A3A' : '#FF6A3D'; ctx.fillText(clock, 920, 1300);
  ctx.font = '26px IDSemi'; ctx.fillStyle = X.mix('#8FA0D8', '#6E6E73', grey); ctx.fillText(date, 920, 1225);
}
function blanket(ctx, { grey = 0 } = {}) {
  const W = L.W;
  ctx.fillStyle = X.mix('#2F7F8C', '#3A3A3F', grey); ctx.beginPath();
  ctx.moveTo(150, 1520); ctx.quadraticCurveTo(540, 1440, 930, 1520); ctx.lineTo(930, 1920); ctx.lineTo(150, 1920); ctx.closePath(); ctx.fill();
  ctx.fillStyle = X.mix('#3B97A6', '#46464B', grey); ctx.beginPath();
  ctx.moveTo(150, 1520); ctx.quadraticCurveTo(540, 1440, 930, 1520); ctx.lineTo(930, 1560); ctx.quadraticCurveTo(540, 1480, 150, 1560); ctx.closePath(); ctx.fill();
}

module.exports = { drawPerson, bedroom, blanket, phoneProp, circle };
