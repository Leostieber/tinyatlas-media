"""Quality gate for a finished reel. Run before uploading; every FAIL must be fixed.
usage: python3 qa.py NAME          (reads kit/out/NAME.mp4 and kit/out/NAME.timeline.json)
Checks pacing (dead air, speaking rate, first word), picture (frozen stretches, cover frame, loop),
sound (loudness, peaks) and length."""
import json, os, re, subprocess, sys
import numpy as np

KIT = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(KIT, 'out')
name = sys.argv[1]
video = os.path.join(OUT, name + '.mp4'); tl = json.load(open(os.path.join(OUT, name + '.timeline.json')))
res = []
def check(ok, msg, warn=False):
    res.append(('PASS' if ok else ('WARN' if warn else 'FAIL'), msg))

# --- length
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video]))
check(10 <= dur <= 30, f'length {dur:.1f}s (10–30 s)')
check(13 <= dur <= 24, f'length {dur:.1f}s in the sweet spot 13–24 s', warn=True)

# --- pacing from the narration timeline
words = [w for b in tl['beats'] for w in b['words']]
first = words[0]['start']
check(first <= 0.25, f'first word at {first:.2f}s (≤ 0.25 s)')
allowed = {}
for i, b in enumerate(tl['beats']):
    if b.get('gap_before'):
        allowed[b['words'][0]['start']] = b['gap_before'] + 0.15
    quiz = (b.get('show') or {}).get('quiz') or {}
    if ((quiz and not quiz.get('reveal')) or any(w.get('cd') for w in b['words'])) and i + 1 < len(tl['beats']):   # thinking time before an answer (quiz or countdown)
        nb = tl['beats'][i + 1]
        allowed[nb['words'][0]['start']] = b.get('gap_after', 0.1) + nb.get('gap_before', 0) + 0.15
worst = (0, '', '')
for a, c in zip(words, words[1:]):
    if c.get('cd'):          # countdown numbers are spaced on purpose
        continue
    g = c['start'] - a['end']; lim = allowed.get(c['start'], 0.32)
    if g > lim and g - lim > worst[0]:
        worst = (g - lim, a['raw'], c['raw'])
check(worst[0] == 0, 'no dead air between words' if worst[0] == 0 else f'dead air: {worst[0] + 0.32:.2f}s between "{worst[1]}" and "{worst[2]}"')
# speaking rate without the deliberate countdown stretches
span = tl['beats'][-1]['end'] - tl['beats'][0]['start']; n = 0
for b in tl['beats']:
    ws = b['words']; cd = [i for i, w in enumerate(ws) if w.get('cd')]
    n += len(ws) - len(cd)
    if cd and cd[0] > 0:
        span -= ws[cd[-1]]['end'] - ws[cd[0] - 1]['end']
wps = round(n / max(0.1, span), 2)
check(2.3 <= wps <= 3.5, f'speaking rate {wps} words/s (2.3–3.5)')
speech_end = tl['beats'][-1]['end']
check(dur - speech_end <= 1.6, f'picture after last word {dur - speech_end:.1f}s (≤ 1.6 s, no dead end card)')

# --- picture: frozen stretches, cover, loop
fps = 6; w, h = 90, 160
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', f'fps={fps},scale={w}:{h},format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
fr = np.frombuffer(raw, dtype=np.uint8).reshape(-1, h, w).astype(np.float32)
mid = fr[:, int(h * 0.2):int(h * 0.62), :]          # the map area, captions and header excluded
diff = np.abs(np.diff(mid, axis=0)).mean(axis=(1, 2))
run = longest = 0; at = 0
for i, d in enumerate(diff):
    run = run + 1 if d < 0.35 else 0
    if run > longest: longest, at = run, i - run + 1
check(longest / fps <= 1.2, f'map area never frozen > 1.2 s (longest {longest / fps:.1f}s at {at / fps:.1f}s)')
cover = fr[0]
check(cover.std() > 28 and 15 < cover.mean() < 200, f'cover frame has content (contrast {cover.std():.0f}, brightness {cover.mean():.0f})')
loopd = float(np.abs(fr[0] - fr[-1]).mean())
check(loopd < 18, f'last frame close to first frame for the loop (difference {loopd:.1f})', warn=True)

# --- sound
txt = subprocess.run(['ffmpeg', '-nostats', '-i', video, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', txt)[-1]); P = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', txt)[-1])
check(-15.5 <= I <= -12.5, f'loudness {I} LUFS (-14 ±1.5)')
check(P <= -0.9, f'true peak {P} dBFS (≤ -1)')
streams = subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate', '-of', 'csv=p=0', video]).decode()
check('1080,1920' in streams, 'video is 1080×1920')

for r, m in res:
    print(f'{r:4}  {m}')
fails = [m for r, m in res if r == 'FAIL']
print('RESULT:', 'PASS' if not fails else f'FAIL ({len(fails)})')
sys.exit(1 if fails else 0)
