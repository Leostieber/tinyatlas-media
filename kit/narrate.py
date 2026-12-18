"""Voice-first narration for Tiny Atlas reels.

Turns a beat script into ONE continuous voice track (no dead air) plus a timeline with the exact
start/end of every beat and every word. The animation is then cut to this timeline.

usage: python3 narrate.py <script.json> <out_prefix>
  writes <out_prefix>.voice.wav and <out_prefix>.timeline.json and prints a pacing report.

script.json
{
  "voice": "am_fenrir", "speed": 1.05,          # Leo's choice (2026-12-03): am_fenrir
  "lead_in": 0.06,                              # silence before the first word (keep < 0.1)
  "gap": 0.10,                                  # pause between beats (default)
  "tail": 0.9,                                  # seconds of picture after the last word
  "pron": {"Yunnan": "jˌuːnˈæn"},               # optional IPA overrides for words the model stresses wrongly
  "flow": true,                                 # speak consecutive beats in ONE take (natural prosody, no restarts);
                                                #   a beat with gap_before or "break": true starts a new take
  "voice_fx": {"drive": 0.3},                   # optional: gentle saturation = a slightly raspy, warmer voice
                                                # voice may be a blend: "am_fenrir*0.65+am_michael*0.35"
  "beats": [
    {"id": "hook",   "say": "Greenland is lying to you.", "emph": ["lying"]},
    {"id": "reveal", "say": "Africa is fourteen times bigger.", "gap_before": 0.35, "emph": ["fourteen"]},
    ...                                         # any other keys (show, sfx, reveal, move, …) are copied to the timeline
  ]
}
"""
import json, re, sys, os
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

SR = 24000
PUNCT = set('.,!?;:—–…"“”()¡¿-')
HERE = os.path.dirname(os.path.abspath(__file__))


def load_model():
    k = Kokoro(os.path.join(HERE, 'tts', 'kokoro.onnx'), os.path.join(HERE, 'tts', 'voices.bin'))
    if not k.has_timings:
        sys.exit('voice model has no timings – run kit/setup_voice.sh')
    return k


def phon_words(spoken):
    """Group phoneme timings into words (split on spaces), ignoring pure punctuation groups."""
    groups, cur = [], []
    for t in spoken:
        if t.phoneme == ' ':
            if cur:
                groups.append(cur); cur = []
        else:
            cur.append(t)
    if cur:
        groups.append(cur)
    out = []
    for g in groups:
        core = [x for x in g if x.phoneme not in PUNCT]
        if core:
            out.append({'ph': ''.join(x.phoneme for x in core), 'start': float(core[0].start), 'end': float(core[-1].end)})
    return out


def ortho_words(text):
    return [w for w in re.split(r'\s+', text.strip()) if re.search(r'[\w\d]', w)]


def caption_form(w):
    w = w.strip('"“”()')
    w = re.sub(r'[.,;:]+$', '', w)          # keep ? and ! for punch
    return w.upper()


def norm(w):
    return re.sub(r'[^\w\d×%]', '', w.lower())


STRESS = set('ˈˌː')


def plen(ph):
    return max(1, len([c for c in ph if c not in STRESS and c not in PUNCT and c != ' ']))


def align(ow, pw, k):
    """Map orthographic words to phoneme-word timings.

    The phonemizer merges small words ("for a" -> one group) and sometimes joins hyphenated words, so the two
    lists can differ in length. A small dynamic programme matches 1-3 written words to one phoneme group (or one
    word to two groups) by expected phoneme length; merged groups are split in time by those lengths."""
    if len(ow) == len(pw):
        return [(w, p['start'], p['end']) for w, p in zip(ow, pw)], True
    E = [plen(k.tokenizer.phonemize(re.sub(r"[^\w'’-]", '', w) or w, 'en-us')) for w in ow]
    P = [plen(p['ph']) for p in pw]
    n, m = len(ow), len(pw)
    INF = 1e9
    cost = [[INF] * (m + 1) for _ in range(n + 1)]; back = [[None] * (m + 1) for _ in range(n + 1)]
    cost[0][0] = 0.0
    moves = [(1, 1, 0.0), (2, 1, 0.08), (3, 1, 0.16), (1, 2, 0.12)]
    for i in range(n + 1):
        for j in range(m + 1):
            if cost[i][j] >= INF:
                continue
            for a, b, pen in moves:
                if i + a <= n and j + b <= m:
                    e = sum(E[i:i + a]); p = sum(P[j:j + b])
                    c = cost[i][j] + abs(e - p) / max(p, 1) + pen
                    if c < cost[i + a][j + b]:
                        cost[i + a][j + b] = c; back[i + a][j + b] = (a, b)
    if cost[n][m] >= INF:      # give up: proportional spacing
        t0, t1 = pw[0]['start'], pw[-1]['end']; tot = sum(E); acc = 0; res = []
        for w, l in zip(ow, E):
            s0 = t0 + (t1 - t0) * acc / tot; acc += l
            res.append((w, s0, t0 + (t1 - t0) * acc / tot - 0.02))
        return res, False
    steps = []; i, j = n, m
    while i or j:
        a, b = back[i][j]; steps.append((i - a, a, j - b, b)); i -= a; j -= b
    res = []
    for i0, a, j0, b in reversed(steps):
        s0, s1 = pw[j0]['start'], pw[j0 + b - 1]['end']
        if a == 1:
            res.append((ow[i0], s0, s1))
        else:
            tot = sum(E[i0:i0 + a]); acc = 0
            for q in range(a):
                ws = s0 + (s1 - s0) * acc / tot; acc += E[i0 + q]
                res.append((ow[i0 + q], ws, s0 + (s1 - s0) * acc / tot))
    return res, True


def resolve_voice(k, voice):
    """'am_fenrir*0.65+am_michael*0.35' → blended style vector; a plain name stays a name."""
    if '+' not in voice and '*' not in voice:
        return voice
    style = None
    for part in voice.split('+'):
        name, _, w = part.partition('*')
        v = k.get_voice_style(name.strip()) * float(w or 1)
        style = v if style is None else style + v
    return style


def synth_beat(k, text, voice, speed, pron):
    if pron:
        ph = k.tokenizer.phonemize(text, 'en-us')
        for word, ipa in pron.items():
            wph = k.tokenizer.phonemize(word, 'en-us').strip(' .')
            if wph and wph in ph:
                ph = ph.replace(wph, ipa)
        audio, sr, spoken = k.create_timed(ph, voice=voice, speed=speed, lang='en-us', is_phonemes=True,
                                           sentence_pause=0.16, clause_pause=0.06, continuous=True)
    else:
        audio, sr, spoken = k.create_timed(text, voice=voice, speed=speed, lang='en-us',
                                           sentence_pause=0.16, clause_pause=0.06, continuous=True)
    assert sr == SR
    return np.asarray(audio, dtype=np.float32), spoken


def tail_end(audio, t_end, peak):
    """Let the last word ring out: extend until the signal falls below 2 % of peak (max +0.25 s)."""
    i0 = int(t_end * SR); i1 = min(len(audio), i0 + int(0.25 * SR))
    seg = np.abs(audio[i0:i1])
    loud = np.where(seg > 0.02 * peak)[0]
    return (i0 + (loud[-1] if len(loud) else 0)) / SR + 0.03


def main():
    script = json.load(open(sys.argv[1])); prefix = sys.argv[2]
    k = load_model()
    voice_name = script.get('voice', 'am_fenrir'); voice = resolve_voice(k, voice_name); speed = float(script.get('speed', 1.05))
    lead_in = float(script.get('lead_in', 0.06)); gap = float(script.get('gap', 0.10)); tail = float(script.get('tail', 0.9))
    max_inner_gap = float(script.get('max_inner_gap', 0.24))
    pron = script.get('pron', {})
    pieces, beats_out, t = [], [], lead_in
    mismatches = []
    flow = bool(script.get('flow'))
    takes = []                                  # consecutive beats spoken in one take (flow) – or one beat per take
    for b in script['beats']:
        if not takes or not flow or b.get('gap_before') or b.get('break') or b.get('countdown') or takes[-1][-1].get('countdown'):
            takes.append([b])
        else:
            takes[-1].append(b)
    for take in takes:
        b = take[0]
        text = ' '.join(x['say'].strip() for x in take)
        audio, spoken = synth_beat(k, text, voice, float(b.get('speed', speed)), pron)
        pw = phon_words(spoken)
        if not pw:
            sys.exit(f'no speech for beat {b.get("id")}')
        ow = ortho_words(text)
        aligned, ok = align(ow, pw, k)
        if not ok:
            mismatches.append(b.get('id'))
        peak = float(np.max(np.abs(audio))) or 1.0
        s0 = max(0.0, aligned[0][1] - 0.03)
        s1 = min(len(audio) / SR, tail_end(audio, aligned[-1][2], peak))
        seg = audio[int(s0 * SR):int(s1 * SR)]
        words = [[w, s - s0, e - s0] for (w, s, e) in aligned]
        # compress long pauses inside the beat (model sometimes breathes too long)
        cut_at = []
        for i in range(len(words) - 1):
            g = words[i + 1][1] - words[i][2]
            if g > max_inner_gap:
                cut_at.append((words[i][2] + 0.08, g - (max_inner_gap - 0.04)))
        for at, amount in sorted(cut_at, reverse=True):
            a = int(at * SR); n = int(amount * SR)
            seg = np.concatenate([seg[:a], seg[a + n:]])
            for wd in words:
                if wd[1] >= at:
                    wd[1] -= amount; wd[2] -= amount
        cd = b.get('countdown')
        if cd:
            # metronomic countdown: each number synthesised on its own and placed exactly `every` seconds apart,
            # so the thinking time is the countdown itself (no rushed numbers, no odd silence after "one")
            cd = cd if isinstance(cd, dict) else {'from': int(cd)}
            names = ['one', 'two', 'three', 'four', 'five'][:int(cd.get('from', 3))][::-1]
            every = float(cd.get('every', 1.0)); lead = float(cd.get('lead', 0.45))
            t_num = words[-1][2] + lead
            for name in names:
                a2, sp2 = synth_beat(k, name.capitalize() + '.', voice, float(cd.get('speed', 0.95)), {})
                pw2 = phon_words(sp2)
                n0 = max(0.0, pw2[0]['start'] - 0.02); n1 = tail_end(a2, pw2[-1]['end'], float(np.max(np.abs(a2))) or 1.0)
                clip = a2[int(n0 * SR):int(n1 * SR)]
                need = int((t_num + len(clip) / SR + 0.05) * SR)
                if need > len(seg):
                    seg = np.concatenate([seg, np.zeros(need - len(seg), dtype=np.float32)])
                a = int(t_num * SR); seg[a:a + len(clip)] += clip
                words.append([name.capitalize() + '.', t_num + (pw2[0]['start'] - n0), t_num + (pw2[-1]['end'] - n0), True])
                t_num += every
        t += float(b.get('gap_before', 0.0))
        start = t
        pieces.append((start, seg))
        k0 = 0
        for bb in take:                         # split the take's words back onto its beats
            n = len(ortho_words(bb['say'])) if len(take) > 1 else len(words)
            mine = words[k0:k0 + n] if len(take) > 1 else words
            k0 += n
            emph = {norm(e) for e in bb.get('emph', [])}
            wl = [{'w': caption_form(wd[0]), 'raw': wd[0], 'start': round(start + wd[1], 3), 'end': round(start + wd[2], 3),
                   'emph': norm(wd[0]) in emph, **({'cd': True} if len(wd) > 3 else {})} for wd in mine]
            speech_end = start + mine[-1][2]
            bo = {kk: vv for kk, vv in bb.items() if kk not in ('say',)}
            bo.update({'say': bb['say'].strip(), 'start': round(wl[0]['start'], 3), 'end': round(speech_end, 3), 'words': wl})
            beats_out.append(bo)
        b = take[-1]
        t = speech_end + float(b.get('gap_after', gap))
    duration = beats_out[-1]['end'] + tail
    track = np.zeros(int((duration + 0.5) * SR), dtype=np.float32)
    for st, seg in pieces:
        a = int(st * SR); track[a:a + len(seg)] += seg[:max(0, len(track) - a)]
    track = track[:int(duration * SR)]
    pk = float(np.max(np.abs(track))) or 1.0
    track = track / pk
    fx = script.get('voice_fx') or {}
    if fx.get('drive'):                         # soft saturation: adds grit/harmonics without audible clipping
        d = float(fx['drive']); g = 3.0
        track = (1 - d) * track + d * np.tanh(track * g) / np.tanh(g)
    track = track / (float(np.max(np.abs(track))) or 1.0) * 0.9
    sf.write(prefix + '.voice.wav', track, SR, subtype='PCM_16')
    allw = [w for b in beats_out for w in b['words']]
    gaps = [(allw[i + 1]['start'] - allw[i]['end'], allw[i]['raw'], allw[i + 1]['raw'], allw[i + 1]['start']) for i in range(len(allw) - 1)]
    fps = 30
    tl = {'fps': fps, 'duration': round(duration, 3), 'frames': int(np.ceil(duration * fps)), 'voice': voice_name,
          'speed': speed, 'beats': beats_out,
          'stats': {'words': len(allw), 'speech_seconds': round(beats_out[-1]['end'] - beats_out[0]['start'], 2),
                    'words_per_second': round(len(allw) / max(0.1, beats_out[-1]['end'] - beats_out[0]['start']), 2),
                    'max_gap': round(max([g[0] for g in gaps] or [0]), 3), 'first_word_at': beats_out[0]['start'],
                    'alignment_fallback_beats': mismatches}}
    json.dump(tl, open(prefix + '.timeline.json', 'w'), ensure_ascii=False, indent=1)
    # report
    print(f"duration {duration:.2f}s  speech {tl['stats']['speech_seconds']}s  words {len(allw)}  "
          f"{tl['stats']['words_per_second']} words/s  first word at {beats_out[0]['start']:.2f}s")
    for b in beats_out:
        print(f"  {b['id']:<10} {b['start']:6.2f}–{b['end']:6.2f}s  {b['say']}")
    cdstart = {w['start'] for w in allw if w.get('cd')}
    gaps = [g for g in gaps if g[3] not in cdstart] if gaps and len(gaps[0]) > 3 else gaps
    long = [g for g in gaps if g[0] > 0.3]
    for g in long:
        print(f"  pause {g[0]:.2f}s between '{g[1]}' and '{g[2]}'")
    if mismatches:
        print('  word timing approximated in beats:', ', '.join(map(str, mismatches)), '(spell numbers out, avoid hyphens)')


if __name__ == '__main__':
    main()
