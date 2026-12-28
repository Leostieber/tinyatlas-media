"""Ancient Greek battle techno for Flexus Maximus. Lyre, aulos, war drums, brass and choir (GeneralUser GS sound library, free for commercial music) over synthesised techno.
  python3 music_greek.py demo OUT.wav STYLE [bpm]          16 seconds: intro, build, drop
  from sound3.py: "music": {"style": "phalanx"|"lyra"|"aulos"|"olymp", "bpm": 130, "drop": "one", "party": "flex"}
Sections: before `drop` = calm intro under the voice, `drop` … `party` = driving but thin groove under the voice, from `party` on = everything (the dance)."""
import os, sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; KIT = os.path.dirname(os.path.abspath(__file__)); SF = os.path.join(KIT, 'sf', 'GeneralUser-GS.sf2')
rng = np.random.default_rng(3); E = 40                                        # E2 as root; scale: E F G A B C D (the Greek "Dorian" of antiquity, today called Phrygian)
T = lambda d: np.arange(int(d * SR)) / SR
def filt(x, kind, f, order=2): return sosfilt(butter(order, np.clip(np.array(f) / (SR / 2), 1e-4, .99), kind, output='sos'), x, axis=-1)
def sat(x, k): return np.tanh(x * k) / np.tanh(k)
class Bus:
    def __init__(s, dur): s.b = np.zeros((2, int((dur + 4) * SR)))
    def add(s, x, t, g=1.0, pan=0.0):
        x = np.atleast_2d(x); x = np.repeat(x, 2, 0) if len(x) == 1 else x; i = int(round(t * SR)); o = max(0, -i); i = max(0, i); n = min(x.shape[1] - o, s.b.shape[1] - i)
        if n > 0: a = (pan + 1) * np.pi / 4; s.b[0, i:i + n] += x[0, o:o + n] * g * np.cos(a) * 1.414; s.b[1, i:i + n] += x[1, o:o + n] * g * np.sin(a) * 1.414
# ---- techno
def kick(hard=1.0, f0=47, d=.42):
    t = T(d); ph = 2 * np.pi * np.cumsum(f0 + 190 * np.exp(-t / .018) + 60 * np.exp(-t / .06)) / SR; y = np.sin(ph) * np.exp(-t / (.16 + .05 * hard)); c = rng.standard_normal(len(t)) * np.exp(-t / .0025) * .35
    y = sat(y + filt(c, 'high', 1800), 1.4 + 2.6 * hard); y *= np.minimum(1, (d - t) / .03); return filt(y, 'low', 9000) * .9
def rumble(kick_times, dur, f=46):       # the kick's own low reverb, pumping between the kicks
    n = int((dur + 4) * SR); x = np.zeros(n); k = kick(.6)
    for q in kick_times: i = int(q * SR); m = min(len(k), n - i); x[i:i + m] += k[:m]
    ir = rng.standard_normal(int(.9 * SR)) * np.exp(-T(.9) / .22); y = fftconvolve(x, ir)[:n]; y = filt(filt(y, 'low', 130, 4), 'high', 38); return y / (np.max(np.abs(y)) + 1e-9)
def clap():
    t = T(.3); y = np.zeros(len(t))
    for k, a in ((0, .7), (.011, .8), (.023, 1)): i = int(k * SR); m = len(t) - i; y[i:] += rng.standard_normal(m) * np.exp(-t[:m] / (.006 if k < .02 else .075)) * a
    return filt(y, 'band', [900, 6500]) * .8
def hat(open_=False): t = T(.22 if open_ else .05); return filt(rng.standard_normal(len(t)), 'high', 7500, 4) * np.exp(-t / (.07 if open_ else .012)) * .5
def bass(m, d, cut=700, drive=2.2, det=.10):
    t = T(d + .03); f = 440 * 2 ** ((m - 69) / 12); y = sum(((t * f * 2 ** (c / 12) + p) % 1) * 2 - 1 for c, p in ((0, 0), (det, .33), (-det, .71))) / 3 + .5 * np.sin(2 * np.pi * f * t)
    lo, hi = filt(y, 'low', cut * .35, 2), filt(y, 'low', cut * 1.6, 2); w = np.exp(-t / .07); y = sat(lo * (1 - w) + hi * w, drive); return y * np.minimum(1, t / .003) * np.minimum(1, np.maximum(0, (d + .03 - t) / .03))
def acid(m, d, u, acc=1.0):   # squelchy bass line of the dance: saw through a resonant filter that closes on every note; u = 0…1 how far the filter is open
    t = T(d + .02); f = 440 * 2 ** ((m - 69) / 12); y = ((t * f) % 1) * 2 - 1; fc = (380 + 1500 * u) * (1 + 1.6 * acc * np.exp(-t / .06)); o = np.zeros(len(t)); lo = bp = 0.0; q = .16; c = 2 * np.sin(np.pi * np.minimum(fc, 7000) / SR)
    for i in range(len(t)): lo += c[i] * bp; hp = y[i] - lo - q * bp; bp += c[i] * hp; o[i] = lo
    return sat(o * .55, 2.4) * np.minimum(1, t / .002) * np.minimum(1, np.maximum(0, (d + .02 - t) / .02))
def stab(ms, d=.2):           # rave chord
    t = T(d + .25); y = sum(((t * 440 * 2 ** ((m + e - 69) / 12) + p) % 1) * 2 - 1 for m in ms for e, p in ((-.12, .1), (0, .4), (.12, .8))) / (3 * len(ms)); return filt(filt(y, 'low', 4200), 'high', 260) * np.exp(-t / d) * np.minimum(1, t / .002)
def riser(d): t = T(d); n = rng.standard_normal(len(t)); a = filt(n, 'band', [400, 2500]); b = filt(n, 'high', 3000); w = t / d; return (a * (1 - w) + b * w) * w ** 2 * .5
def boom(): t = T(2.2); return sat(np.sin(2 * np.pi * np.cumsum(38 + 90 * np.exp(-t / .05)) / SR) * np.exp(-t / .55) + filt(rng.standard_normal(len(t)), 'low', 900) * np.exp(-t / .25) * .5, 1.8)
def ir(sec, bright=5000): t = T(sec); x = rng.standard_normal((2, len(t))) * np.exp(-t / (sec / 5.5)); x = filt(filt(x, 'low', bright), 'high', 180); return x / np.sqrt(np.sum(x ** 2, 1, keepdims=True))
def verb(x, sec=2.2, mix=.3, bright=5000): h = ir(sec, bright); w = np.stack([fftconvolve(x[c], h[c])[:x.shape[1]] for c in (0, 1)]); return x + w * mix * 1.6
def echo(x, d, fb=.45, mix=.35):
    y = x.copy(); n = int(d * SR)
    for k in range(1, 6): s = np.zeros_like(x); s[:, n * k:] = x[::(-1 if k % 2 else 1), :-n * k]; y += filt(s, 'low', 5500 / k ** .5) * mix * fb ** (k - 1)
    return y
def pump(kicks, n, depth=.75, rel=.16):
    g = np.ones(n); t = T(.42); c = 1 - depth * np.exp(-(t / rel) ** 1.6)
    for q in kicks: i = int(q * SR); m = min(len(c), n - i); g[i:i + m] = np.minimum(g[i:i + m], c[:m])
    return g
# ---- played instruments: notes = [(time, midi, length, velocity 0…1, bend?)]
def play(notes, prog, dur, bank=0, drums=False, gain=1.0):
    import tinysoundfont as tsf
    s = tsf.Synth(samplerate=SR, gain=-3); i = s.sfload(SF); s.program_select(0, i, bank, prog, drums) if not drums else s.program_select(0, i, 128, prog, True); ev = []
    for t, m, d, v in notes: ev += [(t, 1, int(m), v), (t + d, 0, int(m), 0)]
    ev.sort(key=lambda e: (e[0], e[1])); out = []; pos = 0; n = int((dur + 4) * SR)
    def run(to):
        nonlocal pos
        while pos < to: k = min(4800, to - pos); out.append(np.frombuffer(s.generate(k), dtype=np.float32).reshape(-1, 2).copy()); pos += k
    for t, on, m, v in ev:
        run(min(n, max(pos, int(t * SR)))); s.noteon(0, m, int(np.clip(v, .02, 1) * 127)) if on else s.noteoff(0, m)
    run(n); x = np.concatenate(out).T.astype(np.float64)[:, :n]; return x * gain
def norm(x, peak=1.0): return x / (np.max(np.abs(x)) + 1e-9) * peak
# ---- riffs: (step in sixteenths, note, length in sixteenths)
LYRE = [[(i, n, 2) for i, n in enumerate(b)] for b in ([64, 71, 76, 71, 77, 76, 71, 72, 71, 64, 69, 71, 72, 71, 69, 67], [65, 72, 77, 72, 79, 77, 72, 74, 72, 65, 69, 72, 74, 72, 71, 69], [62, 69, 74, 69, 77, 74, 69, 71, 69, 62, 67, 69, 71, 69, 67, 65], [64, 71, 76, 71, 79, 77, 76, 74, 72, 71, 69, 71, 67, 69, 65, 64])]
ROOT = [0, 1, -2, 0]                                                          # E, F, D, E
BRASS = [[(0, 52, 3), (3, 52, 1), (4, 53, 2), (6, 52, 2), (8, 55, 3), (11, 53, 1), (12, 52, 4)], [(0, 52, 3), (3, 52, 1), (4, 53, 2), (6, 55, 2), (8, 57, 2), (10, 55, 2), (12, 53, 2), (14, 50, 2)], [(0, 52, 3), (3, 52, 1), (4, 53, 2), (6, 52, 2), (8, 59, 3), (11, 57, 1), (12, 55, 4)], [(0, 57, 2), (2, 55, 2), (4, 53, 2), (6, 55, 2), (8, 53, 2), (10, 50, 2), (12, 52, 4)]]
AULOS = [[(0, 71, 4), (4, 72, 2), (6, 71, 2), (8, 69, 2), (10, 67, 2), (12, 65, 2), (14, 67, 2)], [(0, 69, 4), (4, 67, 2), (6, 65, 2), (8, 64, 7)], [(0, 76, 4), (4, 74, 2), (6, 72, 2), (8, 71, 3), (11, 72, 1), (12, 71, 1), (13, 69, 1), (14, 67, 2)], [(0, 69, 2), (2, 71, 2), (4, 72, 1), (5, 71, 1), (6, 69, 2), (8, 71, 7)]]
CHOIR = [[52, 59, 64, 67], [53, 60, 65, 69], [55, 59, 62, 67], [52, 59, 64, 71]]
OSTI = [[64, 64, 67, 64, 65, 64, 59, 64, 64, 67, 64, 71, 69, 67, 65, 64], [65, 65, 69, 65, 67, 65, 60, 65, 65, 69, 65, 72, 71, 69, 67, 65], [67, 67, 71, 67, 69, 67, 62, 67, 67, 71, 67, 74, 72, 71, 69, 67], [64, 64, 67, 64, 65, 64, 59, 64, 71, 72, 71, 69, 67, 65, 64, 62]]
FANF = [[(0, 64, 3), (3, 64, 1), (4, 71, 6), (12, 69, 2), (14, 67, 2)], [(0, 69, 8), (8, 72, 4), (12, 71, 4)], [(0, 67, 3), (3, 67, 1), (4, 74, 6), (12, 72, 2), (14, 71, 2)], [(0, 71, 12)]]
WAR = [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 13, 14, 15]                            # gallop: long, short, short – the metre of Homer
STYLES = {'phalanx': dict(bpm=132, hard=.9), 'lyra': dict(bpm=128, hard=.35), 'aulos': dict(bpm=130, hard=.6), 'olymp': dict(bpm=136, hard=1.0)}

def music(dur, style='phalanx', bpm=None, drop=0.0, party=None):
    st = STYLES[style]; bpm = bpm or st['bpm']; beat = 60 / bpm; s16 = beat / 4; bar = beat * 4; party = dur if party is None else party
    pb = drop + np.ceil((party - drop) / beat - .05) * beat                     # the drop of the dance sits on the beat grid (same rule as the dance itself)
    off = drop % bar; bars = [off + i * bar for i in range(-1, int(dur / bar) + 2)]; first = round((drop - off) / bar); N = int((dur + 4) * SR)
    sec = lambda t: 0 if t < drop - .01 else 1 if t < pb - .01 else 2
    idx = lambda t: int(round((t - off) / bar)) - first                          # bar number counted from the drop
    pidx = lambda t: int(np.floor((t - pb) / bar + .01))
    kicks = [t0 + q * beat for t0 in bars for q in range(4) if t0 + q * beat < dur and sec(t0 + q * beat) >= 1]; kicks = [k for k in kicks if not (pb - beat * 1.05 < k < pb - .02)]
    M = Bus(dur); D = Bus(dur); B = Bus(dur); L = {k: [] for k in ('lyre', 'lyre2', 'brass', 'brass2', 'reed', 'drone', 'choir', 'str', 'tp', 'taiko', 'bd', 'tamb', 'bell', 'shout')}
    for k in kicks: D.add(kick(st['hard'] * 1.5 if sec(k) == 2 else st['hard'] * .3), k, 1.12 if sec(k) == 2 else .55)
    A = Bus(dur); ACID = [0, 0, 12, 0, 0, 1, 0, 12, 0, 0, 13, 12, 0, 3, 1, 0]      # techno layer of the dance: acid line in sixteenths, rave chords off the beat
    for t0 in bars:
        for s in range(16):
            t = t0 + s * s16
            if t < -.01 or t >= dur: continue
            z = sec(t); i = idx(t0) % 4 if z < 2 else int((pidx(t)) % 4); ps = s if z < 2 else int(round((t - pb) / s16)) % 16; r = ROOT[i]; vel = .9 if ps % 4 == 0 else .62
            # drums
            if z == 2:
                if ps % 4 == 2: D.add(hat(True), t, .8, .15)
                if ps % 2 == 1: D.add(hat(), t, .62, -.3 if ps % 4 == 1 else .3)
                pr = (t - pb) / max(.1, dur - pb); A.add(acid(E + 12 + r + ACID[ps], s16 * .85, .25 + .75 * pr, 1.3 if ps in (2, 7, 10) else .7), t, .34)
                if ps in (2, 5, 10, 13): A.add(stab([E + 24 + r, E + 31 + r, E + 36 + r, E + 39 + r]), t, .42, .25 if ps % 4 == 2 else -.25)
                if ps in (4, 12): D.add(clap(), t, .95)
                if ps in WAR: L['taiko'].append((t, 45 if ps % 4 else 40, .3, .95 if ps % 4 == 0 else .55))
            elif z == 1:
                if ps % 4 == 2: D.add(hat(True), t, .32, .15)
                if ps in (0, 6, 7, 10, 12): L['taiko'].append((t, 47 if ps % 4 else 43, .3, .42 if ps % 4 else .6))
            else:
                if ps in (0, 6, 7): L['bd'].append((t, 38, .5, .5 if ps == 0 else .28))
            # bass: gallop between the kicks
            if z and ps % 4 in (2, 3): B.add(bass(E + r - 0, s16 * .92, 900 if z == 2 else 380, 3.0 if z == 2 and st['hard'] > .5 else 1.8), t, (.62 if z == 2 else .30) * (1 if ps % 4 == 2 else .8))
            if z == 2 and ps % 4 == 0 and style != 'aulos': B.add(bass(E + r - 12, s16 * .9, 260, 1.5), t + .06, .3)
            on = lambda riff: [(n, ln) for q, n, ln in riff[i] if q == ps]
            # voices of the styles
            if style in ('lyra', 'phalanx', 'olymp', 'aulos') and (z == 0 or style == 'lyra' or (z == 1 and style != 'aulos')):
                for n, ln in on(LYRE):
                    if z == 0 and ps % 2 and style != 'lyra': continue
                    L['lyre'].append((t, n, s16 * 3, (.62 if z == 0 else .42 if z == 1 else .8) * (1.1 if ps % 4 == 0 else .85)))
                    if style == 'lyra' and z == 2: L['lyre2'].append((t, n + 12, s16 * 1.5, .6 * vel)); L['lyre2'].append((t, n, s16 * 1.5, .7 * vel))
            if style == 'phalanx':
                if z == 2 or (z == 1 and idx(t0) % 4 == 3):
                    for n, ln in on(BRASS): g = 1 if z == 2 else .2; L['brass'].append((t, n - 12, s16 * ln * .85, .95 * g)); L['brass'].append((t, n - 5, s16 * ln * .85, .7 * g)); L['brass2'].append((t, n, s16 * ln * .8, .85 * g))
                if z == 2 and ps in (4, 12): L['shout'] += [(t, n, s16 * 1.2, 1.0) for n in (40, 47, 52)]
            if style == 'aulos':
                if z == 2 or (z == 0 and idx(t0) % 2 == 1) or (z == 1 and idx(t0) % 4 == 1):
                    for n, ln in on(AULOS): L['reed'].append((t - .035, n + 1, .035, .5)); L['reed'].append((t, n, s16 * ln * .97, .95 if z == 2 else .5))
                if ps == 0: L['drone'] += [(t, 52, bar * .99, .55 if z == 2 else .35), (t, 59, bar * .99, .42 if z == 2 else .25)]
                if ps in (0, 3, 6, 10, 12, 14): L['tamb'].append((t, 54, .1, .8 if z == 2 else .35))
            if style == 'olymp':
                if ps == 0: L['choir'] += [(t, n, bar * .98, (.95 if z == 2 else .42 if z == 0 else .3)) for n in CHOIR[i]]
                if z: L['str'].append((t, OSTI[i][ps], s16 * .9, (.8 if z == 2 else .3) * (1.1 if ps % 4 == 0 else .8)))
                if z == 2:
                    for n, ln in on(FANF): L['tp'].append((t, n, s16 * ln * .92, .9))
                    if ps == 0 and i % 2 == 0: L['bell'].append((t, 52, 3, .8))
            if style == 'lyra' and ps == 0: L['choir'] += [(t, n, bar * .98, .5 if z == 2 else .22) for n in CHOIR[i][:3]]
            if style == 'lyra' and z == 2 and ps in (0, 3, 6, 10, 12, 14): L['tamb'].append((t, 54, .1, .6))
    n = N; g = pump(kicks, n, .72); g2 = pump(kicks, n, .45); G = {
        'lyre': [(46, 0, 1.0), (15, 0, .55)], 'lyre2': [(107, 0, .7), (25, 16, .5)], 'brass': [(57, 0, .9), (60, 0, .8)], 'brass2': [(61, 0, .8)], 'reed': [(111, 0, .9), (68, 0, .45)], 'drone': [(111, 0, .5), (109, 0, .2)],
        'choir': [(52, 0, 1.0), (53, 0, .4)], 'str': [(48, 0, .9)], 'tp': [(56, 0, .8), (60, 0, .6)], 'taiko': [(116, 0, 1.0), (116, 8, .5)], 'bd': [(116, 8, .9)], 'bell': [(14, 8, .7)], 'shout': [(52, 0, 1.0), (57, 0, .3)], 'tamb': []}
    lev = {'lyre': .34 if style != 'lyra' else .5, 'lyre2': .30, 'brass': .52, 'brass2': .34, 'reed': .44, 'drone': .22, 'choir': .42 if style == 'olymp' else .22, 'str': .30, 'tp': .34, 'taiko': .62, 'bd': .34, 'bell': .22, 'shout': .5, 'tamb': .26}
    for name, notes in L.items():
        if not notes: continue
        notes = [q for q in notes if q[0] >= 0]
        x = play(notes, 0, dur, drums=True) if name == 'tamb' else sum(play(notes, p, dur, b) * w for p, b, w in G[name])
        a = np.abs(x); a = a[a > np.max(a) * .01]; ref = np.percentile(a, 99) + 1e-6; x = np.clip(x / ref, -1.5, 1.5); x = np.tanh(x * .9) / .72
        if name in ('lyre', 'lyre2'): x = echo(x, beat * .75, .4, .3)
        if name in ('brass', 'brass2', 'shout'): x = sat(x, 1.6)
        x = filt(x, 'high', {'taiko': 60, 'bd': 48, 'brass': 90, 'choir': 140, 'drone': 120}.get(name, 170))
        x = verb(x, 2.6 if name in ('choir', 'reed', 'tp', 'bell', 'shout', 'lyre') else 1.6, .32 if name not in ('taiko', 'str', 'tamb') else .16)
        M.b += x * lev[name] * (g if name in ('choir', 'str', 'drone', 'brass') else g2)
    rum = rumble([k for k in kicks if sec(k) == 2], dur) if kicks else np.zeros(n); b = filt(B.b, 'high', 36) * g
    mix = M.b * .8 + verb(echo(A.b, beat * .75, .35, .22), 1.4, .14) * g2 * .8 + b * .42 + D.b * .62 + rum[None, :n] * .30 * g
    if party < dur: bl = min(bar, 2.2); X = Bus(dur); X.add(riser(bl), pb - bl, .34); X.add(boom(), pb, .5); mix += verb(X.b, 2.4, .25); [D.add(clap(), pb - beat + k * s16, .3 + .12 * k) for k in range(4)]
    if drop > 1: X = Bus(dur); X.add(boom(), drop, .28); mix += X.b
    tt = np.arange(n) / SR; lvl = np.interp(tt, [0, max(.01, drop - .02), drop, max(drop + .01, pb - .02), pb], [.62, .62, .72, .82, 1.0]); mix = mix * lvl      # the piece grows
    mix = filt(mix, 'high', 32); air = filt(mix, 'high', 5200, 1); pres = filt(mix, 'band', [1800, 5200], 1); mix = mix + air * 1.5 + pres * .55 - filt(mix, 'band', [160, 420], 1) * .22
    mix = mix[:, :int(dur * SR)]; e = np.percentile(np.abs(mix[:, int(min(pb, dur - 1) * SR):]), 99.5) + 1e-9; mix = np.tanh(mix / e * 1.05) * .92
    f = int(.5 * SR); mix[:, -f:] *= np.linspace(1, 0, f) ** .7; return mix
if __name__ == '__main__':
    from scipy.io import wavfile
    style, out = sys.argv[3], sys.argv[2]; bpm = float(sys.argv[4]) if len(sys.argv) > 4 else STYLES[style]['bpm']; bar = 240 / bpm
    x = music(bar * 9.0, style, bpm, drop=bar * 2, party=bar * 4); wavfile.write(out, SR, (x.T * 32767).astype(np.int16)); print(style, bpm, 'bpm', round(x.shape[1] / SR, 1), 's')
