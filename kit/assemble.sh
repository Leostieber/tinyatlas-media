#!/bin/bash
# Join <name>_main.mp4 + <name>_end.mp4 from kit/out, add generated music + sound effects (+ optional voiceover), normalise loudness.
# usage: kit/assemble.sh NAME EVENTS_JSON_FILE [BPM] [KEY] [VOICE_LINES_JSON_FILE] [VOICE] [SPEED]
#   EVENTS_JSON_FILE: [["whoosh",0],["pop",2.6],["tick",3.2],["ding",4.0],["hit",8.7],["riser",5.2],["whoosh_long",5.6]] (seconds)
#   VOICE_LINES_JSON_FILE: [[0.25,"First line."],[5.05,"Second line."]] – needs ./setup_voice.sh once per run
set -e
KIT="$(cd "$(dirname "$0")" && pwd)"; OUT="$KIT/out"
name=$1; ev="$(cat "$2")"; bpm=${3:-100}; key=${4:-57}; lines=$5; voice=${6:-am_michael}; speed=${7:-1.08}
[ -n "$lines" ] && lines="$(cd "$(dirname "$lines")" && pwd)/$(basename "$lines")"
cd "$OUT"
printf "file '%s'\nfile '%s'\n" "${name}_main.mp4" "${name}_end.mp4" > "${name}_list.txt"
ffmpeg -y -loglevel error -f concat -safe 0 -i "${name}_list.txt" -c copy "${name}_video.mp4"
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "${name}_video.mp4")
python3 "$KIT/sound.py" "${name}.wav" "$dur" "$ev" "$bpm" "$key"
MASTER="acompressor=threshold=-20dB:ratio=3:attack=5:release=120,loudnorm=I=-14:TP=-1.5:LRA=9,alimiter=limit=0.84:level=false"
if [ -n "$lines" ]; then
  python3 "$KIT/voice.py" "$lines" "${name}_voice.wav" "$dur" "$voice" "$speed"
  ffmpeg -y -loglevel error -i "${name}_video.mp4" -i "${name}.wav" -i "${name}_voice.wav" -filter_complex \
    "[2:a]aresample=48000,asplit=2[v][sc];[1:a]aresample=48000,volume=0.55[m];[m][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=300[duck];[duck][v]amix=inputs=2:weights='1 1.6':normalize=0,${MASTER}[a]" \
    -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "${name}.part.mp4"
else
  ffmpeg -y -loglevel error -i "${name}_video.mp4" -i "${name}.wav" -map 0:v -map 1:a -c:v copy \
    -af "$MASTER" -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart "${name}.part.mp4"
fi
mv "${name}.part.mp4" "${name}.mp4"
echo "$OUT/${name}.mp4 ${dur}s"
