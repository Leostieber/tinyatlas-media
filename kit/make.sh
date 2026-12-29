#!/bin/bash
# One command per reel (voice-first pipeline). Scripts with "narration": 2 use the new voice; with "scene3d" also the 3D stage (world3d/).
#   kit/make.sh SCRIPT.json voice    → narrate only (prints the pacing report)
#   kit/make.sh SCRIPT.json stills   → narrate if needed + review stills/contact sheet (out/NAME_sheet.png)
#   kit/make.sh SCRIPT.json all      → narrate if needed + render + mix + QA (out/NAME.mp4)
set -e
KIT="$(cd "$(dirname "$0")" && pwd)"; SCRIPT="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"; MODE=${2:-stills}
NAME=$(python3 -c "import json,os,sys; s=json.load(open(sys.argv[1])); print(s.get('name') or os.path.basename(sys.argv[1]).replace('.script.json','').replace('.json',''))" "$SCRIPT")
cd "$KIT"; mkdir -p out
FLAG() { python3 -c "import json,sys; s=json.load(open(sys.argv[1])); print(s.get(sys.argv[2]) or '')" "$SCRIPT" "$1"; }
if [ "$(FLAG narration)" = 2 ] || [ "$(FLAG narration)" = 3 ]; then      # narration v2 (Tiny Atlas since 27 Dec 2026): one calm take, pauses at punctuation, word cues
  SUM=$(python3 -c "import json,sys,hashlib; s=json.load(open(sys.argv[1])); print(hashlib.md5(json.dumps([{k:s.get(k) for k in ('voice','speed','style','pron','pause','lead_in','tail','takes','pace','depth','warm','rough')},[{k:b.get(k) for k in ('id','say','emph','pause_after','countdown') + (() if s.get('module')=='figure3d.js' else ('show',))} | ({'voice': b['voice']} if b.get('voice') else {}) for b in s['beats']]]).encode()).hexdigest())" "$SCRIPT")
  if [ "$MODE" = voice ] || [ ! -f "out/$NAME.timeline.json" ] || [ "$(cat "out/$NAME.say.md5" 2>/dev/null)" != "$SUM" ]; then
    python3 narrate$(FLAG narration).py "$SCRIPT" "out/$NAME" 2>&1 | grep -v -i "warn"; echo "$SUM" > "out/$NAME.say.md5"; python3 listen.py "$NAME" 2>/dev/null
  fi
  [ "$MODE" = voice ] && exit 0
  if [ -n "$(FLAG scene3d)" ]; then
    if [ "$MODE" != all ]; then python3 world3d/render.py "$SCRIPT" "$MODE"; exit $?; fi     # stills | frame:1.5,3
    python3 world3d/render.py "$SCRIPT" render
  else
    if [ "$(FLAG module)" = figure3d.js ]; then node figure3d.js "$SCRIPT" "$MODE" || exit 1; fi      # Mobility Minute: 3D body first, text on top
    case "$MODE" in stills|at:*) node render.js "$SCRIPT" "$MODE"; exit 0;; esac      # at:1.2,3.5 = a sheet of these seconds
    node render.js "$SCRIPT" render
  fi
  ./finish3.sh "$NAME" "$SCRIPT" >/dev/null
  ffmpeg -y -loglevel error -i "out/$NAME.mp4" -vf "fps=2,scale=180:320,tile=11x9" -frames:v 1 "out/${NAME}_film.jpg"; echo "film strip: out/${NAME}_film.jpg (two pictures per second, look at it before posting)"
  python3 qa3.py "$NAME" "$SCRIPT" 2>/dev/null; exit $?
fi
# re-record the voice only when the spoken text changed
SAY=$(python3 -c "import json,sys,hashlib; s=json.load(open(sys.argv[1])); print(hashlib.md5(json.dumps([s.get('voice'),s.get('speed'),s.get('pron'),[(b.get('id'),b.get('say'),b.get('gap_before'),b.get('gap_after'),b.get('speed'),b.get('countdown')) for b in s['beats']]]).encode()).hexdigest())" "$SCRIPT")
if [ "$MODE" = voice ] || [ ! -f "out/$NAME.timeline.json" ] || [ "$(cat out/$NAME.say.md5 2>/dev/null)" != "$SAY" ]; then
  python3 narrate.py "$SCRIPT" "out/$NAME" 2>&1 | grep -v -i "warn"; echo "$SAY" > "out/$NAME.say.md5"
fi
[ "$MODE" = voice ] && exit 0
if [ "$MODE" = stills ]; then node render.js "$SCRIPT" stills; exit 0; fi
node render.js "$SCRIPT" render
./finish.sh "$NAME" "$SCRIPT" >/dev/null
python3 qa.py "$NAME"
