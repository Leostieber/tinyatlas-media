"""Quality gate for the 3D reels (narration v2). Everything must PASS before a reel may be scheduled.  usage: python3 qa3.py NAME SCRIPT"""
import json, os, re, subprocess, sys
import numpy as np
import listen
KIT = os.path.dirname(os.path.abspath(__file__)); name = sys.argv[1]; p = os.path.join(KIT, 'out', name); video = p + '.mp4'; tl = json.load(open(p + '.timeline.json')); sc = json.load(open(sys.argv[2])); res = []
def check(ok, msg): res.append(bool(ok)); print('PASS ' if ok else 'FAIL ', msg)
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video])); top = sc['max_length'] if sc.get('max_length') else 38 if any(w.get('cd') for b in tl['beats'] for w in b['words']) else 32; check(14 <= dur <= top, f'length {dur:.1f} s (14–{top})')
W = [w for b in tl['beats'] for w in b['words'] if not w.get('cd')]; st = tl['stats']
# voice
check(W[0]['start'] <= .35, f"first word at {W[0]['start']:.2f} s"); quiet = sum(max(w['end'] for w in b['words'] if w.get('cd')) - max(w['end'] for w in b['words'] if not w.get('cd')) for b in tl['beats'] if any(w.get('cd') for w in b['words'])); pace = round(len(W) / (W[-1]['end'] - W[0]['start'] - quiet), 2); check(1.8 <= pace <= 2.85, f'pace {pace} words/s including pauses (1.8–2.85)')
fast = [f"{s['text']} ({s['syl_per_s']})" for s in st['sentences'] if s['syl_per_s'] > 5.6]; check(not fast, 'no rushed sentence (≤ 5.6 syllables/s)' + (': ' + '; '.join(fast) if fast else ''))
bad, short = [], []
for a, b in zip(W, W[1:]):
    g = b['start'] - a['end']; m = a['raw'].rstrip('"”')[-1]
    if m not in '.!?,;:–—…' and g > .22: bad.append(f"{a['raw']} … {b['raw']} {g:.2f}s")
    if m in '.!?' and g < .25: short.append(f"{a['raw']} {b['raw']} {g:.2f}s")
check(not bad, 'no pause in the middle of a phrase' + (': ' + '; '.join(bad) if bad else '')); check(not short, 'every sentence gets a breath (≥ 0.25 s)' + (': ' + '; '.join(short) if short else ''))
for kind, f in (('voice alone', p + '.voice.wav'), ('finished mix', video)):
    heard, _ = listen.hear(f); share, missed, off = listen.compare(tl, heard); allow = {listen.norm(x) for x in sc.get('listen_ok', [])}; n0 = len(missed); missed = [m for m in missed if listen.norm(m) not in allow]; share += (n0 - len(missed)) / max(1, len(W))      # a laugh is not a word
    check(share >= .9 and len(missed) <= 1, f'{kind}: every word is understood' if not missed else f"{kind}: not understood: {', '.join(missed)}")
if sc.get('narration') == 3:                  # is there noise or distortion in the voice? (DNSMOS 1–5; the clean voice has about 3.5 / 4.2, the "rough" effect Leo rejected had 2.9 / 3.95)
    import narrate3, soundfile as sf; x, sr = sf.read(p + '.voice.wav'); q = narrate3.quality(x, sr); check(q is not None and q[2] >= 3.2 and q[1] >= 4.05, 'voice is clean, no noise behind it ' + (f'(overall {q[2]:.2f} ≥ 3.2, background {q[1]:.2f} ≥ 4.05)' if q else '(pip package speechmos is missing)'))
import soundfile as sf                       # caption times against the real sound: after every pause the first sound must be where the word starts
au, sr = sf.read(p + '.voice.wav'); hop = int(.01 * sr); lev = np.array([np.sqrt((au[i:i + hop] ** 2).mean()) for i in range(0, len(au) - hop, hop)]); thr = np.percentile(lev, 95) * .045; late = []
ALL = [w for b in tl['beats'] for w in b['words']]; PREV = {id(w): (ALL[i - 1] if i else None) for i, w in enumerate(ALL)}   # the word heard just before, countdown numbers included
for b in W:
    a = PREV[id(b)]
    if a is None or b['start'] - a['end'] >= .25:
        i0 = int(((a['end'] + b['start']) / 2 if a else 0) * 100); on = next((i for i in range(i0, len(lev)) if lev[i] > thr and lev[i + 1] > thr), i0) / 100
        if abs(on - b['start']) > (.18 if b['raw'][:1].lower() in 'hfst' else .13):   # quiet first sounds (h, f, s, t) are heard a little later
            late.append(f"{b['raw']} {b['start'] - on:+.2f}s")
check(not late, 'captions start exactly with the spoken words' + (': ' + ', '.join(late) if late else ''))
# picture follows the voice
def when(x):
    if isinstance(x, (int, float)): return float(x)
    m = re.match(r'^([\w-]+?)(\.end)?\s*([+-]\s*[\d.]+)?$', x); o = float(m[3].replace(' ', '')) if m[3] else 0
    return (tl['duration'] if m[1] == 'end' else 0 if m[1] == 'start' else next(b['end'] for b in tl['beats'] if b['id'] == m[1]) if m[2] else tl['cues'][m[1]]) + o
act = [0.0, dur] + [w['start'] for b in tl['beats'] for w in b['words'] if w.get('cd')] + ([] if sc.get('keys') else [b['start'] for b in tl['beats'] if b.get('show')])
for k in sc.get('keys', []): d = k.get('dur', .9); t0 = when(k['hit']) - d if 'hit' in k else when(k['at']); act += [t0, t0 + d]
def goes(x):          # figure3d.js: every movement, label or camera move that starts on a spoken word ("go")
    if isinstance(x, list): return [g for q in x for g in goes(q)]
    return ([x['go']] if 'go' in x else []) + [g for q in x.values() for g in goes(q)] if isinstance(x, dict) else []
if sc.get('module') == 'figure3d.js': act += [when(g) for b in sc['beats'] for g in goes(b.get('show') or {}) if not isinstance(g, dict) and not str(g).startswith('hook+')]
for b in sc['beats']:      # the dance: every new move counts as an action
    D = (b.get('show') or {}).get('dance') if isinstance(b.get('show'), dict) else None
    if D: act += [when(D['go']) + i * D.get('beats', 4) * 60 / sc['music']['bpm'] for i in range(len(D['moves']))]
act = sorted(act + [when(m['at']) for m in sc.get('marks', [])]); idle = max(b - a for a, b in zip(act, act[1:])); check(idle <= 3.6, f'something happens at least every 3.6 s (longest wait {idle:.1f} s)')
lazy = [b['id'] for b in tl['beats'] if b['end'] - b['start'] > 1.2 and not any(b['start'] - .9 <= a <= b['end'] for a in act)]; check(not lazy, 'every line has its own picture action' + (': missing in ' + ', '.join(lazy) if lazy else ''))
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', 'fps=10,scale=90:160,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout; fr = np.frombuffer(raw, np.uint8).reshape(-1, 160, 90).astype(np.float32); mid = fr[:, 26:108]; df = np.abs(np.diff(mid, axis=0)).mean((1, 2)); run = longest = 0
for d in df: run = run + 1 if d < .12 else 0; longest = max(longest, run)
check(longest <= 10, f'picture never stands still (longest {longest / 10:.1f} s)'); check(fr[0].std() > 26, f'cover frame is striking (contrast {fr[0].std():.0f})')
black = [i / 10 for i, f in enumerate(mid) if f.max() < 12]; check(not black, 'no black frames' + (f' – at {black[:4]}' if black else ''))
every = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', 'scale=90:160,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout, np.uint8).reshape(-1, 160, 90).astype(np.float32)
ld = np.abs(every[0] - every[-1]).mean(); check(ld < 14, f'end flows into the start (difference {ld:.1f})')
txt = subprocess.run(['ffmpeg', '-nostats', '-i', video, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', txt)[-1]); pk = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', txt)[-1])
check(-15.5 <= I <= -12.5, f'loudness {I} LUFS'); check(pk <= -.9, f'true peak {pk} dBFS'); print('RESULT:', 'PASS' if all(res) else f'FAIL ({res.count(False)})'); sys.exit(0 if all(res) else 1)
