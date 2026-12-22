"""Render a world3d reel (run after narrate2.py): python3 world3d/render.py SCRIPT.json stills|render|frame:T[,T…]"""
import base64, io, json, os, subprocess, sys, time
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
path, mode = os.path.abspath(sys.argv[1]), (sys.argv[2] if len(sys.argv) > 2 else 'stills')
SC = json.load(open(path)); name = SC.get('name') or os.path.basename(path).replace('.script.json', '')
TL = json.load(open(os.path.join(KIT, 'out', name + '.timeline.json')))
os.environ['NO_PROXY'] = '127.0.0.1,localhost'; port = 8900 + os.getpid() % 900
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'], cwd=KIT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
errors = []
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
def open_page(p, quiet=False):
    b = p.chromium.launch(args=ARGS); pg = b.new_page(viewport={'width': 1080, 'height': 1920}); pg.set_default_timeout(180000)
    pg.on('pageerror', lambda e: errors.append(str(e)) or print('PAGE ERROR:', e)); pg.on('console', lambda m: m.type == 'error' and (print('console:', m.text[:900]), 'Shader Error' in m.text and errors.append('shader')))
    pg.goto(f'http://127.0.0.1:{port}/world3d/index.html'); pg.wait_for_function('window.ready === true')
    info = pg.evaluate('cfg => window.init(cfg)', {'timeline': TL, 'script': SC})
    if info['unused'] and not quiet: print('cues without an action (picture ignores these words):', ', '.join(info['unused']))
    return b, pg, info['frames']
grab = lambda pg, f: base64.b64decode(pg.evaluate(f'window.renderFrame({f})').split(',')[1])
def part(k, lo, hi):        # one worker renders the frames lo…hi-1 into its own piece
    with sync_playwright() as p:
        b, pg, _ = open_page(p, quiet=k > 0); f = os.path.join(KIT, 'out', f'{name}_part{k}.mp4')
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', '-threads', '1', f], stdin=subprocess.PIPE); t0 = time.time()
        for i in range(lo, hi):
            ff.stdin.write(grab(pg, i))
            if (i - lo) % 100 == 50: print(f'worker {k}: {i - lo}/{hi - lo} frames, {(time.time() - t0) / (i - lo + 1):.2f} s each', flush=True)
        ff.stdin.close(); ok = ff.wait() == 0 and not errors; b.close(); sys.exit(0 if ok else 1)
try:
    if mode == 'render':
        import multiprocessing as mp
        N, n = TL['frames'], int(os.environ.get('WORKERS', os.cpu_count() or 2)); cut = [round(N * k / n) for k in range(n + 1)]; t0 = time.time()
        ps = [mp.Process(target=part, args=(k, cut[k], cut[k + 1])) for k in range(n)]; [q.start() for q in ps]; [q.join() for q in ps]
        if any(q.exitcode for q in ps): sys.exit('render failed')
        o = os.path.join(KIT, 'out', name); open(o + '_parts.txt', 'w').write(''.join(f"file '{o}_part{k}.mp4'\n" for k in range(n)))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', o + '_parts.txt', '-c', 'copy', o + '_main.mp4'], check=True)
        [os.remove(f'{o}_part{k}.mp4') for k in range(n)]; os.remove(o + '_parts.txt'); print(f'video {o}_main.mp4  {N} frames  {time.time() - t0:.0f}s')
    else:
        with sync_playwright() as p:
            b, pg, N = open_page(p); shot = lambda f: Image.open(io.BytesIO(grab(pg, f)))
            if mode.startswith('frame:'): ts = [(x, float(x)) for x in mode[6:].split(',')]
            else:
                ts = [('first', 0.0)]
                for bt in TL['beats']: ts += [(bt['id'], bt['start'] + 0.12), (bt['id'] + ' mid', (bt['start'] + bt['end']) / 2), (bt['id'] + ' end', bt['end'])]
                ts += [('last', TL['duration'] - 0.04)]
            if errors: sys.exit('shader error, see above')
            t0 = time.time(); ims = [(n, t, shot(min(N - 1, round(t * 30)))) for n, t in ts]
            cols = min(6, len(ims)); rows = -(-len(ims) // cols); w, h = (270, 480) if len(ims) > 4 else (540, 960)
            sh = Image.new('RGB', (w * cols, (h + 26) * rows)); d = ImageDraw.Draw(sh)
            for k, (n, t, im) in enumerate(ims): x, y = (k % cols) * w, (k // cols) * (h + 26); sh.paste(im.resize((w, h), Image.LANCZOS), (x, y)); d.text((x + 6, y + h + 6), f'{n} {t:.2f}s', fill='white')
            f = os.path.join(KIT, 'out', name + '_sheet.jpg'); sh.save(f, quality=88); print(f'{len(ims)} stills in {time.time() - t0:.0f}s -> {f}'); b.close()
finally:
    if __import__('multiprocessing').current_process().name == 'MainProcess': srv.terminate()
if errors: sys.exit(1)
