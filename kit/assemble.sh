#!/bin/bash
# Join <name>_main.mp4 + <name>_end.mp4 from kit/out, add generated music + sound effects, normalise loudness.
# usage: kit/assemble.sh NAME EVENTS_JSON_FILE [BPM] [KEY]
#   EVENTS_JSON_FILE: [["whoosh",0],["pop",2.6],["tick",3.2],["ding",4.0],["hit",8.7],["riser",5.2],["whoosh_long",5.6]] (seconds)
set -e
KIT="$(cd "$(dirname "$0")" && pwd)"; OUT="$KIT/out"
name=$1; ev="$(cat "$2")"; bpm=${3:-100}; key=${4:-57}
cd "$OUT"
printf "file '%s'\nfile '%s'\n" "${name}_main.mp4" "${name}_end.mp4" > "${name}_list.txt"
ffmpeg -y -loglevel error -f concat -safe 0 -i "${name}_list.txt" -c copy "${name}_video.mp4"
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "${name}_video.mp4")
python3 "$KIT/sound.py" "${name}.wav" "$dur" "$ev" "$bpm" "$key"
ffmpeg -y -loglevel error -i "${name}_video.mp4" -i "${name}.wav" -map 0:v -map 1:a -c:v copy \
  -af "acompressor=threshold=-20dB:ratio=3:attack=5:release=120,loudnorm=I=-14:TP=-1.5:LRA=9,alimiter=limit=0.84:level=false" \
  -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart "${name}.part.mp4"
mv "${name}.part.mp4" "${name}.mp4"
echo "$OUT/${name}.mp4 ${dur}s"
