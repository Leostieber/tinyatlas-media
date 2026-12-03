"""Generate a timed English voiceover with the open-weight Kokoro TTS model (Apache-2.0).
usage: python3 voice.py lines.json out.wav total_seconds [voice] [speed]
lines.json: [[start_seconds, "text"], ...] – each line starts at its time; it is sped up slightly if it would overlap the next one.
"""
import sys, json
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

lines = json.load(open(sys.argv[1])); out = sys.argv[2]; total = float(sys.argv[3])
voice = sys.argv[4] if len(sys.argv) > 4 else 'am_michael'
base_speed = float(sys.argv[5]) if len(sys.argv) > 5 else 1.08
import os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tts')
k = Kokoro(os.path.join(D, 'kokoro.onnx'), os.path.join(D, 'voices.bin'))
SR = 24000
buf = np.zeros(int(total * SR) + SR, dtype=np.float32)
for i, (t0, text) in enumerate(lines):
    limit = (lines[i + 1][0] - t0 - 0.15) if i + 1 < len(lines) else (total - t0)
    speed = base_speed
    for _ in range(4):
        audio, sr = k.create(text, voice=voice, speed=speed, lang='en-us')
        dur = len(audio) / sr
        if dur <= limit or speed >= 1.18: break
        speed = min(1.18, speed * dur / limit * 1.02)
    a = int(t0 * SR); buf[a:a + len(audio)] += audio[: max(0, len(buf) - a)]
    print(f'{t0:5.2f}s  {dur:4.2f}s (limit {limit:4.2f}s, speed {speed:.2f})  {text}')
buf = buf[: int(total * SR)]
sf.write(out, buf, SR)
