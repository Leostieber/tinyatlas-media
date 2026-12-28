"""Narration v3 (Leo, 28 Dec 2026: "redet oft in einer Wurst dahin, macht unsmoothe Aufzählungen"). Every sentence is its own thought: spoken on its own, checked by the
speech recogniser (the best of several takes is kept), followed by a real pause. Word times come from the recogniser and are snapped to the sound.
  python3 narrate3.py SCRIPT.json OUT_PREFIX        script: "narration": 3, "voice": "super:7" | "pocket:bm_lewis" | "kokoro:bm_george", "speed": 0.95,
  "depth": 0.9 (deeper voice with a bigger chest, 1 = unchanged), "warm": 3 (dB of body around 130 Hz),
  No artificial roughness: the old "rough" effect sounded like a strange noise behind the voice (Leo, 28 Dec 2026). A rougher character must come from another voice, never from an effect.
  Tags of the voice model like <laugh> may stand in "say"; they are never shown.
  "pause": {"sentence": 0.5}, "lead_in", "tail"; beat: "pause_after": 0.8. {cue} in front of a word as in narrate2. Write whole sentences with linking words ("First", "Then", "Next", "And last")."""
import difflib, json, os, re, sys
import numpy as np, soundfile as sf
from narrate import caption_form, norm, ortho_words
from narrate2 import clean, cue_words
import listen
KIT = os.path.dirname(os.path.abspath(__file__)); W = r'(?<=[.!?…>])\s+(?!<)(?=[A-Z{"“])'
def engine(spec, speed):
    import sherpa_onnx as so; kind, _, who = spec.partition(':')
    if kind == 'super':
        d = KIT + '/tts/super/'; t = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=2, supertonic=so.OfflineTtsSupertonicModelConfig(duration_predictor=d + 'duration_predictor.int8.onnx', text_encoder=d + 'text_encoder.int8.onnx', vector_estimator=d + 'vector_estimator.int8.onnx', vocoder=d + 'vocoder.int8.onnx', tts_json=d + 'tts.json', unicode_indexer=d + 'unicode_indexer.bin', voice_style=d + 'voice.bin'))))
        def f(text, k, m=1): g = so.GenerationConfig(); g.sid = int(who); g.num_steps = 24; g.speed = speed * m * (1, .97, 1.03, .94, 1.0, .98)[k % 6]; g.extra = {'lang': 'en'}; a = t.generate(text, g); return np.array(a.samples, np.float32), a.sample_rate
        return f
    from kokoro_onnx import Kokoro; ko = Kokoro(KIT + '/tts/kokoro.onnx', KIT + '/tts/voices.bin')
    if kind == 'kokoro': return lambda text, k, m=1: ko.create(re.sub(r'\s*<[a-z]+>', '', text), voice=who, speed=speed * m * (1, .97, 1.03, .95, .99, 1.01)[k % 6], lang='en-us')      # Kokoro has no laugh tag: write "Ha ha ha! <laugh>", it is spoken as a laugh
    d = KIT + '/tts/pocket/'; t = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=2, pocket=so.OfflineTtsPocketModelConfig(lm_flow=d + 'lm_flow.onnx', lm_main=d + 'lm_main.onnx', encoder=d + 'encoder.onnx', decoder=d + 'decoder.onnx', text_conditioner=d + 'text_conditioner.onnx', vocab_json=d + 'vocab.json', token_scores_json=d + 'token_scores.json'))))
    ref, rs = ko.create("Listen to me, my friend. I have stood on this hill for a very long time, and I have seen many tired people walk by. Today, we are going to change that. Slowly, and with a smile.", voice=who, speed=.92, lang='en-us')      # synthetic reference, no real person
    def f(text, k, m=1): g = so.GenerationConfig(); g.reference_audio = ref.astype(np.float32); g.reference_sample_rate = rs; g.num_steps = 8; g.extra = {'max_reference_audio_len': '12', 'seed': str(11 + k * 7), 'temperature': '0.7'}; a = t.generate(text, g); return np.array(a.samples, np.float32), a.sample_rate
    return f
def env(x, sr, h=.005): n = int(h * sr); m = len(x) // n; return np.sqrt(np.mean(x[:m * n].reshape(m, n) ** 2, 1) + 1e-12)
def trim(x, sr): e = env(x, sr); t = np.where(e > .035 * np.percentile(e, 98))[0]; a, b = max(0, t[0] * .005 - .03), t[-1] * .005 + .09; y = x[int(a * sr):int(b * sr)].copy(); f = int(.012 * sr); y[:f] *= np.linspace(0, 1, f); y[-f * 2:] *= np.linspace(1, 0, f * 2); return y
def words(x, sr, text, rec):
    ref = ortho_words(text); s = rec.create_stream(); import scipy.signal as ss; pad = np.zeros(int(.35 * 16000), np.float32); y = ss.resample_poly(x, 16000, sr).astype(np.float32); s.accept_waveform(16000, np.concatenate([pad, y, pad])); rec.decode_stream(s); h = []
    for tok, ts in zip(s.result.tokens, s.result.timestamps):
        if tok[:1] in ' ▁' or not h: h.append([tok.strip(' ▁'), ts - .35])
        else: h[-1][0] += tok
    num = lambda w: '#' if listen.isnum(listen.norm(w)) else listen.norm(w); A, B = [num(w) for w in ref], [num(w) for w, _ in h]; sm = difflib.SequenceMatcher(None, A, B, autojunk=False); st = [None] * len(ref); hit = 0
    for i, j, n in sm.get_matching_blocks():
        for q in range(n): st[i + q] = h[j + q][1]; hit += 1
    miss = [ref[i] for i in range(len(ref)) if st[i] is None and A[i] != '#']; e = env(x, sr); on = np.where(e > .05 * np.percentile(e, 98))[0]; t0, t1 = on[0] * .005, on[-1] * .005
    shift = .05; out = [None if v is None else v - shift for v in st]; out[0] = t0
    L = [len(re.sub(r'\W', '', w)) + 1.5 for w in ref]; i = 0
    while i < len(out):                           # words without a time (numbers, misheard) share the gap by their length
        if out[i] is None:
            j = i
            while j < len(out) and out[j] is None: j += 1
            a, b = out[i - 1], out[j] if j < len(out) else t1; tot = sum(L[i - 1:j]); acc = L[i - 1]
            for q in range(i, j): out[q] = a + (b - a) * acc / tot; acc += L[q]
            i = j
        i += 1
    for i in range(1, len(out)):                  # snap to the quietest moment close by
        c = int(out[i] / .005); lo, hi = max(int(out[i - 1] / .005) + 8, c - 14), min(len(e) - 2, c + 10)
        if hi > lo: k = lo + int(np.argmin(e[lo:hi])); out[i] = k * .005 + .01
        if re.search(r'[,;:]$', ref[i - 1]): z = e[max(0, c - 30):c + 24] > .06 * np.percentile(e, 98); r = max(0, c - 30); q = [n for n in range(1, len(z)) if z[n] and not z[n - 1]]; out[i] = (r + q[-1]) * .005 if q else out[i]
    ends = [min(out[i + 1], t1) if i + 1 < len(out) else t1 for i in range(len(out))]; return ref, out, ends, miss
def deepen(x, k):      # k < 1: longer vocal tract and lower pitch at once (slower tape); the pace loop asks the model to speak faster in return, so nothing sounds slowed down
    if k >= .999: return x
    from scipy.signal import resample_poly; return resample_poly(np.asarray(x, np.float64), 1000, int(round(1000 * k))).astype(np.float32)
def warmer(x, sr, g):      # more chest, less box, a little presence so that it stays clear on a phone
    if not g: return x
    from scipy.signal import lfilter
    def peak(x, f0, g, Q): A = 10 ** (g / 40); w = 2 * np.pi * f0 / sr; al = np.sin(w) / 2 / Q; a = 1 + al / A; return lfilter([(1 + al * A) / a, -2 * np.cos(w) / a, (1 - al * A) / a], [1, -2 * np.cos(w) / a, (1 - al / A) / a], x)
    return peak(peak(peak(np.asarray(x, np.float64), 130, g, .8), 420, -g * .35, 1.0), 3200, g * .5, .9).astype(np.float32)
def tidy(x, sr, cut=14):      # takes the faint hiss of the voice model out of the gaps and between the harmonics (up to `cut` dB), nothing is added
    from scipy.signal import stft, istft; from scipy.ndimage import uniform_filter
    n = 1024
    if len(x) < 3 * n: return x
    f, t, Z = stft(x, sr, nperseg=n, noverlap=n * 3 // 4); P = np.abs(Z) ** 2; e = P.sum(0); q = e <= np.percentile(e, 12); nz = uniform_filter(P, (3, 3))[:, q].mean(1) + 1e-14
    g = np.clip((10 * np.log10(uniform_filter(P, (3, 3)) / nz[:, None] + 1e-9) - 3) / 9, 0, 1); g = uniform_filter(10 ** (-cut * (1 - g) / 20), (5, 3)); _, y = istft(Z * g, sr, nperseg=n, noverlap=n * 3 // 4); y = y[:len(x)]
    return np.pad(y, (0, len(x) - len(y))).astype(np.float32)
def quality(x, sr):           # how clean and pleasant the voice sounds (DNSMOS, 1–5: speech, background, overall); None when the package is missing
    try: from speechmos import dnsmos
    except Exception: return None
    from scipy.signal import resample_poly
    y = resample_poly(np.asarray(x, np.float64), 16000, sr); y = y / (np.max(np.abs(y)) + 1e-9) * .7; y = np.tile(y, int(np.ceil(16000 * 9.1 / len(y)))) if len(y) < 16000 * 9.1 else y
    r = dnsmos.run(y.astype(np.float32), sr=16000); return float(r['sig_mos']), float(r['bak_mos']), float(r['ovrl_mos'])
def syllables(text): return sum(max(1, len(re.findall(r'[aeiouy]+', re.sub(r'(?<=[a-z]{2})e\b', '', w), re.I))) for w in re.findall(r"[A-Za-z']+", text))
def main():
    sc = json.load(open(sys.argv[1])); prefix = sys.argv[2]; eng = {}; voice_of = lambda v: eng.setdefault(v, engine(v, float(sc.get('speed', .95)))); raw = voice_of(sc['voice']); K = float(sc.get('depth', 1)); say = lambda text, *a: (lambda r: (warmer(deepen(r[0], K), r[1], float(sc.get('warm', 0)) if raw is eng[sc['voice']] else 0), r[1]))(raw(text, *a)); rec = listen.recogniser(); P = float((sc.get('pause') or {}).get('sentence', .5)); t = float(sc.get('lead_in', .12)); tail = float(sc.get('tail', 1)); parts = []; W_ = []; sr = None; rep = []
    for b in sc['beats']:
        S = re.split(W, b['say'].strip()); raw = voice_of(b.get('voice', sc['voice']))      # another person speaks in this beat: "voice": "kokoro:af_sarah"
        for si, s in enumerate(S):
            tts = clean(s); text = re.sub(r'\s*<[a-z]+>', '', tts).strip(); best = None; pace = float(b.get('pace', sc.get('pace', 4.2))); m = 1.0      # pace: syllables per second, the same calm speed for every sentence
            for _ in range(0 if '<' in tts else 3):      # a laugh has its own tempo
                x, sr = say(tts, 0, m); d = len(trim(np.asarray(x, np.float32), sr)) / sr - .12 - .16 * len(re.findall(r'[,;:]', text)); v = syllables(text) / max(.2, d); q = pace * (.86 if syllables(text) <= 3 else 1) / v
                if abs(q - 1) < .06: break
                m = float(np.clip(m * q, .62, 1.5))
            laugh = '<' in tts; good = 0
            for k in range(int(sc.get('takes', 6)) + 4 * laugh):      # of the takes that are understood the cleanest one is kept; a laugh is chosen by its sound first
                x, sr = say(tts, k, m); x = tidy(trim(np.asarray(x, np.float32), sr), sr); ref, st, en, miss = words(x, sr, text, rec); q = quality(x, sr); score = len(miss) * (.4 if laugh else 10) - (q[2] + .5 * q[1] if q else -abs(k) * .1)
                if best is None or score < best[0]: best = (score, x, ref, st, en, miss)
                good += not miss
                if not laugh and good >= (3 if q else 1): break
            _, x, ref, st, en, miss = best; x = x / np.sqrt(np.mean(x[np.abs(x) > .02 * np.max(np.abs(x))] ** 2)) * .12
            if not parts: parts.append(np.zeros(int(t * sr), np.float32))
            for w, a, e in zip(ref, st, en): W_.append({'w': w, 's': t + a, 'e': t + e, 'beat': b['id']})
            parts.append(x); t += len(x) / sr; g = float(b['pause_after']) if si == len(S) - 1 and b.get('pause_after') is not None else P; parts.append(np.zeros(int(g * sr), np.float32)); t += int(g * sr) / sr; rep.append((text, len(x) / sr, miss))
    last = W_[-1]['e']; dur = last + tail; x = np.concatenate(parts); n = int(dur * sr); x = np.concatenate([x, np.zeros(max(0, n - len(x)), np.float32)])[:n]; sf.write(prefix + '.voice.wav', x / np.max(np.abs(x)) * .9, sr, subtype='PCM_16')
    cues, B = {}, []; vow = re.compile(r'[aeiouy]+', re.I)
    for b in sc['beats']:
        ws = [w for w in W_ if w['beat'] == b['id']]; em = [b['emph']] if isinstance(b.get('emph'), str) else b.get('emph', []); em = {norm(q) for e in em for q in e.split()}
        for c, i in cue_words(re.sub(r'<[a-z]+>\s*', '', b['say'])):
            if c in cues: sys.exit(f'cue {{{c}}} is used twice')
            cues[c] = round(ws[min(i, len(ws) - 1)]['s'], 3)
        wl = [{'w': caption_form(w['w']), 'raw': w['w'], 'start': round(w['s'], 3), 'end': round(w['e'], 3), 'emph': norm(w['w']) in em} for w in ws]; o = {**b, 'say': re.sub(r'\s*<[a-z]+>', '', clean(b['say'])), 'start': wl[0]['start'], 'end': wl[-1]['end'], 'words': wl}; B.append(o); cues[b['id']] = cues.get(b['id'], o['start'])
    sent = []
    for text, d, miss in rep: n = len(ortho_words(text)); syl = syllables(text); sent.append({'text': text, 'syl_per_s': round(syl / d, 2), 'words_per_s': round(n / d, 2), 'words': n})
    json.dump({'fps': 30, 'duration': round(dur, 3), 'frames': int(np.ceil(dur * 30)), 'voice': sc['voice'], 'speed': sc.get('speed'), 'narration': 3, 'cues': cues, 'beats': B, 'stats': {'words': len(W_), 'speech_seconds': round(sum(r[1] for r in rep), 2), 'words_per_second': round(len(W_) / (last - W_[0]['s']), 2), 'first_word_at': round(W_[0]['s'], 3), 'sentences': sent, 'alignment_fallback_beats': []}}, open(prefix + '.timeline.json', 'w'), ensure_ascii=False, indent=1)
    print(f'duration {dur:.1f}s  words {len(W_)}  overall {len(W_) / (last - W_[0]["s"]):.2f} words/s')
    for s, (text, d, miss) in zip(sent, rep): print(f"   {s['syl_per_s']:.1f} syl/s  {text}" + (f'   ← not understood: {", ".join(miss)}' if miss else ''))
    print('  cues:', ', '.join(f'{k}={v:.2f}' for k, v in cues.items()))
if __name__ == '__main__': main()
