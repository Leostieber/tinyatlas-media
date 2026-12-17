#!/bin/bash
# Beat-game reels (no voice): music + timeline → stills or full render with mix.
# usage: kit/beatmake.sh SCRIPT.json stills|all
set -e
KIT="$(cd "$(dirname "$0")" && pwd)"; OUT="$KIT/out"; mkdir -p "$OUT"
script="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"; mode=${2:-stills}
name=$(python3 -c "import json,sys;print(json.load(open(sys.argv[1]))['name'])" "$script")
python3 "$KIT/beatmusic.py" "$script" "$OUT/$name"
cd "$KIT"
if [ "$mode" = stills ]; then node render.js "$script" stills; exit 0; fi
node render.js "$script" render
cd "$OUT"
ffmpeg -y -loglevel error -i "${name}_main.mp4" -i "$name.music.wav" -filter_complex \
 "[1:a]aresample=48000,aformat=channel_layouts=stereo,lowpass=f=15000,acompressor=threshold=-16dB:ratio=2.5:attack=5:release=120,loudnorm=I=-14:TP=-2:LRA=9,aresample=192000,alimiter=limit=0.63:attack=2:release=40:level=false,aresample=48000[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart "$name.part.mp4"
mv "$name.part.mp4" "$name.mp4"
python3 - "$name.mp4" <<'PY'
import subprocess, sys, json, re
f = sys.argv[1]
p = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=width,height', '-of', 'json', f], capture_output=True, text=True).stdout)
d = float(p['format']['duration']); w = p['streams'][0]['width']; h = p['streams'][0]['height']
o = subprocess.run(['ffmpeg', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1]); P = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', o)[-1])
ok = [(10 <= d <= 30, f'length {d:.1f}s'), ((w, h) == (1080, 1920), f'video {w}x{h}'), (abs(I + 14) <= 1.5, f'loudness {I} LUFS'), (P <= -1, f'true peak {P} dBFS')]
for good, msg in ok: print(('PASS  ' if good else 'FAIL  ') + msg)
print('RESULT: ' + ('PASS' if all(g for g, _ in ok) else 'FAIL'))
PY
echo "$OUT/$name.mp4"
