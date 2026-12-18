"""Procedural soundtrack + sound effects for map reels (no third-party audio).
usage: python3 sound.py out.wav duration_s '[["whoosh",0.0],["pop",2.6],...]' [bpm] [key]
"""
import sys, json
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 44100
rng = np.random.default_rng(7)

def t_(d): return np.arange(int(d * SR)) / SR
def env_ad(n, a=0.005, d=0.2):
    t = np.arange(n) / SR
    e = np.minimum(t / max(a, 1e-4), 1.0) * np.exp(-np.maximum(t - a, 0) / d)
    return e
def lp(x, fc, order=2):
    return sosfilt(butter(order, fc, 'low', fs=SR, output='sos'), x)
def hp(x, fc, order=2):
    return sosfilt(butter(order, fc, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)
def note(m): return 440.0 * 2 ** ((m - 69) / 12)

def add(buf, x, at):
    i = int(at * SR)
    if i >= len(buf): return
    n = min(len(x), len(buf) - i)
    buf[i:i + n] += x[:n]

# ---------- instruments ----------
def kick():
    t = t_(0.45); f = 50 + 110 * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env_ad(len(t), 0.002, 0.16) * 0.9
def clap():
    n = rng.standard_normal(int(0.25 * SR))
    x = bp(n, 900, 3500) * env_ad(len(n), 0.002, 0.07)
    return x * 0.5
def hat(open_=False):
    n = rng.standard_normal(int((0.25 if open_ else 0.06) * SR))
    return hp(n, 7000) * env_ad(len(n), 0.001, 0.09 if open_ else 0.018) * 0.22
def bass(m, d):
    t = t_(d); f = note(m)
    x = np.sign(np.sin(2 * np.pi * f * t)) * 0.4 + np.sin(2 * np.pi * f * t)
    x = lp(x, 420) * env_ad(len(t), 0.01, d * 0.6)
    return x * 0.35
def pad(ms, d):
    t = t_(d); x = np.zeros_like(t)
    for m in ms:
        for det in (-0.08, 0.0, 0.08):
            f = note(m + det)
            x += 2 * (t * f % 1) - 1  # saw
    x = lp(x / (len(ms) * 3), 1600)
    a = np.minimum(t / 0.4, 1) * np.minimum((d - t) / 0.4, 1)
    return x * np.clip(a, 0, 1) * 0.16
def pluck(m, d=0.35):
    t = t_(d); f = note(m)
    x = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
    return x * env_ad(len(t), 0.003, 0.12) * 0.12

# ---------- sfx ----------
def whoosh(d=0.6, rise=True):
    n = rng.standard_normal(int(d * SR)); t = np.arange(len(n)) / SR
    out = np.zeros_like(n); seg = 512
    for i in range(0, len(n), seg):
        p = i / len(n); fc = 300 + (5000 if rise else -0) * (p if rise else 1 - p)
        fc = max(200, fc)
        out[i:i + seg] = bp(n[i:i + seg] if i == 0 else n[i:i + seg], fc * 0.7, min(fc * 1.4, 18000))
    shape = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    return out * shape * 0.35
def pop():
    t = t_(0.12); f = 900 * np.exp(-t * 25) + 300
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env_ad(len(t), 0.001, 0.03) * 0.35
def tick():
    t = t_(0.08)
    return np.sin(2 * np.pi * 1800 * t) * env_ad(len(t), 0.0005, 0.012) * 0.5
def ding():
    t = t_(1.2); x = np.zeros_like(t)
    for m, a in ((84, 1), (91, 0.5), (96, 0.25)):
        x += a * np.sin(2 * np.pi * note(m) * t)
    return x * env_ad(len(t), 0.002, 0.35) * 0.22
def hit():
    k = kick(); n = rng.standard_normal(int(0.6 * SR))
    tail = lp(n, 2500) * env_ad(len(n), 0.002, 0.18) * 0.25
    out = np.zeros(int(0.8 * SR)); out[:len(k)] += k * 1.1; out[:len(tail)] += tail
    return out
def riser(d=1.2):
    t = t_(d); f = 200 + 1400 * (t / d) ** 2
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.5 * np.sin(2 * ph)) * (t / d) ** 1.5
    n = hp(rng.standard_normal(len(t)), 3000) * (t / d) ** 2 * 0.3
    return (x * 0.12 + n * 0.2)

def pop_soft():
    return pop() * 0.45
def whip():
    return whoosh(0.28) * 1.2
def impact():
    t = t_(1.2); f = 38 + 70 * np.exp(-t * 18)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(len(t), 0.002, 0.45)
    n = lp(rng.standard_normal(len(t)), 900) * env_ad(len(t), 0.001, 0.12) * 0.5
    return (body + n) * 0.8
def shimmer():
    t = t_(0.9); x = np.zeros_like(t)
    for m in (96, 100, 103, 108):
        x += np.sin(2 * np.pi * note(m) * t) * env_ad(len(t), 0.004 + (m - 96) * 0.002, 0.25)
    return x * 0.05

SFX = {'whoosh': lambda: whoosh(0.6), 'whoosh_long': lambda: whoosh(1.2), 'pop': pop, 'pop_soft': pop_soft, 'tick': tick,
       'ding': ding, 'hit': hit, 'riser': lambda: riser(1.2), 'whip': whip, 'impact': impact, 'shimmer': shimmer}

def music(dur, bpm=100, key=57, drums=True):
    beat = 60 / bpm; bar = 4 * beat
    buf = np.zeros(int(dur * SR) + SR)
    prog = [(0, [0, 3, 7]), (-4, [0, 4, 7]), (3, [0, 4, 7]), (-2, [0, 4, 7])]  # i - VI - III - VII
    nbars = int(np.ceil(dur / bar))
    for b in range(nbars):
        t0 = b * bar; root, tri = prog[b % 4]
        add(buf, pad([key + root + i for i in tri] + [key + root + 12], bar + 0.2), t0)
        for s in range(8):
            ts = t0 + s * beat / 2
            add(buf, hat(open_=(s == 7)), ts)
            if s in (0, 3, 4): add(buf, bass(key - 24 + root, beat * 0.9), ts)
            if s % 2 == 0: add(buf, pluck(key + 12 + root + tri[(s // 2 + b) % 3]), ts)
        for q in range(4):
            tq = t0 + q * beat
            if not drums: continue
            if b == 0 and q < 2: continue  # soft start
            if q in (0, 2): add(buf, kick(), tq)
            if q in (1, 3): add(buf, clap(), tq)
    return buf[:int(dur * SR)]

# ---------- rock (New Me): distorted power chords, bass, live-feel drums – all synthesised here ----------
def _gtr(m, d, mute=False, acc=1.0):
    """One power chord (root, fifth, octave) through a distortion stage and a guitar-cabinet filter."""
    t = t_(d); x = np.zeros_like(t)
    for iv in (0, 7, 12):
        for dt in (-0.07, 0.07):
            f = note(m + iv + dt)
            x += 2 * ((t * f + rng.random()) % 1) - 1
    env = env_ad(len(t), 0.004, 0.09 if mute else d * 0.9)
    if not mute:
        env = np.maximum(env, np.exp(-t / (d * 1.4)) * 0.85) * np.clip((d - t) / 0.03, 0, 1)
    x = np.tanh(x * env * 6.5 * acc) * 0.6
    x = hp(x, 95); x = lp(x, 1500 if mute else 4800, order=4)
    x = x + bp(x, 1400, 2600) * 0.6
    return x * (0.75 if mute else 1.0)
def _rkick():
    t = t_(0.4); f = 48 + 120 * np.exp(-t * 38)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(len(t), 0.001, 0.2)
    click = hp(rng.standard_normal(len(t)), 2500) * env_ad(len(t), 0.0005, 0.006) * 0.6
    return np.tanh((body + click) * 1.5) * 0.95
def _rsnare(v=1.0):
    n = rng.standard_normal(int(0.45 * SR)); t = np.arange(len(n)) / SR
    tone = np.sin(2 * np.pi * 185 * t) * env_ad(len(n), 0.001, 0.07) * 0.6
    noise = bp(n, 1500, 7500) * env_ad(len(n), 0.001, 0.16)
    room = lp(rng.standard_normal(len(n)), 4000) * np.exp(-t / 0.22) * 0.12
    return np.tanh((tone + noise * 0.9 + room) * 1.4) * 0.7 * v
def _crash():
    n = rng.standard_normal(int(2.2 * SR))
    return hp(n, 4500) * env_ad(len(n), 0.002, 0.9) * 0.32
def _rbass(m, d):
    t = t_(d); f = note(m)
    x = (2 * ((t * f) % 1) - 1) * 0.7 + np.sin(2 * np.pi * f * t)
    return np.tanh(lp(x, 650) * 1.6) * env_ad(len(t), 0.004, d * 0.8) * 0.42

ROCK_PROG = [0, -5, -3, -7]          # I – V – vi – IV as power chords (E5 B5 C#5 A5 with key 40)
SAD_PROG = [(0, 3), (-4, 4), (3, 4), (-2, 4)]   # i – VI – III – VII in minor: Em C G D with key 40 (root, third)

def _clean(m, d, v=1.0):
    """A soft clean-guitar / piano note: a few harmonics that die away at different speeds."""
    t = t_(d); f = note(m); x = np.zeros_like(t)
    for h, a, dec in ((1, 1.0, 1.6), (2, 0.45, 0.9), (3, 0.22, 0.5), (4, 0.12, 0.3), (5, 0.06, 0.2)):
        x += a * np.sin(2 * np.pi * f * h * t * (1 + 0.0008 * h)) * np.exp(-t / dec)
    x = x * np.minimum(t / 0.004, 1) * np.clip((d - t) / 0.05, 0, 1)
    return lp(x, 3200) * 0.16 * v

def _sad_pad(ms, d):
    t = t_(d); x = np.zeros_like(t)
    for m in ms:
        for det in (-0.06, 0.06):
            x += np.sin(2 * np.pi * note(m + det) * t) + 0.25 * np.sin(4 * np.pi * note(m + det) * t)
    a = np.minimum(t / 0.6, 1) * np.clip((d - t) / 0.5, 0, 1)
    return lp(x / (2 * len(ms)), 1100) * a * 0.12

def sad_rock(dur, bpm=128, key=40, part='full', drop_at=None):
    """Melancholic version. part='build': clean minor arpeggios over a soft pad, a heartbeat kick, a swell into the drop.
    part='full': half-time rock ballad – ringing power chords, snare on 3, the arpeggio on top, crash every two bars."""
    beat = 60 / bpm; bar = 4 * beat; e8 = beat / 2
    buf = np.zeros(int(dur * SR) + SR)
    nbars = int(np.ceil(dur / bar)) + 1
    for b in range(nbars):
        t0 = b * bar; off, third = SAD_PROG[b % 4]; r = key + off
        tri = [r + 24, r + 24 + third, r + 31]                 # the chord as a triad, an octave and a half up
        arp = [tri[0], tri[1], tri[2], tri[1] + 12, tri[2], tri[1], tri[0] + 12, tri[2]]
        for s in range(8):
            ts = t0 + s * e8
            add(buf, _clean(arp[s], beat * 2.2, 0.9 if part == 'build' else 0.75), ts)
        if part == 'build':
            add(buf, _sad_pad([r + 12, r + 12 + third, r + 19], bar + 0.4), t0)
            add(buf, _rbass(r - 12, bar * 0.95) * 0.45, t0)
            add(buf, _rkick() * 0.35, t0); add(buf, _rkick() * 0.22, t0 + beat * 0.5)   # heartbeat
        else:
            add(buf, _gtr(r, beat * 1.95, acc=1.0) * 0.85, t0)              # power chord, let it ring
            add(buf, _gtr(r, beat * 1.95, acc=0.9) * 0.7, t0 + 2 * beat)
            add(buf, _sad_pad([r + 12, r + 12 + third, r + 19], bar + 0.4) * 1.2, t0)
            for s in range(8):
                ts = t0 + s * e8
                add(buf, _rbass(r - 12, e8 * 0.95) * (1.0 if s % 2 == 0 else 0.7), ts)
                add(buf, hat() * 0.8, ts)
                if s in (0, 5): add(buf, _rkick(), ts)
                if s == 4: add(buf, _rsnare(), ts)
            if b % 2 == 0: add(buf, _crash() * 0.9, t0)
    if part == 'build' and drop_at:        # a swelling snare roll in the bar before the drop
        k = 0; ts = drop_at - bar / 2
        while ts < drop_at - 0.01:
            if ts >= 0: add(buf, _rsnare(0.15 + 0.85 * (k / 8)) * 0.6, ts)
            ts += beat / 4; k += 1
    if part == 'full':
        add(buf, _crash() * 1.2, 0.0)
    return buf[:int(dur * SR)]

def rock(dur, bpm=128, key=40, part='full', drop_at=None):
    """part='build': palm-muted chugs, kick on the quarters, a snare roll into the drop. part='full': the whole band."""
    beat = 60 / bpm; bar = 4 * beat; e8 = beat / 2
    buf = np.zeros(int(dur * SR) + SR)
    nbars = int(np.ceil(dur / bar)) + 1
    for b in range(nbars):
        t0 = b * bar; r = key + ROCK_PROG[b % 4]
        for s in range(8):
            ts = t0 + s * e8
            if part == 'build':
                add(buf, _gtr(r, e8 * 0.95, mute=True, acc=0.8 + 0.2 * (s % 2 == 0)) * 0.55, ts)
                if s % 2 == 0: add(buf, _rkick() * 0.55, ts)
                add(buf, hat() * 0.5, ts)
            else:
                add(buf, _gtr(r, e8 * 0.98, mute=(s % 4 != 0), acc=1.15 if s % 4 == 0 else 0.95) * (1.0 if s % 4 == 0 else 0.7), ts)
                add(buf, _rbass(r - 12, e8 * 0.95), ts)
                add(buf, hat(open_=(s == 7)) * 1.1, ts)
                if s in (0, 3, 4): add(buf, _rkick(), ts)
                if s in (2, 6): add(buf, _rsnare(), ts)
        if part == 'full' and b % 4 == 0: add(buf, _crash(), t0)
    if part == 'build' and drop_at:        # 16th-note snare roll, getting louder, in the bar before the drop
        k = 0; ts = drop_at - bar
        while ts < drop_at - 0.01:
            if ts >= 0: add(buf, _rsnare(0.25 + 0.75 * (k / 16)) * 0.8, ts)
            ts += beat / 4; k += 1
    if part == 'full':
        add(buf, _crash() * 1.3, 0.0)
    return buf[:int(dur * SR)]

def auto_events(tl):
    """Sound design derived from the narration timeline (beat starts, camera moves, reveals, quizzes)."""
    ev = []; beats = tl['beats']
    for i, b in enumerate(beats):
        t = b['start']; sh = b.get('show') or {}; cam = sh.get('camera') or {}; quiz = sh.get('quiz') or {}
        nxt = beats[i + 1]['start'] if i + 1 < len(beats) else tl['duration']
        if 'sfx' in b:
            for spec in b['sfx']:
                name, _, off = spec.partition('@'); ev.append([name, max(0.0, t + float(off or 0))])
        elif i == 0:
            ev.append(['impact', 0.0])
        elif cam.get('whip'):
            ev.append(['whip', max(0.0, t - 0.06)])
        elif cam or quiz.get('reveal'):
            ev.append(['whoosh', max(0.0, t - 0.12)])
        else:
            ev.append(['pop_soft', t])
        if b.get('reveal') or quiz.get('reveal'):
            ev += [['riser', max(0.0, t - 1.2)], ['hit', t], ['shimmer', t + 0.05]]
        if quiz and not quiz.get('reveal'):
            cdw = [w['start'] for w in b.get('words', []) if w.get('cd')]
            if cdw:                      # tick exactly on each spoken number
                ev += [['tick', s0] for s0 in cdw]
            else:
                k = t + 0.5
                while k < nxt - 0.2:
                    ev.append(['tick', k]); k += 0.5
        if sh.get('big') or sh.get('counter'):
            ev.append(['pop', t + 0.05])
        if sh.get('follow'):
            ev.append(['pop', t + 0.25])
    return ev

def main_timeline(args):
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument('--timeline', required=True); ap.add_argument('--script', required=True)
    ap.add_argument('--music', required=True); ap.add_argument('--sfx', required=True)
    a = ap.parse_args(args)
    tl = json.load(open(a.timeline)); sc = json.load(open(a.script))
    by_id = {b['id']: b for b in sc.get('beats', [])}
    for b in tl['beats']:                      # visuals/sfx come from the script, timing from the timeline
        sb = by_id.get(b['id'])
        if sb:
            for key in ('show', 'reveal', 'sfx'):
                if key in sb: b[key] = sb[key]
                elif key in b: del b[key]
    m = sc.get('music', {}); bpm = float(m.get('bpm', 100)); key = int(m.get('key', 57))
    dur = tl['duration']; bar = 4 * 60 / bpm
    reveals = [b['start'] for b in tl['beats'] if b.get('reveal') or ((b.get('show') or {}).get('quiz') or {}).get('reveal')]
    drop = m.get('drop_at', reveals[0] if reveals else None)
    shift = ((bar - (drop % bar)) % bar) if drop else 0.0
    rocky = m.get('style') == 'rock'
    rk = sad_rock if m.get('mood') == 'sad' else rock
    full = rk(dur + bar + 1, bpm, key, 'full') if rocky else music(dur + bar + 1, bpm, key, drums=True)
    if drop:
        if rocky:   # the full band starts exactly on the drop (its first bar starts there)
            pre = int((drop + shift) * SR)
            full = np.concatenate([np.zeros(pre), full])[:len(full)]
            build = rk(dur + bar + 1, bpm, key, 'build', drop_at=drop + shift)
        else:
            build = lp(music(dur + bar + 1, bpm, key, drums=False), 900)
        i0 = int((drop + shift) * SR); x = int(0.04 * SR)
        env = np.zeros(len(full)); env[i0:] = 1.0; env[i0 - x:i0] = np.linspace(0, 1, x)
        full = build * (1 - env) + full * env
    mus = full[int(shift * SR):int(shift * SR) + int(dur * SR)]
    fade = int(0.5 * SR); mus[-fade:] *= np.linspace(1, 0, fade)
    fx = np.zeros(int(dur * SR) + SR)
    events = auto_events(tl) + m.get('extra_events', [])
    for name, at in events:
        add(fx, SFX[name](), at)
    fx = fx[:int(dur * SR)]
    for arr, out in ((mus, a.music), (fx, a.sfx)):
        pk = np.max(np.abs(arr)) or 1.0
        st = np.stack([arr / pk * 0.89] * 2, axis=1)
        wavfile.write(out, SR, (st * 32767).astype(np.int16))
    print(f"music {bpm:.0f} bpm key {key}  drop {drop if drop is None else round(drop, 2)}  sfx events {len(events)}")

def main():
    if len(sys.argv) > 1 and sys.argv[1].startswith('--'):
        return main_timeline(sys.argv[1:])
    out, dur, events = sys.argv[1], float(sys.argv[2]), json.loads(sys.argv[3])
    bpm = float(sys.argv[4]) if len(sys.argv) > 4 else 100
    key = int(sys.argv[5]) if len(sys.argv) > 5 else 57
    m = music(dur, bpm, key) * 0.55
    fx = np.zeros_like(m)
    for name, at in events:
        add(fx, SFX[name](), at)
    mix = m + fx * 0.9
    # fade out last 0.6 s
    fade = int(0.6 * SR); mix[-fade:] *= np.linspace(1, 0, fade)
    mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.89
    st = np.stack([mix, mix], axis=1)
    wavfile.write(out, SR, (st * 32767).astype(np.int16))

if __name__ == '__main__':
    main()
