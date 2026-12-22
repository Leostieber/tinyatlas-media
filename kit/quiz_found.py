"""Countries already found in the map quizzes (Leo's collection of all 193 UN members).  usage: python3 quiz_found.py [YYYY-MM-DD]
Reads the reveals of the old quiz scripts and "quiz_countries" of the 3D ones, only scripts dated before the given day."""
import glob, json, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'scripts'); day = sys.argv[1] if len(sys.argv) > 1 else '9999'; seen = []
for f in sorted(glob.glob(os.path.join(R, '2*.script.json'))):
    if os.path.basename(f)[:10] >= day: continue
    s = json.load(open(f))
    for c in s.get('quiz_countries', []) + [b['show']['quiz']['country'] for b in s['beats'] if ((b.get('show') or {}).get('quiz') or {}).get('reveal')]:
        if c not in seen: seen.append(c)
print(json.dumps(seen, ensure_ascii=False)); print(len(seen), 'of 193 found')
