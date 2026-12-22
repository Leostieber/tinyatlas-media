"""Listens to a recording with an open speech recogniser (NVIDIA Parakeet, runs offline) and compares it with the script.
usage: python3 listen.py NAME [voice|mix]    → every word that is not understood, and how far each caption is off its spoken word"""
import difflib, json, os, re, subprocess, sys
import numpy as np
KIT = os.path.dirname(os.path.abspath(__file__)); M = os.path.join(KIT, 'tts', 'asr') + '/'
UNIT = dict(zip('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(), range(20))); TENS = dict(zip('twenty thirty forty fifty sixty seventy eighty ninety'.split(), range(20, 100, 10)))
isnum = lambda w: bool(re.fullmatch(r'[\d.,%]+(st|nd|rd|th)?', w)) or w in UNIT or w in TENS or w in ('hundred', 'thousand', 'million', 'billion', 'percent', 'point')
norm = lambda w: re.sub(r"[^a-z0-9.,%]", '', w.lower()).strip('.,')
def recogniser():
    import sherpa_onnx
    if not os.path.exists(M + 'tokens.txt'): sys.exit('speech recogniser missing – run kit/setup_voice.sh')
    return sherpa_onnx.OfflineRecognizer.from_transducer(encoder=M + 'encoder.int8.onnx', decoder=M + 'decoder.int8.onnx', joiner=M + 'joiner.int8.onnx', tokens=M + 'tokens.txt', num_threads=2, model_type='nemo_transducer')
def hear(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout; r = recogniser(); s = r.create_stream(); s.accept_waveform(16000, np.frombuffer(raw, np.float32)); r.decode_stream(s); out = []
    for tok, ts in zip(s.result.tokens, s.result.timestamps):
        if tok[:1] in ' ▁' or not out: out.append([tok.strip(' ▁'), ts])
        else: out[-1][0] += tok
    return out, s.result.text
def compare(tl, heard):
    ref = [(w['raw'], w['start']) for b in tl['beats'] for w in b['words'] if not w.get('cd')]; A = ['#' if isnum(norm(w)) else norm(w) for w, _ in ref]; B = ['#' if isnum(norm(w)) else norm(w) for w, _ in heard]
    # runs of number words count as one ("fourteen hundred" = "1400")
    def squash(xs): keep = [i for i, x in enumerate(xs) if x != '#' or i == 0 or xs[i - 1] != '#']; return [xs[i] for i in keep], keep
    a, ia = squash(A); b, ib = squash(B); sm = difflib.SequenceMatcher(None, a, b, autojunk=False); ok, off = set(), []
    for i, j, n in sm.get_matching_blocks():
        for q in range(n): ok.add(i + q); off.append((ref[ia[i + q]][0], heard[ib[j + q]][1] - ref[ia[i + q]][1]))
    missed = [ref[ia[i]][0] for i in range(len(a)) if i not in ok]; med = float(np.median([d for _, d in off])) if off else 0
    return len(ok) / max(1, len(a)), missed, [(w, round(d - med, 2)) for w, d in off]
if __name__ == '__main__':
    name = sys.argv[1]; mode = sys.argv[2] if len(sys.argv) > 2 else 'voice'; p = os.path.join(KIT, 'out', name); tl = json.load(open(p + '.timeline.json'))
    heard, txt = hear(p + ('.voice.wav' if mode == 'voice' else '.mp4')); share, missed, off = compare(tl, heard); print('heard:', txt); print(f'understood {share:.0%}', '· not understood as written:', ', '.join(missed) if missed else 'nothing'); late = [x for x in off if abs(x[1]) > .2]; print('caption timing:', 'all words within 0.2 s' if not late else late)
