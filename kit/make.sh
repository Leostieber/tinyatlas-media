#!/bin/bash
# One command per reel (voice-first pipeline).
#   kit/make.sh SCRIPT.json voice    → narrate only (prints the pacing report)
#   kit/make.sh SCRIPT.json stills   → narrate if needed + review stills/contact sheet (out/NAME_sheet.png)
#   kit/make.sh SCRIPT.json all      → narrate if needed + render + mix + QA (out/NAME.mp4)
set -e
KIT="$(cd "$(dirname "$0")" && pwd)"; SCRIPT="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"; MODE=${2:-stills}
NAME=$(python3 -c "import json,os,sys; s=json.load(open(sys.argv[1])); print(s.get('name') or os.path.basename(sys.argv[1]).replace('.script.json','').replace('.json',''))" "$SCRIPT")
cd "$KIT"; mkdir -p out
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
