"""The voice part of qa3.py before the long render:  python3 voicecheck.py NAME SCRIPT      (pace, breaths, clean voice, caption times, understood)
Longer pause without a new recording:              python3 voicecheck.py NAME SCRIPT pause BEAT SECONDS      (silence in front of BEAT, or of the first word WORD with @WORD; every later time moves along)"""
import json, os, sys, tempfile
import numpy as np, soundfile as sf
KIT = os.path.dirname(os.path.abspath(__file__)); name, script = sys.argv[1:3]; p = os.path.join(KIT, 'out', name)
if len(sys.argv) > 4 and sys.argv[3] == 'pause':
    tl = json.load(open(p + '.timeline.json')); beat, d = sys.argv[4], float(sys.argv[5]); ALL_ = [w for b in tl['beats'] for w in b['words']]; k_ = next(n for n, w in enumerate(ALL_) if (w['raw'].strip('.,!?').lower() == beat[1:].lower() if beat[0] == '@' else w is [b for b in tl['beats'] if b['id'] == beat][0]['words'][0])); at = (ALL_[k_ - 1]['end'] + ALL_[k_]['start']) / 2
    x, sr = sf.read(p + '.voice.wav'); info = sf.info(p + '.voice.wav'); k = int(at * sr); f = int(.004 * sr); x = x.copy(); x[k - f:k] = (x[k - f:k].T * np.linspace(1, 0, f)).T; x[k:k + f] = (x[k:k + f].T * np.linspace(0, 1, f)).T; sf.write(p + '.voice.wav', np.concatenate([x[:k], np.zeros((int(d * sr),) + x.shape[1:]), x[k:]]), sr, subtype=info.subtype)
    def sh(o):
        for q in ('start', 'end', 't', 'at'):
            if isinstance(o.get(q), (int, float)) and o[q] > at: o[q] = round(o[q] + d, 3)
    for b in tl['beats']:
        sh(b); [sh(w) for w in b['words']]
    tl['cues'] = {c: round(t + d, 3) if t > at else t for c, t in tl['cues'].items()}; tl['duration'] = round(tl['duration'] + d, 3); tl['frames'] = int(round(tl['duration'] * tl['fps'])) + 1 if tl['frames'] > round((tl['duration'] - d) * tl['fps']) else int(round(tl['duration'] * tl['fps'])); json.dump(tl, open(p + '.timeline.json', 'w'), indent=1, ensure_ascii=False); print(f'{d} s of silence in front of {beat}, now {tl["duration"]} s')
src = open(os.path.join(KIT, 'qa3.py')).read().split('\n'); out = []
for l in src:
    if l.startswith('dur = float('): out.append("dur = tl['duration']; top = sc.get('max_length') or 38; check(14 <= dur <= top, f'length {dur:.1f} s (14–{top})')"); continue
    if l.startswith('for kind, f in ('): l = "for kind, f in (('voice alone', p + '.voice.wav'),):"
    out.append(l)
    if l.startswith("check(not late"): break
sys.argv = ['qa3.py', name, script]; exec(compile('\n'.join(out).replace('os.path.abspath(__file__)', repr(KIT + '/qa3.py')), 'voicecheck', 'exec')); print('VOICE:', 'PASS' if all(res) else 'FAIL')
