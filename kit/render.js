// Runner for voice-first reels.
//   node render.js <script.json> stills   → out/<name>_s-*.png review stills + out/<name>_sheet.png contact sheet
//   node render.js <script.json> render   → out/<name>_main.mp4 (silent picture; finish.sh adds voice, music, sfx)
// The script must have been narrated first: python3 narrate.py <script.json> out/<name>
// A script may name its own animation module ("module": "examples/foo.js" exporting makeReel(script, timeline)),
// otherwise the generic engine.js is used.
const fs = require('fs');
const path = require('path');
const L = require('./lib');
const { createCanvas, loadImage } = require('@napi-rs/canvas');

const [scriptArg, mode = 'stills'] = process.argv.slice(2);
const scriptFile = path.resolve(scriptArg);
const script = JSON.parse(fs.readFileSync(scriptFile, 'utf8'));
const name = script.name || path.basename(scriptFile).replace(/\.script\.json$|\.json$/, '');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const tlFile = path.join(OUT, name + '.timeline.json');
if (!fs.existsSync(tlFile)) { console.error(`missing ${tlFile} – run: python3 narrate.py ${scriptArg} out/${name}`); process.exit(1); }
if (script.brand) {   // another account: name, handle, accent colour, optional logo module (exports draw(ctx, x, y, r, t))
  const { logo, ...b } = script.brand; Object.assign(L.BRAND, b);
  if (logo) L.BRAND.logo = require(path.resolve(__dirname, logo)).draw;
}
const mod = script.module ? require(path.resolve(__dirname, script.module)) : require('./engine');
const reel = mod.makeReel(scriptFile, tlFile);

(async () => {
  if (mode === 'render') {
    const t0 = Date.now();
    await L.renderScene(path.join(OUT, name + '_main.mp4'), reel.frames, reel.draw);
    console.log(`${name}_main.mp4  ${reel.frames} frames  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    return;
  }
  // review stills: cover, every beat shortly after it starts, mid-beat, last frame
  const at = mode.startsWith('at:') ? mode.slice(3).split(',').map(x => ['at', Math.min(reel.frames - 1, Math.round(+x * 30))]) : null;      // at:1.2,3.5 = only these seconds
  let picks = [['cover', 0]];
  reel.tl.beats.forEach(b => { picks.push([`${b.id}-a`, Math.min(reel.frames - 1, b.s + 6)]); picks.push([`${b.id}-b`, Math.min(reel.frames - 1, Math.round((b.s + b.next) / 2))]); if (reel.dir) picks.push([`${b.id}-c`, Math.min(reel.frames - 1, b.next - 4)]); });
  picks.push(['last', reel.frames - 1]); if (at) picks = at;
  const canvas = createCanvas(L.W, L.H), ctx = canvas.getContext('2d');
  const files = [];
  for (const [label, f] of picks) {
    ctx.save(); await reel.draw(ctx, f); ctx.restore();
    const file = path.join(OUT, `${name}_s-${String(f).padStart(4, '0')}-${label}.png`);
    fs.writeFileSync(file, await canvas.encode('png')); files.push([label, f, file]);
  }
  // contact sheet, 6 per row
  const tw = 270, th = 480, cols = 6, rows = Math.ceil(files.length / cols);
  const sheet = createCanvas(tw * Math.min(cols, files.length), (th + 34) * rows), sx = sheet.getContext('2d');
  sx.fillStyle = '#000'; sx.fillRect(0, 0, sheet.width, sheet.height);
  for (let i = 0; i < files.length; i++) {
    const [label, f, file] = files[i]; const im = await loadImage(file);
    const x = (i % cols) * tw, y = Math.floor(i / cols) * (th + 34);
    sx.drawImage(im, x, y, tw, th);
    sx.fillStyle = '#fff'; sx.font = '22px IDBold'; sx.fillText(`${label} · ${(f / 30).toFixed(2)}s`, x + 8, y + th + 24);
  }
  fs.writeFileSync(path.join(OUT, `${name}_sheet.png`), await sheet.encode('png'));
  console.log(`stills: ${files.length}  sheet: out/${name}_sheet.png`);
})();
