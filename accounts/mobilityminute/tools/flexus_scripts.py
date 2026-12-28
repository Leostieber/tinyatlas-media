import json, sys
D = '/home/claude/tinyatlas-media/accounts/mobilityminute/scripts/'
def B(id, say, emph, pause=None, **show):
    b = {"id": id, "say": say, "emph": emph if isinstance(emph, list) else [emph], "show": show}
    if pause: b["pause_after"] = pause
    return b
def S(name, chip, title, until, music, beats, notes, sfx, speed=0.94, **kw):
    s = {"name": name, "module": "figure3d.js", "narration": 2, "character": "flexus", "brand": {"name": "Flexus Maximus", "handle": "FLEXUS MAXIMUS", "accent": "#FFD24A", "logo": None},
         "ui": {"pill": "rgba(46,14,84,.94)", "hot": "#FFB52E", "hotText": "#2E0E54", "glow": "255,170,50", "shade": "70,10,14"}, "voice": "bm_george", "speed": speed, "pause": {"sentence": 0.37, "comma": 0.2}, "lead_in": 0.08, "tail": 3.3,
         "caption_y": 1440, "music": music, "chip": chip, "title": title, "title_until": until, **kw, "sfx": sfx, "beats": beats, "notes": notes}
    json.dump(s, open(D + name + '.script.json', 'w'), indent=1, ensure_ascii=False)
F = {"plinth": {}, "colonnade": {}}
def cam(l, span, az, el=3, cy=900, drift=12, push=0.12, **k): return {"l": l, "span": span, "az": az, "el": el, "cy": cy, "drift": drift, "push": push, **k}
def hold(say, *poses, big="30 SEC EACH", l0=[-126, 84, 0], l1=[118, 100, 0], emph=["Thirty", "Twenty"]): return B("hold", say, emph, cut=True, pose="f_stand", talk=False, frieze=list(poses), cam={"l": l0, "span": 142, "az": 20, "el": 3, "cy": 880, "drift": 0, "push": 0, "to": {"l": l1, "az": -20}}, focus={}, big={"text": big, "size": 128 if len(big) < 13 else 108, "y": 330, "go": "hold"})
def cta(say, emph, moves): return B("cta", say, emph, cut=True, pose="f_hips", face="happy", look="cam", props=F, cam=cam([2, 112, 0], 132, 60, 2, 900, 10, 0.06, **({"to": {"l": [4, 130, 0], "span": 78, "go": "flex+2.5", "dur": 0.35}} if moves[1] == "pecs" else {})), dance={"moves": moves, "go": "flex", "beats": 4})
def cue(n, text, at, x, y, go, **k): return {"n": n, "text": text, "at": at, "x": x, "y": y, "go": go, **k}
C30 = "3 MOVES · 30 SECONDS EACH"
def you(say, emph, **k): return B("you", say, emph, pose="f_point", look="cam", cam=cam([6, 132, 4], 92, 58, 2, 900, 6, 0.1, dur=0.5), **k)

S("2026-12-28-fm-6-statue", C30, "Stiff as\n*a statue?*", "you-0.15", {"bpm": 108, "key": 50, "mood": "playful", "drop": "one", "party": "flex"}, [
 B("hook", "I haven't {move}moved in two thousand years.", "thousand", pose="f_statue", to="f_stand", go="move", dur=0.9, face="sleep", wake="move", look="cam", look_go="move", props=F, cam=cam([2, 122, 0], 116, 54, 3, 930, 10, 0.14), focus={}),
 you("{you}You? Eight hours at a desk. {same}Same thing.", ["You", "Same"]),
 B("one", "{one}One, drop a knee, {hips}hips forward.", "hips", cut=True, pose="f_kneel", to="f_lunge", go="hips-0.25", dur=0.8, cam=cam([8, 60, 0], 116, 26, 5, 930, 14), focus=["near:quad", "near:hipFlexor"], ramp=True, cue=cue(1, "HIPS FORWARD", [18, 46, 12], 830, 790, "hips"), arrow={"pts": [[-48, 50, 16], [-20, 50, 16]], "go": "hips-0.1", "until": "hips+1.0"}),
 B("two", "{two}Two, arm on a column. {door}A door frame works too.", "column", cut=True, pose="f_col", to="f_chest", go="two+0.75", dur=0.9, look="cam", props={**F, "pillar": {"x": 22, "z": -56}}, cam=cam([6, 122, -8], 104, 58, 3, 880), focus=["far:chest"], ramp=True, cue=cue(2, "STEP THROUGH", [14, 128, -14], 830, 1040, "two+1.0")),
 B("three", "{three}Three, reach up {lean}and lean away.", "Reach", cut=True, pose="f_reach", to="f_side", go="lean-0.1", dur=0.9, props=F, cam=cam([0, 126, 0], 118, 60, 2, 900, 14, 0.1), focus=["near:lats", "near:obliques"], ramp=True, cue=cue(3, "LEAN AWAY", [-2, 118, 20], 290, 1180, "lean")),
 hold("{thirty}Thirty seconds {each}each side.", "f_lunge", "f_chest", "f_side"),
 cta("I'm {name}Flexus Maximus. Stay {flex}flexible, mortal.", ["Flexus", "Maximus", "flexible"], ["disco", "pecs"])],
 "Intro of the character. Half-kneeling hip flexor stretch, doorway chest stretch (one arm), standing side reach: 30 s per side (usual range 20–60 s).",
 [{"at": "move", "fx": "chime", "gain": 0.5}, {"at": "you", "fx": "whoosh", "gain": 0.4}, {"at": "one", "fx": "step"}, {"at": "hips-0.2", "fx": "whoosh", "gain": 0.4}, {"at": "two", "fx": "step"}, {"at": "three", "fx": "step"}, {"at": "lean", "fx": "whoosh", "gain": 0.4}, {"at": "thirty", "fx": "boom", "gain": 0.45}, {"at": "flex", "fx": "pop"}])

S("stock-fm-12-legs", C30, "Stiff legs?\n*Try these.*", "you-0.15", {"bpm": 106, "key": 53, "mood": "playful", "drop": "one", "party": "flex"}, [
 B("hook", "My {legs}legs are two thousand years old.", "thousand", pose="f_hips", to="f_flex", go="hook+0.1", dur=0.7, look="cam", props=F, cam=cam([2, 104, 0], 152, 58, 1, 985, 12, 0.10), focus={}),
 you("{you}Why do yours feel older?", ["yours"]),
 B("one", "{one}One, grab an ankle, {knee}knee down.", "knee", cut=True, pose="j_tree", to="j_quad", go="one+0.3", dur=1.0, props={**F, "column": {"x": 65}}, cam=cam([8, 92, 0], 126, 22, 4, 890), focus=["near:quad"], ramp=True, cue=cue(1, "KNEE DOWN", "knee", 760, 1150, "knee")),
 B("two", "{two}Two, heel up, {back}flat back.", "flat", cut=True, pose="j_heel", to="j_hinge", go="back-0.3", dur=0.8, props={**F, "block": {"x": 78}}, cam=cam([28, 84, 0], 130, 18, 4, 900), focus=["near:hamstring"], ramp=True, cue=cue(2, "FLAT BACK", "upperBack", 300, 480, "back")),
 B("three", "{three}Three, push the column, {heel}heel down.", "heel", cut=True, pose="j_push", to="j_calf", go="heel-0.2", dur=0.7, props={**F, "column": {"x": 65}}, cam=cam([8, 84, 0], 126, 16, 4, 890), focus=["near:calf"], ramp=True, cue=cue(3, "HEEL DOWN", "heel", 330, 1110, "heel")),
 hold("{thirty}Thirty seconds {each}each leg.", "j_quad", "j_hinge", "j_calf", l0=[-126, 100, 0]),
 cta("Save this for leg day. Stay {flex}flexible, mortal.", ["Save", "flexible"], ["march", "twist"])],
 "Standing quadriceps stretch with support, standing hamstring stretch with the heel on a seat and a flat back, standing calf stretch: 30 s per leg.",
 [{"at": "hook+0.1", "fx": "whoosh", "gain": 0.45}, {"at": "you", "fx": "pop"}, {"at": "one", "fx": "step"}, {"at": "two", "fx": "step"}, {"at": "three", "fx": "step"}, {"at": "heel", "fx": "step"}, {"at": "thirty", "fx": "boom", "gain": 0.45}, {"at": "flex", "fx": "pop"}])

S("2026-12-30-fm-8-phone", C30, "Phone neck?\n*Look up.*", "neck-0.15", {"bpm": 100, "key": 58, "mood": "playful", "drop": "one", "party": "flex"}, [
 B("hook", "Hey, mortal. {mortal}Look up from your phone.", ["mortal", "Look"], pose="f_text", to="f_text_up", go="mortal-0.15", dur=0.6, look="cam", look_go="mortal-0.15", props={**F, "phone": {"hands": [9, 13, 0]}}, cam=cam([6, 126, 0], 96, 56, 3, 930, 10, 0.14), focus={"neck": 0.8}),
 B("neck", "{neck}Three moves for that neck.", "neck", cut=True, pose="f_headfwd", cam=cam([4, 152, 0], 58, 14, 3, 900, 14, 0.12), props=F, focus=["neck", "trap"], tag={"text": "PHONE NECK", "at": "neck", "x": 330, "y": 480, "go": "neck+0.35"}),
 B("one", "{one}One, slide your head {slide}straight back.", "back", cut=True, pose="f_headfwd", to="f_tuck", go="slide-0.35", dur=0.8, cam=cam([4, 146, 0], 76, 8, 2, 900, 10, 0.1), focus=["neck"], ramp=True, arrow={"pts": [[40, 164, 0], [22, 164, 0]], "go": "slide-0.3", "until": "slide+1.0"}, cue=cue(1, "SLIDE BACK", "chin", 800, 1010, "slide")),
 B("two", "{two}Two, ear to shoulder. {pull}Don't pull.", "shoulder", cut=True, pose="f_neck", to="f_ear", go="two+0.4", dur=0.9, look="cam", cam=cam([2, 144, 0], 82, 70, 2, 900, 10, 0.1), focus=["near:neck", "near:trap"], ramp=True, cue=cue(2, "EAR TO SHOULDER", [0, 150, 13], 330, 470, "two+0.6")),
 B("three", "{three}Three, hands behind you, {chest}chest up.", "chest", cut=True, pose="f_back", to="f_behind", go="three+0.35", dur=1.0, look=20, cam=cam([0, 124, 0], 98, 46, 3, 890, 14, 0.12), focus=["chest"], ramp=True, cue=cue(3, "CHEST UP", "chest", 790, 1080, "chest")),
 hold("{thirty}Thirty seconds {each}each.", "f_tuck", "f_ear", "f_behind", l0=[-122, 108, 0], l1=[122, 108, 0]),
 cta("Save this. {flex}Then put the phone down.", ["Save", "phone", "down"], ["pharaoh", "roof"])],
 "Chin tucks (cervical retraction, slow), gentle neck side bend without pulling, hands clasped behind the back with the chest up: 30 s each.",
 [{"at": "mortal-0.1", "fx": "whoosh", "gain": 0.4}, {"at": "neck", "fx": "pop"}, {"at": "one", "fx": "step"}, {"at": "slide-0.2", "fx": "whoosh", "gain": 0.35}, {"at": "two", "fx": "step"}, {"at": "three", "fx": "step"}, {"at": "thirty", "fx": "boom", "gain": 0.45}, {"at": "flex", "fx": "pop"}])

S("2026-12-31-fm-9-hips", C30, "Hips of\n*stone?*", "you-0.15", {"bpm": 108, "key": 55, "mood": "playful", "drop": "one", "party": "flex"}, [
 B("hook", "Hips of {stone}stone? That's my job.", "stone", pose="f_stand", to="f_hips", go="hook+0.05", dur=0.6, look="cam", props=F, cam=cam([2, 108, 0], 130, 56, 2, 960, 12, 0.10), focus={}),
 you("{you}Yours should move.", ["move"]),
 B("one", "{one}One, sit deep, {knees}knees out.", "deep", cut=True, pose="f_wide", to="f_squat", go="one+0.3", dur=0.9, cam=cam([4, 62, 0], 122, 46, 6, 900), focus=["quad", "adductor"], ramp=True, cue=cue(1, "KNEES OUT", "knee", 280, 1010, "knees")),
 B("two", "{two}Two, side lunge, {leg}one leg long.", "long", cut=True, pose="f_astride", to="f_sidelunge", go="two+0.4", dur=0.9, look=-22, props={"plinth": {}}, cam=cam([0, 66, 4], 132, 116, 0, 900), focus=["near:adductor", "near:hamstring"], ramp=True, cue=cue(2, "LEG LONG", [2, 36, 30], 270, 1010, "leg")),
 B("three", "{three}Three, drop a knee, {hips}hips forward.", "hips", cut=True, props=F, pose="f_kneel", to="f_lunge", go="hips-0.25", dur=0.8, cam=cam([8, 60, 0], 116, 26, 5, 930, 14), focus=["near:quad", "near:hipFlexor"], ramp=True, cue=cue(3, "HIPS FORWARD", [18, 46, 12], 830, 790, "hips"), arrow={"pts": [[-48, 50, 16], [-20, 50, 16]], "go": "hips-0.1", "until": "hips+1.0"}),
 hold("{thirty}Thirty seconds {each}each.", "f_squat", "f_sidelunge", "f_lunge", l0=[-124, 84, 0], l1=[122, 84, 0]),
 cta("Send this to a stiff friend. Stay {flex}flexible, mortal.", ["Send", "flexible"], ["twist", "disco"])],
 "Deep squat hold with the knees over the toes, side lunge for the inner thigh, half-kneeling hip flexor stretch: 30 s each.",
 [{"at": "stone", "fx": "boom", "gain": 0.45}, {"at": "you", "fx": "pop"}, {"at": "one+0.3", "fx": "whoosh", "gain": 0.4}, {"at": "two+0.4", "fx": "whoosh", "gain": 0.4}, {"at": "three", "fx": "step"}, {"at": "thirty", "fx": "boom", "gain": 0.45}, {"at": "flex", "fx": "pop"}])

BL = {**F, "block": {}}
S("stock-fm-13-seat", "3 MOVES · 20 SECONDS EACH", "New year.\n*Same chair?*", "you-0.15", {"bpm": 102, "key": 62, "mood": "playful", "drop": "one", "party": "flex"}, [
 B("hook", "New year. Same {chair}chair?", "chair", pose="f_slouch", to="f_sit", go="chair-0.1", dur=0.8, look="cam", look_go="chair-0.2", props=BL, cam=cam([10, 84, 0], 116, 46, 4, 930, 12, 0.14), focus={}),
 B("you", "{you}Fine. {stay}Don't even get up.", ["Don't"], pose="f_sit", look="cam", face="happy", cam=cam([6, 104, 0], 84, 50, 2, 900, 8, 0.1, dur=0.5)),
 B("one", "{one}One, reach for the {gods}gods.", "gods", cut=True, pose="f_sit", to="f_sit_reach", go="one+0.3", dur=0.9, cam=cam([8, 100, 0], 128, 40, 2, 900, 14), focus=["lats"], ramp=True, cue=cue(1, "REACH UP", [-2, 104, 18], 270, 760, "gods-0.3")),
 B("two", "{two}Two, turn and look {behind}behind you.", "turn", cut=True, pose="f_sit", to="f_sit_twist", go="two+0.3", dur=1.0, look=40, cam=cam([8, 86, 0], 106, 36, 4, 900, 14), focus=["obliques"], ramp=True, cue=cue(2, "TURN", [8, 86, 12], 790, 700, "behind-0.4")),
 B("three", "{three}Three, fold down {breathe}and breathe.", "fold", cut=True, pose="f_sit", to="f_sit_fold", go="three+0.35", dur=1.1, cam=cam([16, 60, 0], 112, 28, 6, 900, 14), focus=["lowerBack", "lats"], ramp=True, cue=cue(3, "LET GO", "lowerBack", 300, 600, "breathe")),
 hold("{twenty}Twenty seconds each. {min}One minute.", "f_sit_reach", "f_sit_twist", "f_sit_fold", big="20 SEC EACH", l0=[-122, 92, 0], l1=[126, 78, 0]),
 cta("Same time tomorrow. Stay {flex}flexible, mortal.", ["tomorrow", "flexible"], ["roof", "disco"])],
 "Seated overhead reach, seated rotation, seated forward fold (come up slowly): 20 s each, one minute in total.",
 [{"at": "chair", "fx": "chime", "gain": 0.5}, {"at": "stay", "fx": "pop"}, {"at": "one+0.3", "fx": "whoosh", "gain": 0.4}, {"at": "two+0.3", "fx": "whoosh", "gain": 0.4}, {"at": "three+0.35", "fx": "whoosh", "gain": 0.4}, {"at": "twenty", "fx": "boom", "gain": 0.45}, {"at": "flex", "fx": "pop"}])

S("stock-fm-14-back", C30, "Back like\n*a rock?*", "you-0.15", {"bpm": 104, "key": 57, "mood": "playful", "drop": "one", "party": "flex"}, [
 B("hook", "Back like a rock? {mine}Mine is one.", "Mine", pose="f_back", to="f_flex", go="mine-0.3", dur=0.7, talk=False, props={"plinth": {}}, cam=cam([-2, 124, 0], 104, -128, 3, 930, -16, 0.14), focus={}),
 you("{you}Yours should bend.", ["bend"], cut=True),
 B("one", "{one}One, round your back, {drop}then let it drop.", "round", cut=True, pose="f_cat", to="f_cow", go="drop-0.1", dur=1.0, cam=cam([16, 42, 0], 116, 20, 6, 900, 14), focus=["lowerBack", "upperBack"], cue=cue(1, "UP AND DOWN", "lowerBack", 380, 560, "one+0.4")),
 B("two", "{two}Two, elbows on a seat, {sink}chest down.", "chest", cut=True, pose="f_kneelseat", to="f_sink", go="sink-0.35", dur=0.9, props={**F, "block": {"x": 82}}, cam=cam([32, 48, 0], 138, 18, 7, 900, 12), focus=["lats"], ramp=True, cue=cue(2, "CHEST DOWN", "upperBack", 330, 560, "sink")),
 B("three", "{three}Three, hips to heels, {long}arms long.", "heels", cut=True, pose="f_four", to="f_child", go="three+0.35", dur=1.1, props=F, cam=cam([4, 34, 0], 122, 28, 9, 900, 14), focus=["lats", "lowerBack"], ramp=True, cue=cue(3, "ARMS LONG", "hand", 800, 700, "long")),
 hold("{thirty}Thirty seconds {each}each.", "f_cat", "f_sink", "f_child", l0=[-124, 78, 0], l1=[122, 78, 0]),
 cta("Send this to a desk friend. Stay {flex}flexible, mortal.", ["Send", "flexible"], ["disco", "pharaoh"])],
 "Cat-cow, kneeling lat and upper back stretch with the elbows on a seat, child's pose: 30 s each.",
 [{"at": "mine-0.2", "fx": "boom", "gain": 0.45}, {"at": "you", "fx": "whoosh", "gain": 0.4}, {"at": "one", "fx": "step"}, {"at": "drop", "fx": "whoosh", "gain": 0.35}, {"at": "two", "fx": "step"}, {"at": "three", "fx": "step"}, {"at": "thirty", "fx": "boom", "gain": 0.45}, {"at": "flex", "fx": "pop"}])

BR = {"plinth": {}, "bar": {"x": 12}}
S("2026-12-29-fm-7-pullup", "CALISTHENICS · 3 ROUNDS", "First pull-up?\n*Start here.*", "you-0.15", {"bpm": 110, "key": 52, "mood": "playful", "drop": "one", "party": "flex"}, [
 B("hook", "Pull yourself {together}together, mortal.", "together", pose="t_hang", to="t_top", go="hook+0.05", dur=1.3, face="strain", look="cam", props=BR, cam=cam([4, 156, 0], 166, 56, 2, 1000, 10, 0.06), focus={"lats": 0.8, "biceps": 0.8}, ramp=True),
 B("you", "{you}No pull-up yet? {start}Start here.", ["No", "Start"], cut=True, pose="f_hips", to="f_point", go="you+0.2", dur=0.5, look="cam", props=BR, cam=cam([6, 132, 4], 92, 56, 2, 900, 6, 0.1), focus={}),
 B("one", "{one}One, just hang. {hang}Twenty seconds.", "hang", cut=True, pose="t_scap", to="t_hang", go="one", dur=0.7, look="cam", cam=cam([4, 138, 0], 152, 50, 3, 900, 14, 0.1), focus=["forearm", "lats"], ramp=True, timer={"secs": 20, "label": "HANG", "x": 860, "y": 1130, "go": "hang"}),
 B("two", "{two}Two, arms straight, {blades}shoulders down.", "shoulders", cut=True, pose="t_hang", to="t_scap", go="blades-0.2", dur=0.6, cam=cam([4, 164, 0], 118, -122, 3, 900, -14, 0.1), focus=["upperBack", "lats"], ramp=True, cue=cue(2, "SHOULDERS DOWN", [-8, 160, 8], 330, 1130, "blades"), arrow={"pts": [[-14, 196, 0], [-14, 168, 0]], "go": "blades-0.1", "until": "blades+1.1"}),
 B("three", "{three}Three, jump up, {slow}come down slowly.", "slowly", cut=True, pose="t_top", to="t_hang", go="slow-0.1", dur=1.9, look="cam", face="strain", cam=cam([4, 152, 0], 152, 54, 3, 900, 12, 0.08), focus=["lats", "biceps"], cue=cue(3, "5 SECONDS DOWN", [6, 140, 20], 330, 1150, "slow")),
 hold("{rounds}Three rounds. {rest}Rest in between.", "t_hang", "t_scap", "t_top", big="3 ROUNDS", l0=[-126, 116, 0], l1=[124, 124, 0], emph=["Three", "Rest"]),
 cta("Save this. {flex}Tell me when you get your first one.", ["Save", "first"], ["roof", "pecs"])],
 "Beginner steps to the first pull-up: dead hang (about 20 s), scapular pull with straight arms, slow negative (3–8 s down). 2–3 sets (ACSM 2026: at least two sets per exercise). Sources: hevyapp.com/pull-up-progression, garagegymreviews.com/pull-up-progression, PMC12965823.",
 [{"at": "hook+0.1", "fx": "whoosh", "gain": 0.45}, {"at": "you", "fx": "pop"}, {"at": "one", "fx": "step"}, {"at": "blades-0.1", "fx": "whoosh", "gain": 0.4}, {"at": "three", "fx": "step"}, {"at": "slow", "fx": "whoosh", "gain": 0.35}, {"at": "rounds", "fx": "boom", "gain": 0.45}, {"at": "flex", "fx": "pop"}])

S("2027-01-01-fm-10-home", "AT HOME · NO EQUIPMENT", "No gym?\n*No excuse.*", "you-0.15", {"bpm": 112, "key": 55, "mood": "playful", "drop": "one", "party": "flex"}, [
 B("hook", "No gym? {no}No excuse, mortal.", "excuse", pose="t_push_low", to="t_push", reps=1.5, go="hook", props=F, cam=cam([10, 44, 0], 108, 42, 5, 960, 14, 0.08), focus=["chest", "triceps"]),
 B("you", "{you}I train on a rock.", "rock", cut=True, pose="f_hips", to="f_flex", go="you+0.1", dur=0.5, face="happy", look="cam", props=F, cam=cam([4, 128, 0], 104, 58, 2, 930, 6, 0.1), focus={}),
 B("one", "{one}One, push-ups. {line}Straight like a column.", "Straight", cut=True, pose="t_push", to="t_push_low", reps=2, go="one+0.2", cam=cam([-2, 42, 0], 138, 20, 5, 900, 14, 0.1), focus=["chest", "triceps"], cue=cue(1, "STRAIGHT LINE", "belly", 420, 560, "line")),
 B("two", "{two}Two, squats. {sit}Sit back, chest up.", "Sit", cut=True, pose="f_wide", to="t_squat", reps=2, go="two+0.2", cam=cam([0, 74, 0], 130, 44, 4, 900, 14, 0.1), focus=["quad"], cue=cue(2, "CHEST UP", "chest", 270, 560, "sit")),
 B("three", "{three}Three, plank. {squeeze}Squeeze everything.", "Squeeze", cut=True, pose="t_plank_sag", to="t_plank", go="squeeze-0.15", dur=0.5, face="strain", cam=cam([0, 34, 0], 138, 22, 5, 900, 12, 0.1), focus=["abs", "obliques"], ramp=True, verdict=[{"kind": "bad", "x": 850, "y": 560, "go": "three+0.4", "until": "squeeze-0.1"}, {"kind": "good", "x": 850, "y": 560, "go": "squeeze+0.2"}]),
 hold("{ten}Ten, ten, thirty seconds. {rounds}Three rounds.", "t_push_low", "t_squat", "t_plank", big="10 · 10 · 30 SEC", l0=[-124, 66, 0], l1=[124, 66, 0], emph=["Ten", "thirty", "Three"]),
 cta("Send this to a lazy friend. Stay {flex}strong, mortal.", ["Send", "strong"], ["march", "pecs"])],
 "Home strength: push-ups with a straight body (hips neither sag nor hike, ACE), bodyweight squats, forearm plank 30 s; three rounds (ACSM 2026: at least two sets per exercise, on two or more days a week).",
 [{"at": "no", "fx": "boom", "gain": 0.45}, {"at": "you", "fx": "pop"}, {"at": "one", "fx": "step"}, {"at": "two", "fx": "step"}, {"at": "three", "fx": "step"}, {"at": "squeeze", "fx": "chime", "gain": 0.5}, {"at": "ten", "fx": "boom", "gain": 0.45}, {"at": "flex", "fx": "pop"}])

S("2027-01-02-fm-11-gym", "GYM · 2–3 SETS OF 10", "Three lifts.\n*One cue each.*", "you-0.15", {"bpm": 108, "key": 48, "mood": "playful", "drop": "one", "party": "flex"}, [
 B("hook", "The gym is my {temple}temple.", "temple", pose="t_press", to="t_press_up", go="hook+0.1", dur=0.9, db=True, look="cam", face="strain", props=F, cam=cam([4, 124, 0], 150, 56, 2, 985, 10, 0.08), focus={"deltoid": 0.8}),
 B("you", "{you}Three lifts. {right}Do them right.", ["Three", "right"], cut=True, pose="t_rack", look="cam", db=True, cam=cam([4, 128, 0], 96, 56, 2, 900, 10, 0.12), focus={"biceps": 0.8}),
 B("one", "{one}One, hinge. {hips}Hips back, back flat.", "Hips", cut=True, pose="t_dl_top", to="t_dl_low", go="hips-0.3", dur=0.9, db=True, cam=cam([0, 84, 0], 140, 20, 4, 900, 14, 0.1), focus=["hamstring", "lowerBack"], ramp=True, cue=cue(1, "HIPS BACK", "glute", 290, 640, "hips"), arrow={"pts": [[-22, 96, 14], [-50, 96, 14]], "go": "hips", "until": "hips+1.2"}),
 B("two", "{two}Two, row. {elbow}Elbows to your hips.", "Elbows", cut=True, pose="t_row", to="t_row_up", reps=2, go="two+0.2", db=True, cam=cam([2, 84, 0], 128, 28, 5, 900, 14, 0.1), focus=["lats", "upperBack"], cue=cue(2, "ELBOWS BACK", "elbow", 300, 500, "elbow")),
 B("three", "{three}Three, press. {ribs}Ribs down, arms long.", "Ribs", cut=True, pose="t_press", to="t_press_up", reps=2, go="three+0.2", db=True, look="cam", cam=cam([4, 128, 0], 134, 52, 2, 920, 14, 0.1), focus=["deltoid", "triceps"], cue=cue(3, "RIBS DOWN", "ribs", 300, 1140, "ribs")),
 hold("{sets}Two or three sets of ten.", "t_dl_low", "t_row_up", "t_press_up", big="2–3 SETS OF 10", l0=[-126, 84, 0], l1=[122, 108, 0], emph=["Two", "three", "ten"]),
 cta("Save this for the gym. Stay {flex}strong, mortal.", ["Save", "strong"], ["pharaoh", "twist"])],
 "Romanian deadlift (hinge), bent-over row, standing press with light dumbbells, one cue each (neutral spine; ribs do not flare). 2–3 sets (ACSM 2026: at least two sets per exercise).",
 [{"at": "hook+0.1", "fx": "whoosh", "gain": 0.45}, {"at": "you", "fx": "pop"}, {"at": "one", "fx": "step"}, {"at": "hips-0.2", "fx": "whoosh", "gain": 0.4}, {"at": "two", "fx": "step"}, {"at": "three", "fx": "step"}, {"at": "sets", "fx": "boom", "gain": 0.45}, {"at": "flex", "fx": "pop"}])
