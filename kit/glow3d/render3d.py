"""Render a glow3d reel: python3 glow3d/render3d.py SCRIPT.json stills|render  (run from kit/, after narrate)."""
import base64, json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
script_path, mode = os.path.abspath(sys.argv[1]), (sys.argv[2] if len(sys.argv) > 2 else 'stills')
SC = json.load(open(script_path))
name = SC.get('name') or os.path.basename(script_path).replace('.script.json', '')
TL = json.load(open(os.path.join(KIT, 'out', name + '.timeline.json')))
os.environ['NO_PROXY'] = '127.0.0.1,localhost'
port = 8765 + os.getpid() % 500
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'], cwd=KIT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': 1080, 'height': 1920})
        pg.on('pageerror', lambda e: print('PAGE ERROR:', e))
        pg.on('console', lambda m: m.type == 'error' and print('console:', m.text))
        pg.goto(f'http://127.0.0.1:{port}/glow3d/scene.html'); pg.wait_for_function('window.ready === true', timeout=30000)
        info = pg.evaluate('(cfg) => window.init(cfg)', {'timeline': TL, 'script': SC})
        N = info['frames']
        if mode == 'stills':
            ts = [0.0]
            for bt in TL['beats']:
                ts += [bt['start'] + 0.35, (bt['start'] + bt['end']) / 2, bt['end'] - 0.1]
            ts += [TL['duration'] - 0.5]
            outdir = os.path.join(KIT, 'out', name + '_stills'); os.makedirs(outdir, exist_ok=True)
            files = []
            for t in ts:
                fr = min(N - 1, int(round(t * 30)))
                d = pg.evaluate(f'window.renderFrame({fr})')
                f = os.path.join(outdir, f'f{fr:04d}.jpg'); open(f, 'wb').write(base64.b64decode(d.split(',')[1])); files.append(f)
            from PIL import Image
            ims = [Image.open(f).resize((270, 480)) for f in files]; cols = 7; rows = (len(ims) + cols - 1) // cols
            sheet = Image.new('RGB', (270 * cols, 480 * rows), 'white')
            for k, im in enumerate(ims): sheet.paste(im, ((k % cols) * 270, (k // cols) * 480))
            sheet.save(os.path.join(KIT, 'out', name + '_sheet.jpg'), quality=85)
            print('stills', len(files), '->', os.path.join(KIT, 'out', name + '_sheet.jpg'))
        else:
            tmp = os.path.join(KIT, 'out', name + '_main.tmp.mp4'); final = os.path.join(KIT, 'out', name + '_main.mp4')
            ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
                                   '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', tmp], stdin=subprocess.PIPE)
            t0 = time.time()
            for i in range(N):
                d = pg.evaluate(f'window.renderFrame({i})')
                ff.stdin.write(base64.b64decode(d.split(',')[1]))
                if i % 150 == 0: print(f'frame {i}/{N}  {time.time() - t0:.0f}s', flush=True)
            ff.stdin.close(); rc = ff.wait()
            if rc != 0: sys.exit('ffmpeg failed')
            os.replace(tmp, final); print('video', final, f'{time.time() - t0:.0f}s')
        b.close()
finally:
    srv.terminate()
