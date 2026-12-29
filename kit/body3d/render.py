"""Render the 3D picture of a Mobility Minute reel: python3 body3d/render.py PLAN.json OUTDIR [frame,frame,…]   (all frames when no list is given; one worker per core)"""
import base64, json, os, subprocess, sys, time
import multiprocessing as mp
from playwright.sync_api import sync_playwright
KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); plan, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(out, exist_ok=True)
os.environ['NO_PROXY'] = '127.0.0.1,localhost'; port = 8900 + os.getpid() % 900
def part(k, ids):
    err = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); pg = b.new_page(viewport={'width': 1080, 'height': 1920}); pg.set_default_timeout(180000)
        pg.on('pageerror', lambda e: (err.append(1), print('PAGE ERROR:', e))); pg.on('console', lambda m: m.type == 'error' and (print('console:', m.text[:1200]), 'Shader' in m.text and err.append(1)))
        pg.goto(f'http://127.0.0.1:{port}/body3d/index.html'); pg.wait_for_function('window.ready === true'); pg.evaluate('d => window.setData(d)', json.load(open(plan))); t0 = time.time()
        for n, i in enumerate(ids):
            open(os.path.join(out, f'{i:04d}.jpg'), 'wb').write(base64.b64decode(pg.evaluate(f'window.renderFrame({i})').split(',')[1]))
            if n % 100 == 60: print(f'worker {k}: {n}/{len(ids)}  {(time.time() - t0) / (n + 1):.2f} s per frame', flush=True)
        for what, (cm, i) in pg.evaluate('window.hits').items(): print(f'POSE WARNING: {what} by {cm} cm (frame {i})', flush=True)
        b.close()
    sys.exit(1 if err else 0)
if __name__ == '__main__':
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'], cwd=KIT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.7); t0 = time.time()
    try:
        ids = [int(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else list(range(len(json.load(open(plan))['frames'])))
        todo = ids
        for go in range(4):      # a worker that dies (memory) must not cost the whole reel: render what is still missing again, with one worker less
            w = max(1, min(int(os.environ.get('WORKERS', os.cpu_count() or 2)) - (go > 1), len(todo))); ps = [mp.Process(target=part, args=(k, todo[k::w])) for k in range(w)]; [q.start() for q in ps]; [q.join() for q in ps]
            done = lambda i: (lambda f: os.path.exists(f) and os.path.getmtime(f) >= t0 - 1 and os.path.getsize(f) > 2000)(os.path.join(out, f'{i:04d}.jpg')); todo = [i for i in todo if not done(i)]
            if not todo: break
            print(f'{len(todo)} frames are missing, once more', flush=True)
        print(f'3D: {len(ids)} frames in {time.time() - t0:.0f} s'); sys.exit(1 if todo else 0)
    finally: srv.terminate()
