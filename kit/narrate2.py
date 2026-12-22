"""Narration v2 (Leo, 22 Dec 2026: "redet manchmal zu schnell, pausiert an den falschen Stellen").

What is different from narrate.py:
  * the whole script is spoken in ONE take, so the melody runs across sentences instead of restarting at every beat
  * pauses follow the punctuation: full stop ~0.42 s, comma ~0.16 s; a gap where there is no punctuation is closed
  * nothing is cut into speech: every edit happens in the quietest spot, with a short cross-fade
  * calmer pace (speed 0.86) and a per-sentence speed check
  * word cues: write {name} in front of a word in "say" and the picture can act exactly on that word

usage: python3 narrate2.py SCRIPT.json OUT_PREFIX      (make.sh calls it when the script has "narration": 2)

script keys
  "narration": 2, "voice": "am_fenrir", "speed": 0.86, "pron": {"Word": "ipa"},
  "pause": {"sentence": 0.42, "comma": 0.16}       defaults, seconds
  "lead_in": 0.12, "tail": 1.0
beat keys
  "say": "All the water on Earth fits in {ball}this ball."      {ball} → timeline cues.ball = start of "this"
  "pause_after": 0.6       longer pause after this beat (only allowed when the beat ends a sentence)
  "countdown": {"from": 3, "every": 1.0}   spoken numbers in strict rhythm after the beat (quiz)
A beat may be only part of a sentence: the voice does not care where beats end, the picture changes on that word.
"""
import json, os, re, sys
import numpy as np
import soundfile as sf
from narrate import (SR, align, caption_form, load_model, norm, ortho_words, phon_words, resolve_voice)

CUE = re.compile(r'\{([\w-]+)\}\s*')
SENT, CLAUSE = '.!?', ',;:–—…'


def clean(say):
    return re.sub(r'\s+', ' ', CUE.sub('', say)).strip()


def cue_words(say):
    """[(cue name, index of the word it stands in front of)]"""
    out = []
    for m in CUE.finditer(say):
        out.append((m.group(1), len(ortho_words(clean(say[:m.start()]))) if say[:m.start()].strip() else 0))
    return out


def synth(k, text, voice, speed, pron):
    ph = k.tokenizer.phonemize(text, 'en-us')
    for word, ipa in (pron or {}).items():
        w = k.tokenizer.phonemize(word, 'en-us').strip(' .')
        if w and w in ph:
            ph = ph.replace(w, ipa)
        else:
            print(f'  pron: "{word}" not found in the phonemes, override ignored')
    audio, sr, spoken = k.create_timed(ph, voice=voice, speed=speed, lang='en-us', is_phonemes=True,
                                       sentence_pause=0, clause_pause=0, continuous=True, trim=False)
    assert sr == SR
    return np.asarray(audio, dtype=np.float32), spoken


def envelope(a, win=0.010):
    n = int(win * SR)
    e = np.sqrt(np.convolve(a * a, np.ones(n) / n, mode='same'))
    return e


def quiet_run(env, a, b, thr):
    """longest stretch below thr between samples a and b → (start, end) or None"""
    seg = env[a:b] < thr
    best = None; i = 0
    while i < len(seg):
        if seg[i]:
            j = i
            while j < len(seg) and seg[j]:
                j += 1
            if best is None or j - i > best[1] - best[0]:
                best = (i, j)
            i = j
        else:
            i += 1
    return None if best is None else (a + best[0], a + best[1])


def join(parts, fade=0.004):
    """Butt joints with tiny fades (all cuts lie in silence); no overlap, so the word times stay exact."""
    n = int(fade * SR); out = []
    for p in parts:
        p = p.copy()
        if len(p) > 2 * n:
            r = np.linspace(0, 1, n, dtype=np.float32); p[:n] *= r; p[-n:] *= r[::-1]
        out.append(p)
    return np.concatenate(out)


def steady_voice(k, voice, tokens=200):
    """Kokoro picks its speaking style (and with it the pace) by text length. Very short and very long texts both come out
    rushed; the style of a ~200-token text is the calmest and most even, so the whole script uses that one."""
    v = k.get_voice_style(voice) if isinstance(voice, str) else voice
    return np.repeat(v[tokens:tokens + 1], len(v), axis=0)


def main():
    script = json.load(open(sys.argv[1])); prefix = sys.argv[2]
    k = load_model()
    name = script.get('voice', 'am_fenrir'); voice = steady_voice(k, resolve_voice(k, name), int(script.get('style', 200))); speed = float(script.get('speed', 0.86))
    P = {'sentence': 0.42, 'comma': 0.16, **(script.get('pause') or {})}
    lead_in, tail = float(script.get('lead_in', 0.12)), float(script.get('tail', 1.0))
    beats = script['beats']
    for b in beats:
        if (b.get('pause_after') or b.get('countdown')) and clean(b['say'])[-1] not in SENT:
            sys.exit(f"beat {b['id']}: a pause needs a finished sentence, but it ends with \"…{clean(b['say'])[-12:]}\"")
        if b.get('gap_before') or b.get('gap_after'):
            sys.exit(f"beat {b['id']}: gap_before/gap_after belong to the old narration; use punctuation or pause_after")

    # takes: everything between two countdowns is spoken in one go
    takes = [[]]
    for b in beats:
        takes[-1].append(b)
        if b.get('countdown'):
            takes.append([])
    takes = [t for t in takes if t]

    track, words_all, t = [np.zeros(int(lead_in * SR), dtype=np.float32)], [], lead_in
    fallback = []
    for ti, take in enumerate(takes):
        text = ' '.join(clean(b['say']) for b in take)
        audio, spoken = synth(k, text, voice, speed, script.get('pron'))
        ow = ortho_words(text); al, ok = align(ow, phon_words(spoken), k)
        if not ok:
            fallback.append(take[0]['id'])
        env = envelope(audio); peak = float(np.percentile(env, 99)); thr = 0.03 * peak
        owner = [bi for bi, b in enumerate(take) for _ in ortho_words(clean(b['say']))]
        # cut points: one per word boundary, in the quietest place
        first = max(0, int((al[0][1] - 0.10) * SR)); out = []; cur = first; new = []; shift = -first / SR; edits = []
        for i in range(len(al)):
            w, s, e = al[i]
            new.append([w, s + shift, e + shift])
            if i == len(al) - 1:
                break
            s2 = al[i + 1][1]
            mark = w.rstrip('"”’)')[-1]
            kind = 'sentence' if mark in SENT else 'comma' if mark in CLAUSE else None
            last_of_beat = owner[i] != owner[i + 1]
            want = P[kind] if kind else None
            if last_of_beat and take[owner[i]].get('pause_after'):
                want = float(take[owner[i]]['pause_after'])
            a, b_ = int(max(s, e - 0.08) * SR), int(min(len(audio) / SR, s2 + 0.06) * SR)
            run = quiet_run(env, a, b_, thr)
            have = (run[1] - run[0]) / SR if run else 0.0
            if want is None:
                if have > 0.16:                      # a stop where the text has none: close it
                    cutn = int((have - 0.05) * SR); m = (run[0] + run[1]) // 2
                    out.append(audio[cur:m - cutn // 2]); cur = m + (cutn - cutn // 2); shift -= cutn / SR; edits.append(('closed', w, round(have, 2)))
                continue
            if not run or have < 0.012:              # the model ran straight through: lowest point, very short gap only for commas
                m = a + int(np.argmin(env[a:b_])); run = (m, m); have = 0.0
                if kind == 'comma':
                    continue
            m = (run[0] + run[1]) // 2; diff = want - have
            if diff > 0.02:
                out.append(audio[cur:m]); out.append(np.zeros(int(diff * SR), dtype=np.float32)); cur = m; shift += diff
            elif diff < -0.08:
                cutn = int(-diff * SR); out.append(audio[cur:m - cutn // 2]); cur = m + (cutn - cutn // 2); shift -= cutn / SR
        end = int(min(len(audio), (al[-1][2] + 0.30) * SR))
        out.append(audio[cur:end])
        seg = join([p for p in out if len(p)])
        f = int(0.02 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
        for (w, s, e), o in zip(new, owner):
            words_all.append({'w': w, 's': t + s, 'e': t + e, 'beat': take[o]['id']})
        track.append(seg); t0 = t; t += len(seg) / SR
        for ed in edits:
            print(f"  closed a stray pause of {ed[2]}s after '{ed[1]}'")
        cd = take[-1].get('countdown')
        if cd:
            cd = cd if isinstance(cd, dict) else {'from': int(cd)}
            names = ['one', 'two', 'three', 'four', 'five'][:int(cd.get('from', 3))][::-1]
            every = float(cd.get('every', 1.0)); t_num = words_all[-1]['e'] + float(cd.get('lead', 0.6))
            buf = np.zeros(int((t_num - t0 + every * len(names) + 0.2) * SR), dtype=np.float32); buf[:min(len(seg), len(buf))] = seg[:len(buf)]
            # spoken as one phrase and then cut apart in the silences: single words on their own come out with stray noises
            a2, sp2 = synth(k, 'Counting down now. ' + '. '.join(n.capitalize() for n in names) + '.', voice, 0.80, None); pw = phon_words(sp2)[-len(names):]; e2 = envelope(a2); th = 0.03 * float(np.percentile(e2, 99))
            for q, nm in enumerate(names):
                lo = int((pw[q]['start'] - 0.16) * SR); r0 = quiet_run(e2, max(0, lo), int((pw[q]['start'] + 0.04) * SR), th); n0 = r0[1] - int(0.015 * SR) if r0 else int((pw[q]['start'] - 0.03) * SR)
                hi = int((pw[q + 1]['start'] if q + 1 < len(names) else pw[q]['end'] + 0.3) * SR); r1 = quiet_run(e2, int((pw[q]['end'] - 0.10) * SR), min(len(a2), hi), th); n1 = r1[0] + int(0.03 * SR) if r1 else int((pw[q]['end'] + 0.04) * SR)
                clip = a2[max(0, n0):n1].copy(); fo = min(len(clip), int(0.03 * SR)); clip[-fo:] *= np.linspace(1, 0, fo)
                a = int((t_num - t0) * SR); clip = clip[:len(buf) - a]; buf[a:a + len(clip)] += clip
                words_all.append({'w': nm.capitalize() + '.', 's': t_num + 0.015, 'e': t_num + len(clip) / SR, 'beat': take[-1]['id'], 'cd': True})
                t_num += every
            track[-1] = buf; t = t0 + len(buf) / SR
        elif ti < len(takes) - 1:
            gap = np.zeros(int(P['sentence'] * SR), dtype=np.float32); track.append(gap); t += len(gap) / SR
    audio = np.concatenate(track); last = words_all[-1]['e']; duration = last + tail
    audio = np.concatenate([audio, np.zeros(max(0, int(duration * SR) - len(audio)) + 1, dtype=np.float32)])[:int(duration * SR)]
    fx = script.get('voice_fx') or {}
    audio = audio / (float(np.max(np.abs(audio))) or 1)
    if fx.get('drive'):
        d = float(fx['drive']); audio = (1 - d) * audio + d * np.tanh(audio * 3) / np.tanh(3)
    sf.write(prefix + '.voice.wav', audio / float(np.max(np.abs(audio))) * 0.9, SR, subtype='PCM_16')

    # --- timeline
    cues, beats_out = {}, []
    for b in beats:
        ws = [w for w in words_all if w['beat'] == b['id']]; emph = {norm(x) for x in ([b['emph']] if isinstance(b.get('emph'), str) else b.get('emph', []))}
        emph = {norm(p) for e in ([b['emph']] if isinstance(b.get('emph'), str) else b.get('emph', [])) for p in e.split()} | emph
        for c, i in cue_words(b['say']):
            if c in cues:
                sys.exit(f'cue {{{c}}} is used twice')
            cues[c] = round(ws[min(i, len(ws) - 1)]['s'], 3)
        wl = [{'w': caption_form(w['w']), 'raw': w['w'], 'start': round(w['s'], 3), 'end': round(w['e'], 3), 'emph': norm(w['w']) in emph,
               **({'cd': True} if w.get('cd') else {})} for w in ws]
        o = {**b, 'say': clean(b['say']), 'start': wl[0]['start'], 'end': wl[-1]['end'], 'words': wl}; beats_out.append(o)
        cues[b['id']] = cues.get(b['id'], o['start'])
    tl = {'fps': 30, 'duration': round(duration, 3), 'frames': int(np.ceil(duration * 30)), 'voice': name, 'speed': speed, 'narration': 2,
          'cues': cues, 'beats': beats_out}

    # --- report: speed per sentence, pauses
    flat = [w for w in words_all if not w.get('cd')]; sents, cur = [], []
    for w in flat:
        cur.append(w)
        if w['w'].rstrip('"”’)')[-1] in SENT:
            sents.append(cur); cur = []
    if cur:
        sents.append(cur)
    vowels = set('aeiouæɑɒɔəɚɛɜɪʊʌᵻ'); rep = []
    for s in sents:
        d = s[-1]['e'] - s[0]['s']; txt = ' '.join(w['w'] for w in s)
        ph = k.tokenizer.phonemize(txt, 'en-us'); syl = len(re.findall('[' + ''.join(vowels) + 'AIOWY]+', re.sub('[ˈˌː]', '', ph)))
        rep.append({'text': txt, 'syl_per_s': round(syl / d, 2), 'words_per_s': round(len(s) / d, 2), 'words': len(s)})
    talk = sum(s[-1]['e'] - s[0]['s'] for s in sents)
    tl['stats'] = {'words': len(flat), 'speech_seconds': round(talk, 2), 'words_per_second': round(len(flat) / max(.1, last - flat[0]['s']), 2),
                   'first_word_at': round(flat[0]['s'], 3), 'sentences': rep, 'alignment_fallback_beats': fallback}
    json.dump(tl, open(prefix + '.timeline.json', 'w'), ensure_ascii=False, indent=1)
    print(f"duration {duration:.1f}s  words {len(flat)}  overall {tl['stats']['words_per_second']} words/s (target 2.1–2.7)")
    for r in rep:
        flag = '  ← too fast, shorten' if r['syl_per_s'] > 5.3 else '  ← long sentence, split it' if r['words'] > 16 else ''
        print(f"  {r['syl_per_s']:4.1f} syl/s  {r['text']}{flag}")
    print('  cues: ' + ', '.join(f'{c}={v:.2f}' for c, v in cues.items()))


if __name__ == '__main__':
    main()
