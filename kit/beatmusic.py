"""Music + timeline for beat-game reels (Spielpause). No voice: the music IS the clock.
usage: python3 beatmusic.py SCRIPT.json OUT_PREFIX     → OUT_PREFIX.music.wav + OUT_PREFIX.timeline.json

Script: {"bpm": 122, "key": 45, "sections": [{"id", "bars", "parts": [...], "lit": "none|left|right|switch|both", "text", "sub",
         "countdown": true, "reveal": "hidden"}]}
parts: pad, drums, drums_soft, hats (hats only), bass, bass_soft, switch (2 beats drums / 2 beats bass), lead, riser
The groove should run from the first frame: every section keeps some drums/bass/hats going.
Everything is generated here (no third-party audio).
"""
import sys, json
import numpy as np
from scipy.io import wavfile
sys.path.insert(0, __import__('os').path.dirname(__file__))
from sound import SR, t_, env_ad, lp, hp, bp, note, add, clap, hat, tick, riser, impact, rng

def kick():
    t = t_(0.5); f = 46 + 150 * np.exp(-t * 34)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(len(t), 0.001, 0.22)
    click = hp(rng.standard_normal(len(t)), 3000) * env_ad(len(t), 0.0005, 0.004) * 0.5
    return np.tanh((body + click) * 1.6) * 0.85
def snare():
    n = rng.standard_normal(int(0.3 * SR)); t = np.arange(len(n)) / SR
    tone = np.sin(2 * np.pi * 190 * t) * env_ad(len(n), 0.001, 0.06) * 0.4
    x = bp(n, 1200, 6000) * env_ad(len(n), 0.001, 0.11) * 0.55 + tone
    c = clap(); x[:len(c)] += c * 0.6
    return x
def rbass(m, d):           # rolling house bass: detuned saws + sub, plucky filter
    t = t_(d); f = note(m)
    saw = sum(2 * ((t * f * (1 + dt)) % 1) - 1 for dt in (-0.006, 0, 0.006)) / 3
    sub = np.sin(2 * np.pi * f / 2 * t)
    env = env_ad(len(t), 0.004, d * 0.5)
    x = lp(saw * env, 300 + 1600 * float(env.max())) * 0.8 + sub * env * 0.7
    return np.tanh(x * 1.4) * 0.42
def stab(ms, d):           # supersaw chord stab for the drop
    t = t_(d); x = np.zeros_like(t)
    for m in ms:
        for dt in (-0.12, -0.05, 0, 0.05, 0.12):
            x += 2 * ((t * note(m + dt)) % 1) - 1
    x = lp(x / (len(ms) * 5), 3800) * env_ad(len(t), 0.003, d * 0.55)
    return x * 0.33
def pad(ms, d):
    t = t_(d); x = np.zeros_like(t)
    for m in ms:
        for dt in (-0.1, 0, 0.1):
            x += 2 * ((t * note(m + dt)) % 1) - 1
    x = lp(x / (len(ms) * 3), 1300)
    a = np.clip(np.minimum(t / 0.35, (d - t) / 0.35), 0, 1)
    return x * a * 0.14
def crash():
    n = rng.standard_normal(int(1.6 * SR))
    return hp(n, 5000) * env_ad(len(n), 0.001, 0.5) * 0.25

PROG = [(0, [0, 3, 7]), (-4, [0, 4, 7]), (3, [0, 4, 7]), (-2, [0, 4, 7])]

def build(sc):
    bpm = float(sc.get('bpm', 122)); key = int(sc.get('key', 45)); beat = 60 / bpm; bar = 4 * beat
    secs = sc['sections']; total = sum(s['bars'] for s in secs) * bar + 0.6
    mus = np.zeros(int(total * SR) + SR)
    ev = {'drum': [], 'bass': [], 'tick': [], 'kick': []}
    lit = []            # [t0, t1, side]
    out_secs = []; t0 = 0.0; bar_i = 0
    for s in secs:
        parts = set(s.get('parts', [])); start = t0
        for b in range(s['bars']):
            tb = t0 + b * bar; root, tri = PROG[(bar_i + b) % 4]
            chord = [key + 12 + root + i for i in tri]
            if 'pad' in parts: add(mus, pad(chord + [chord[0] + 12], bar + 0.3), tb)
            for q in range(4):
                tq = tb + q * beat
                side = None
                if 'switch' in parts: side = 'left' if (q // 2) % 2 == 0 else 'right'
                drums_on = 'drums' in parts or 'drums_soft' in parts or side == 'left'
                bass_on = 'bass' in parts or 'bass_soft' in parts or side == 'right'
                soft = 'drums_soft' in parts and 'drums' not in parts and side != 'left'
                bsoft = 'bass_soft' in parts and 'bass' not in parts and side != 'right'
                if 'hats' in parts and not drums_on:
                    add(mus, hat() * 0.8, tq + beat / 2); add(mus, hat() * 0.5, tq + beat / 4 * 3); add(mus, hat() * 0.35, tq)
                if drums_on:
                    add(mus, kick() * (0.55 if soft else 1), tq); ev['kick'].append(tq); ev['drum'].append(tq)
                    if q in (1, 3): add(mus, snare() * (0.5 if soft else 1), tq); ev['drum'].append(tq)
                    add(mus, hat(), tq + beat / 2); add(mus, hat() * 0.6, tq + beat / 4 * 3)
                if bass_on:
                    for e in range(2):        # rolling 8ths: root on the beat, octave on the offbeat
                        te = tq + e * beat / 2
                        m = key - 12 + root + (12 if e == 1 else 0)
                        add(mus, rbass(m, beat * 0.45) * (0.5 if bsoft else 1), te); ev['bass'].append(te)
                if 'lead' in parts and q in (0, 2):
                    add(mus, stab(chord + [chord[0] + 12], beat * 0.9), tq)
                if side: lit.append([tq, tq + beat, side])
            if 'drop' in s and b == 0: add(mus, crash(), tb); add(mus, impact() * 0.6, tb)
            if 'riser' in parts: add(mus, riser(bar) * 1.2, tb)
        if s.get('tick_last'):      # ticks on the last n beats of the section (end of a timer)
            for q in range(int(s['tick_last'])):
                tq = t0 + s['bars'] * bar - (int(s['tick_last']) - q) * beat; add(mus, tick() * 1.6, tq); ev['tick'].append(tq)
        if s.get('countdown'):
            for q in range(3):
                tq = t0 + q * beat; add(mus, tick() * 1.6, tq); ev['tick'].append(tq)
        L = s.get('lit', 'none')
        if L not in ('switch',): lit.append([t0, t0 + s['bars'] * bar, L])
        t0 += s['bars'] * bar; bar_i += s['bars']
        out_secs.append({**s, 'start': round(start, 3), 'end': round(t0, 3)})
    mus = mus[:int(total * SR)]
    fade = int(0.4 * SR); mus[-fade:] *= np.linspace(1, 0, fade)
    pk = np.max(np.abs(mus)) or 1
    st = np.stack([mus / pk * 0.89] * 2, axis=1)
    return st, {'fps': 30, 'bpm': bpm, 'duration': round(total, 3), 'frames': int(np.ceil(total * 30)),
                'sections': out_secs, 'events': ev, 'lit': lit}

if __name__ == '__main__':
    sc = json.load(open(sys.argv[1])); pre = sys.argv[2]
    st, tl = build(sc)
    wavfile.write(pre + '.music.wav', SR, (st * 32767).astype(np.int16))
    json.dump(tl, open(pre + '.timeline.json', 'w'), indent=1)
    print(f"{tl['duration']:.2f}s  {len(tl['sections'])} sections  bpm {tl['bpm']:.0f}")
