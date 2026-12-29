"""Sound for the 3D reels (narration v2): calm cinematic bed + effects that sit exactly on the picture. Everything is synthesised.
usage: python3 sound3.py TIMELINE SCRIPT MUSIC_OUT SFX_OUT
script: "music": {"bpm": 92, "key": 50, "mood": "wonder"|"deep"|"playful", "drop": "here"}      drop = cue where the full arrangement starts
        "sfx": [{"at": "dot", "fx": "drip", "gain": 1.0}, …]       fx: drip, bubble, whoosh, swell, boom, tick, pop, chime, drain, rise, step, shatter
Camera moves ("shot" keys) get a soft whoosh by themselves, big numbers and measures a small tick."""
import json, re, sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR = 44100; rng = np.random.default_rng(11)
T = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def flt(x, f, kind='low', o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(t / a, 1) * np.exp(-np.maximum(t - a, 0) / d)
def add(buf, x, at, pan=0.0, g=1.0):
    i = int(at * SR); s = max(0, -i); i = max(0, i); n = min(len(x) - s, buf.shape[1] - i)
    if n > 0: l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); buf[0, i:i + n] += x[s:s + n] * l * g * 1.4; buf[1, i:i + n] += x[s:s + n] * r * g * 1.4
def verb(x, d=2.4, mix=.3, bright=4200):
    n = int(d * SR); out = []
    for c in range(2):
        ir = flt(np.random.default_rng(5 + c).standard_normal(n), bright) * np.exp(-np.arange(n) / SR * 6.9 / d); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum()); out.append(fftconvolve(x[c], ir)[:x.shape[1]])
    return x * (1 - mix * .4) + np.stack(out) * mix

def piano(m, v=1.0):
    t = T(2.6); f = hz(m); x = sum(np.sin(2 * np.pi * f * k * np.sqrt(1 + .0004 * k * k) * t) * np.exp(-t * (1.3 + .9 * k)) / k ** 1.5 for k in range(1, 7)); return flt(x * np.minimum(t / .006, 1), 2600) * .22 * v
def pad(ms, d):
    t = T(d); x = np.zeros((2, len(t)))
    for i, m in enumerate(ms):
        for c, det in ((0, -.07), (1, .07), (0, .03), (1, -.03)): x[c] += 2 * ((t * hz(m + det) + rng.random()) % 1) - 1
    lfo = .5 + .5 * np.sin(2 * np.pi * t / d - 1.2); y = np.stack([flt(q, 520) * (1 - lfo) + flt(q, 1300) * lfo for q in x]); return y * np.clip(np.minimum(t / 1.1, (d - t) / 1.1), 0, 1) * .05
def sub(m, d): t = T(d); return np.sin(2 * np.pi * hz(m) * t) * np.minimum(t / .03, 1) * np.clip((d - t) / .25, 0, 1) * .30
def thump(): t = T(.5); return np.sin(2 * np.pi * np.cumsum(44 + 70 * np.exp(-t * 38)) / SR) * env(len(t), .003, .13) * .55
def shaker(v=1.0): n = int(.09 * SR); return flt(rng.standard_normal(n), [5200, 11000], 'band') * env(n, .012, .022) * .10 * v
def snap(): n = int(.2 * SR); return flt(rng.standard_normal(n), [1100, 3800], 'band') * env(n, .001, .045) * .22
def mallet(m, v=1.0): t = T(1.1); f = hz(m); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 14)) * env(len(t), .003, .22) * .16 * v

MOODS = {   # chords as semitones above the key; every mood has its own instruments
    'wonder': [[0, 7, 12, 16], [-5, 7, 11, 14], [-3, 4, 12, 16], [-7, 5, 9, 12]],
    'deep': [[0, 7, 12, 15], [-4, 8, 12, 15], [-7, 5, 8, 12], [-2, 5, 10, 14]],
    'playful': [[0, 7, 12, 16], [-3, 4, 9, 12], [5, 9, 12, 17], [-5, 7, 11, 14]]}
def music(dur, bpm, key, mood, drop, party=None):
    beat = 60 / bpm; bar = beat * 4; buf = np.zeros((2, int((dur + 3) * SR))); dry = np.zeros_like(buf); off = (drop % bar) if drop else 0.0
    i = -1
    while off + i * bar < dur:
        t0 = off + i * bar; ch = [key + c for c in MOODS[mood][i % 4]]; full = drop is None or t0 >= drop - .01; near = drop is not None and drop - bar - .01 <= t0 < drop - .01
        p = pad([c + 12 for c in ch[1:]] + [ch[0] + 12], bar + 1.4); 
        for c in (0, 1): k = max(0, int((t0 - .5) * SR)); s = max(0, -int((t0 - .5) * SR)); n = min(p.shape[1] - s, buf.shape[1] - k); buf[c, k:k + n] += p[c, s:s + n] * (1.0 if full else .8)
        if full: add(dry, sub(ch[0] - 12, bar * .92), t0)
        arp = [0, 2, 3, 1, 2, 3, 1, 3]
        for s in range(8):
            ts = t0 + s * beat / 2
            if mood == 'playful':
                if full or s % 2 == 0: add(buf, mallet(ch[arp[s]] + 24, .9 if s % 2 == 0 else .6), ts, .5 * np.sin(s * 2.1))
            elif (full and s != 7) or s % 4 == 0: add(buf, piano(ch[arp[s]] + 24, .95 if s % 4 == 0 else .55 + .1 * rng.random()), ts + rng.random() * .008, .45 * np.sin(s * 1.7))
            if full and mood != 'deep': add(dry, shaker(1 if s % 2 else .55), ts, .3)
        if full:
            for q in ((0, 2) if mood == 'wonder' else (0,) if mood == 'deep' else (0, 1, 2, 3)): add(dry, thump(), t0 + q * beat, 0, .9 if mood != 'playful' else .7)
            if mood == 'playful': add(dry, snap(), t0 + beat); add(dry, snap(), t0 + 3 * beat)
        if party is not None:                   # dance at the end: claps, off-beat hats and a bouncing bass
            for q in range(4):
                tq = t0 + q * beat
                if tq < party - .02: continue
                add(dry, shaker(1.0), tq + beat / 2, .35, 1.5); add(dry, thump(), tq, 0, .55)
                if q % 2: add(dry, snap(), tq, -.2, 1.5); add(dry, snap(), tq + .012, .25, 1.2)
                add(dry, sub(ch[0] - 12 + (0, 12, 7, 12)[q], beat * .42), tq + beat / 2, 0, .9); add(buf, mallet(ch[(3, 2, 3, 1)[q]] + 36, .8), tq + beat * .75, .4)
        i += 1
    x = verb(buf, 3.0 if mood != 'playful' else 1.6, .42 if mood != 'playful' else .22) + dry; x = x[:, :int(dur * SR)]
    f = int(.7 * SR); x[:, -f:] *= np.linspace(1, 0, f) ** .7; return x

def fx(name):
    if name == 'drip': t = T(.35); return np.sin(2 * np.pi * np.cumsum(520 + 900 * np.minimum(t / .05, 1) ** 2) / SR) * env(len(t), .004, .055) * .8
    if name == 'bubble':
        x = np.zeros(int(.7 * SR))
        for k in range(7): t = T(.09); b = np.sin(2 * np.pi * np.cumsum(300 + 160 * k + 900 * t / .09) / SR) * env(len(t), .01, .03); i = int((.07 * k + .03 * rng.random()) * SR); x[i:i + len(b)] += b * .35
        return x
    if name in ('whoosh', 'swell', 'drain'):
        d = {'whoosh': .9, 'swell': 1.6, 'drain': 2.4}[name]; n = rng.standard_normal(int(d * SR)); t = np.arange(len(n)) / SR / d; y = np.zeros_like(n); lo, hi = (180, 1500) if name != 'drain' else (900, 220)
        for a, b in ((0, 1), (1, 0)): w = t if a == 0 else 1 - t; fc = lo + (hi - lo) * a; y += flt(n, [fc * .6, fc * 1.7], 'band') * w ** .7 if a else flt(n, [lo * .6, lo * 1.7], 'band') * (1 - t) ** .7
        shape = np.sin(np.pi * t ** (.8 if name != 'swell' else 1.8)) ** 2; return y * shape * .55
    if name == 'boom': t = T(2.0); return (np.sin(2 * np.pi * np.cumsum(34 + 50 * np.exp(-t * 9)) / SR) * env(len(t), .006, .55) + flt(rng.standard_normal(len(t)), 260) * env(len(t), .004, .22) * .5) * .95
    if name == 'tick': t = T(.05); return np.sin(2 * np.pi * 2100 * t) * env(len(t), .0008, .008) * .35
    if name == 'pop': t = T(.12); return np.sin(2 * np.pi * np.cumsum(320 + 420 * t / .12) / SR) * env(len(t), .003, .03) * .5
    if name == 'step': t = T(.10); return (np.sin(2 * np.pi * np.cumsum(170 - 500 * t) / SR) * env(len(t), .002, .025) + flt(rng.standard_normal(len(t)), 1500) * env(len(t), .001, .01) * .3) * .6
    if name == 'shatter': t = T(1.3); n = flt(rng.standard_normal(len(t)), [2500, 9000], 'band') * env(len(t), .001, .06) * .9; return n + sum(np.sin(2 * np.pi * f * np.maximum(0, t - d)) * (t >= d) * np.exp(-np.maximum(0, t - d) / .07) * .10 for f, d in zip(rng.uniform(2600, 7200, 26), np.sort(rng.exponential(.16, 26))))      # glass on marble
    if name == 'chime': t = T(1.8); return sum(np.sin(2 * np.pi * hz(m) * t) * env(len(t), .004 + k * .03, .5) for k, m in enumerate((84, 88, 91, 96))) * .10
    if name == 'rise': t = T(1.4); return flt(rng.standard_normal(len(t)), [500, 5000], 'band') * (t / 1.4) ** 2.5 * .4
    raise SystemExit(f'unknown sound effect: {name}')

def main():
    tl, sc = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])); dur = tl['duration']; cues = tl['cues']
    def when(x):
        if isinstance(x, (int, float)): return float(x)
        m = re.match(r'^([\w-]+?)(\.end)?\s*([+-]\s*[\d.]+)?$', x); off = float(m[3].replace(' ', '')) if m[3] else 0
        if m[1] == 'end': return dur + off
        return (next(b['end'] for b in tl['beats'] if b['id'] == m[1]) if m[2] else 0.0 if m[1] == 'start' else cues[m[1]]) + off
    mu = sc.get('music', {}); drop = when(mu['drop']) if mu.get('drop') else next((b['start'] for b in tl['beats'] if b.get('reveal')), None)
    if mu.get('style'):                        # Greek battle techno for Flexus Maximus
        import music_greek; music_greek.SR = SR; m = music_greek.music(dur, mu['style'], float(mu['bpm']) if mu.get('bpm') else None, drop or 0.0, when(mu['party']) if mu.get('party') else None)[:, :int(dur * SR)]
    else: m = music(dur, float(mu.get('bpm', 92)), int(mu.get('key', 50)), mu.get('mood', 'wonder'), drop, when(mu['party']) if mu.get('party') else None)
    f = np.zeros((2, int((dur + 3) * SR))); n = 0; ev = []
    for q in sc.get('keys', []):
        if 'shot' in q['set'] and q.get('sound', True) and q.get('dur', .9) <= 2.4:
            d = q.get('dur', .9); t0 = when(q['hit']) - d if 'hit' in q else when(q['at']); ev.append(('whoosh', t0 + d * .5 - .42, .55, 0))
    for k in sc.get('marks', []):
        if k.get('sound', True): ev.append(('tick' if k['type'] == 'measure' else 'pop', when(k['at']), .55, 0))
    for b in tl['beats']:                      # quiz countdown ticks; flat-map reels (engine.js) describe their picture in `show`
        for w in b['words']:
            if w.get('cd'): ev.append(('tick', w['start'], 1.0, 0))
        sh = b.get('show') or {} if not sc.get('keys') else {}
        if sh.get('camera') or sh.get('move') or (sh.get('quiz') or {}).get('reveal'): ev.append(('whoosh', b['start'] - .3, .6, 0))
        if b.get('reveal'): ev += [('boom', b['start'], .6, 0), ('chime', b['start'] + .05, .6, 0)]
        if sh.get('big') or sh.get('counter') or sh.get('follow'): ev.append(('pop', b['start'] + .05, .6, 0))
    if sc.get('follow'): ev.append(('pop', when(sc['follow']['at']), .6, 0))
    if drop: ev += [('rise', drop - 1.4, .5, 0), ('boom', drop, .75, 0)]
    for b in sc['beats']:                      # chest muscles that bounce in the dance get a pop each
        D = (b.get('show') or {}).get('dance')
        if D and drop is not None and 'pecs' in D['moves']:
            bt = 60 / float(mu.get('bpm', 92)); n0 = int(np.ceil((when(D['go']) - drop) / bt - .05)); per = D.get('beats', 4); m0 = D['moves'].index('pecs') * per
            for q in range(per * 2 + 2):
                at = drop + (n0 + m0 + q / 2) * bt
                if at < dur - .6: ev.append(('pop', at, .8, -.5 if q % 2 == 0 else .5))
    for e in sc.get('sfx', []): ev.append((e['fx'], when(e['at']), e.get('gain', 1.0), e.get('pan', 0)))
    said = [(w['start'], w['end']) for b in tl['beats'] for w in b['words']] if sc.get('narration') == 3 else []; NOISE = {'whoosh': .9, 'swell': 1.6, 'drain': 2.4, 'rise': 1.4}
    for name, at, g, pan in ev:                # wind and hiss effects never lie under spoken words: there they sound like a fault in the recording
        if name in NOISE and sum(max(0, min(e, at + NOISE[name]) - max(s, at)) for s, e in said) > .12: g *= .2
        add(f, fx(name), at, pan, g); n += 1
    f = verb(f, 1.8, .28)[:, :int(dur * SR)]
    for arr, out, tgt in ((m, sys.argv[3], .8), (f, sys.argv[4], .8)):
        arr = arr / max(np.max(np.abs(arr)), 1e-6) * tgt; wavfile.write(out, SR, (arr.T * 32767).astype(np.int16))
    print(f'music {mu.get("mood", "wonder")}, {n} effects')
if __name__ == '__main__': main()
