#!/bin/bash
# Final mix for voice-first reels: picture + narration + ducked music (with a drop at the first reveal) + sound design.
# usage: kit/finish.sh NAME SCRIPT_JSON      (needs out/NAME_main.mp4, out/NAME.voice.wav, out/NAME.timeline.json)
set -e
KIT="$(cd "$(dirname "$0")" && pwd)"; OUT="$KIT/out"; name=$1; script="$(cd "$(dirname "$2")" && pwd)/$(basename "$2")"
cd "$OUT"
python3 "$KIT/sound.py" --timeline "$name.timeline.json" --script "$script" --music "$name.music.wav" --sfx "$name.sfx.wav"
ffmpeg -y -loglevel error -i "${name}_main.mp4" -i "$name.voice.wav" -i "$name.music.wav" -i "$name.sfx.wav" -filter_complex \
 "[1:a]aresample=48000,aformat=channel_layouts=stereo,highpass=f=70,equalizer=f=3200:t=q:w=1.2:g=2.5,acompressor=threshold=-20dB:ratio=3:attack=4:release=80,asplit=2[v][sc];\
  [2:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.6[m];\
  [m][sc]sidechaincompress=threshold=0.02:ratio=10:attack=12:release=260[md];\
  [3:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.85[fx];\
  [md][fx][v]amix=inputs=3:weights='1 1 1.8':normalize=0,acompressor=threshold=-18dB:ratio=2.5:attack=5:release=120,loudnorm=I=-14:TP=-1.5:LRA=9,alimiter=limit=0.84:level=false[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$name.part.mp4"
mv "$name.part.mp4" "$name.mp4"
echo "$OUT/$name.mp4"
