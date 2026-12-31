#!/bin/bash
# Final mix for the 3D reels: warm close voice in front, music breathes under it (slow, gentle ducking), effects below the voice.
set -e
KIT="$(cd "$(dirname "$0")" && pwd)"; name=$1; script="$(cd "$(dirname "$2")" && pwd)/$(basename "$2")"; cd "$KIT/out"
MG=$(python3 -c "import json,sys; print(round(0.36 * float((json.load(open(sys.argv[1])).get('music') or {}).get('gain', 1)), 3))" "$script")      # "music": {"gain": 1.5} = louder under the voice
LIM=$(python3 -c "import json,sys; print(.62 if (json.load(open(sys.argv[1])).get('music') or {}).get('style') else .79)" "$script")      # the hard techno kick overshoots in the AAC file, so its limiter sits lower
python3 "$KIT/sound3.py" "$name.timeline.json" "$script" "$name.music.wav" "$name.sfx.wav"
for try in 1 2 3 4 5 6 7 8; do      # (small steps: a single click of the coder once pulled the whole reel down to -17.7 LUFS) the AAC coder overshoots on hard kicks: measure the finished file and lower the limiter until the true peak is safe
ffmpeg -y -loglevel error -i "${name}_main.mp4" -i "$name.voice.wav" -i "$name.music.wav" -i "$name.sfx.wav" -filter_complex \
"[1:a]aresample=48000,aformat=channel_layouts=stereo,highpass=f=75,equalizer=f=190:t=q:w=0.9:g=1.5,equalizer=f=3400:t=q:w=1.1:g=2,equalizer=f=7200:t=q:w=2:g=-1.5,acompressor=threshold=-21dB:ratio=2.4:attack=9:release=140:makeup=1.6,asplit=3[v][s1][s2];\
[2:a]aresample=48000,volume=$MG[m];[m][s1]sidechaincompress=threshold=0.03:ratio=3.2:attack=60:release=620[md];\
[3:a]aresample=48000,volume=0.50[f];[f][s2]sidechaincompress=threshold=0.05:ratio=2.2:attack=8:release=220[fd];\
[md][fd][v]amix=inputs=3:weights='1 1 1.7':normalize=0,loudnorm=I=-14:TP=-1.6:LRA=11,aresample=192000,alimiter=limit=$LIM:level=false:attack=2:release=40,aresample=48000[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart "$name.part.mp4"
PK=$(ffmpeg -nostats -i "$name.part.mp4" -map 0:a -af ebur128=peak=true -f null - 2>&1 | grep -oP "Peak:\s+\K-?[\d.]+" | tail -1); if python3 -c "import sys; sys.exit(0 if float(sys.argv[1]) <= -1.0 else 1)" "$PK"; then break; fi; LIM=$(python3 -c "import sys; L = float(sys.argv[1]); print(round(max(L * .92, L * 10 ** ((-1.25 - float(sys.argv[2])) / 20)), 3))" "$LIM" "$PK"); done
mv "$name.part.mp4" "$name.mp4"; echo "$KIT/out/$name.mp4"
