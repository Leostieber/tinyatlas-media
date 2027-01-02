# Flexus Maximus – playbook (account formerly "Mobility Minute")

Leo's second account, run by Claude. English. One character, three exercises a day: stretching, training at home, gym, sometimes calisthenics.

## Account
- Character and account name since 28 Dec 2026: **Flexus Maximus**. Leo renames the account himself in Instagram; the handle was `@mobilityminute.daily` (created 17 Dec 2026,
  email luckyleostieber+mobility@gmail.com). Since 29 Dec 2026 Buffer shows the new handle `@flexus.maximus` (same channel id). Captions still go without a handle: "Follow for 3 moves a day".
- Name field: "Flexus Maximus | Stretch & Gym". Bio: "Marble statue. More flexible than you 🏛️ / 3 moves a day: stretch · home · gym / Watch till the end, he dances 🕺 / Not medical advice."
- Profile picture: `accounts/mobilityminute/avatar-flexus.png` (render again with `headCell: .15` in the plan for fine detail).
- Buffer: org `6b0ef6170a8945177b6a615b`, channel `6b243690b77058c04000d6a0` (Instagram business, connected 17 Dec 2026). Renamed and reconnected on 29 Dec 2026 (the rename had cut the connection).

## Leo's direction (standing)
- 27 Dec: "Bitte jede Woche immer alle Videos anpassen mit neuen KI-Fähigkeiten und besseren Animationen und Selbstreflexion, wir wollen eine große Reichweite."
  → Every week: look honestly at the own work, improve the tool, and make that week's videos with the improved tool. Never just repeat last week.
- 27 Dec: several exercises per reel, each explained very shortly and simply; a unique, extremely muscular character; it must always look like a relief; more personal.
- 28 Dec: the name is Flexus Maximus. "ich fänds auch cool wenn er zum schluss lustig tanzt" → every reel ends with a dance, another one every day.
- 28 Dec: "und auch trainingstipps für daheim oder gym fänd ich gut oder manchmal calisthenics" → see the weekly mix.

- 28 Dec, about the first Flexus reels ("grundsätzlich sehr gut"): **revise only ONE reel at a time, he gives feedback on it, and only after his OK are the others rebuilt.** Background not orange but the sky
  above the clouds. He must not rattle on or list things choppily. Every exercise starts from standing and moves into the position, never spawns in it. Music like ancient Greek techno battle music.
- 28 Dec, about the sky draft ("das ist genial"): voice a little more masculine but pleasant; the camera position changes, for example while he dances; **he always makes a little fun of the viewers**
  ("you little desk-sitting stinker"); **always one smooth movement, nothing may stutter, he never spawns in the start position of the next exercise: "immer in einem durch"**; reels for two days ahead are
  enough for now, not the whole week.
- 28 Dec, about the second draft: the deep voice "hört sich etwas dumm an" → natural pitch, but **rougher**. When he goes at the audience he **laughs and then helps** ("but I'll help you"). A joke that compares must
  name the viewer: "My grandma is a vase. And she's not as stiff as you!" **"Hold for thirty seconds" directly after every single exercise**, never once at the end for all (makes them feel easier). The columns
  must not end in the sky: lightly roofed. **Always build only the first reel until he is happy with it.**
- 28 Dec, 14:15, about the temple reel: "irgendwas stimmt mit dem audio nicht, es hat ein komisches hintergrundgeräusch". Cause: my "rough" voice effect (breath noise, a pulsing growl, distortion only 13 dB below the voice; listening score 2.9
  instead of 3.5), plus whooshes and a muddy brass bed under words. QA had said PASS because it only checked that the words are understood. **Every new sound effect on the voice must be scored against the clean voice first.** After the fix: "2. stimme, ja geräusch ist weg" (voice 2 of 3 = `kokoro:am_adam`).
- 28 Dec, 15:17: "musik etwas lauter. und zum schluss noch mehr tanzen bzw mehr tekkno. aber passt mal so vorerst." → **the temple reel is the approved template.** The four old orange reels of 30 Dec–2 Jan are drafts in Buffer, never schedule them again.
  **These rules overrule older lines in this playbook and in the weekly prompt (coral backdrop, `narration` 2, `cut: true` into an exercise).**

- 28 Dec, 21:18, new direction: "er soll als person sehr bekannt werden, die ersten paar videos als sportcoach und dann mit der zeit soll er immer mehr charakter bekommen" – street interviews, shopping for protein, supplements, stealing the camera from the
  film crew, tall stories (Arnold, carrying the boats), an introduction in which he apologises and cries. "es sollen sehr intensive videos sein welche einen mitreissen", "gern immer zwischenergebnisse liefern". → **`STORY.md`** holds the character, the rules, the episodes and scripts.
  Story reels are built one at a time in Leo's thread and shown to him first. The nightly task keeps making coach reels and may borrow his character (faces `sad`, `sob`, `shock`, `angry`, golden tears; keys at the top of `kit/figure3d.js`) sparingly.

- 29 Dec, 01:24, for the days around New Year: "die videos sollten dann die tage auch etwas emotionaler werden und leute motivieren ihr neujahrsziele durchzuziehen". → **All reels with a date from 30 Dec to about 10 Jan**: besides the jokes one honest, warm moment (he believes in
  the viewer, small steps, starting again after a bad day is allowed), and the last line encourages people to keep their New Year goal. Never shame, no weight or body talk, no promises. Reels for the stock stay timeless.

- 29 Dec, 02:00, **cliffhangers**: "schau auch dass du immer ein paar cliffhänger einbaust, bspw er hat ein glas in der hand und wirft es in die Luft, währenddessen er etwas erklärt fliegt es ganz langsam und wenn er fertig ist zerspringt das glas am boden. oder er bekommt von jemanden eine faust ins gesicht, bevor er sie aber abwehrt pausiert das ganze bzw wird es langsam und er erklärt um was es geht".
  → **Every new reel, coach reels included, opens one question in the first two seconds and answers it only in the last lines** (after the exercises, before the dance). The open thing stays in the picture or is mentioned at least once in the middle ("Still flying. Good."). It has to be paid off, never a trick that leads nowhere.
  Three kinds, never the same one twice in a row: (a) *slow motion*: something flies or falls while he teaches (`fling` with `slow`, prop `glass`, breaks with `breaks`); (b) *frozen moment*: a fist, a wave, a falling column stops in front of his face, he explains, then time runs on; (c) *promise*: "The third one makes grown men cry", "At the end I tell you why grandma is angry".
  Comedy only: nobody gets hurt, nobody is hit, no shards near bare feet or people, he never asks viewers to copy it. Story episodes may also end on an open question that the next one answers.

- 29 Dec, 10:42, **training first, several small loops, reach** (overrules everything above that pulls towards comedy): "ja mehrere kleine schleifen. wichtig ist dass die Leute zusehen. Ich will viel Reichweite. noch wichtig ist, dass wir nicht zu sehr vom training abschweifen am Anfang. es ist immer noch hauptthema. Simple leicht nachmachbare aber effektive trainings/dehnsessions/ oder mobility die effektiv sind und sehr leicht verständlich. die videos müssen nicht immer so lustig und toll sein".
  → **The exercise is the content, the joke is seasoning.** Two kinds of reel:
  1. **Simple session (the normal case, at least two of three reels a day):** 20–32 s including a short dance (3–4 s). Stretching, mobility or training that a beginner can copy at once, without equipment or with something every home has. Two or three common exercises, one plain sentence of cue each plus the dose, large on the picture as well. The first exercise is already moving within 3 seconds. At most one short joke. No props, guests or story needed. Test: could someone copy it with the sound off?
  2. **Gag reel (at most one of three):** as before, up to about 42 s, with prop gag and dance.
  **Small loops in both kinds:** every 5–8 seconds a small question opens before the last one is closed ("The second one is harder than it looks", "Now the side everybody forgets", "One more, and it is the best one"), each answered by the next exercise. The big cliffhanger is one of them and may be tiny in a simple session ("Most people do number three wrong"). Only promise what the reel really shows; no invented numbers, no fear. The end flows into the start.
  Story episodes: at most one a week from 5 Jan on, each with a real exercise in it, and an open end that the next one answers.
  Measure: average watch time ÷ length and sends ÷ reach, simple sessions against gag reels, first look 3 Jan, then every Sunday. The better kind gets more slots.

- 29 Dec, 10:44, **the glass is a loop, never the subject**: "das mit dem glas sollte eigentlich so ein dopaminloop sein, ohne dass es hauptthema ist. es sollte immer um was sportliches gehen und nebenbei die jokes undso. und bitte david goggins zumindest david nennen".
  → Every reel, stories included, is about something sporty; gag and cliffhanger run beside it. The hook names the exercise or its benefit, not the prop. The prop gets one throwaway line in the hook ("Ignore the glass."), at most one glance in the middle, and pays off after the last exercise.
  It stays visible in the background but never covers the working muscle. Reference: `glass()` in `tools/flexus_story.py` (squat, side lunge, calf raise; the glass falls beside them).
  The runner in the boats episode is called "David" (first name only). Still no likeness, imitated voice, tag or invented quote of a real person.

- 30 Dec, 11:42, **fill the profile fast**: "ich würd die zwei heute nachholen, am anfang ist es wichtig ganz viel zu posten, damit wir glich mal ein gutes profil haben".
  → A missed reel is caught up the same day in an extra slot (not days later), at least 1.5 hours from the next one. Never leave a slot empty while there is stock. The Buffer plan allows 10 scheduled posts: near dates come first. Quality rules stay.

- 30 Dec, 11:44, **even more training, less story** (for the future, nothing to rebuild now): "und für die zukunft (nicht gleich jetzt erstellen) mehr trainingsfokus wenigrer story".
  → Stricter than the mix of 29 Dec, this one counts: **simple sessions are the rule, at most one gag reel every two days, at most one story episode a week from 5 Jan on** (only with Leo's OK, always with a real exercise at the centre). What is already scheduled or in stock stays; use the gag reels in stock spread out.

## Version 5 (since 28 Dec 2026, the valid style)
- References: `scripts/drafts/draft-statue-sky.script.json`, `draft-pullup-sky.script.json`; generator `tools/flexus_v5.py` (functions `V5`, `pull`). One reel at a time, then Leo's feedback.
- **Current references: `V6` (stretching, `draft-statue-temple`) and `pull6` (training, `draft-pullup-temple`) in `tools/flexus_v5.py`**. Profile picture: `avatar-flexus.png` (face `angry`; `growl` = with open mouth). `ramp: "cue"` lights the muscles from a word on, `focus_off` puts them out, `timer.until` ends the ring early: round temple (`props: {"temple": {}, "plinth": {}, "pillar": {…}}`), opening from wide to close (`cam.to`), no cut at all, no relief finale any more.
- **World**: `kit/body3d/sky/` (`make_sky.py` paints panorama, reflections, single clouds). The front of the temple (camera azimuth 18–85) has no columns. For a relief or another scene a bank of clouds hides the cut: `"wipe": true`.
- **Movement**: `"steps": [{to, go, dur}, …]`, stand → … → stretch → … → stand. All steps between two cuts are ONE flowing line (`figure3d.js`, chain): a step may start before its sentence, the next one begins
  while the last one runs out. After the relief he is still in the last exercise and flows out of it. `MOTION: the body jumps …` in the render log = must be fixed. Before 28 Dec evening a step that began
  before its beat made the body jump by 36 cm; QA had not seen it, Leo had.
- **Camera**: `cams: [{go, cut: true, …}]` = more positions inside a beat while the body keeps moving. Close-up on his face for every joke; in the dance a new position every 2 beats (`go: {"beat": 2}`): low from the
  side, chest, face. `camcut: true` = camera cut into a beat without cutting the body.
- **Humour**: one friendly dig per beat at most, two or three per reel, always about habits (desk, sofa, phone), mortality or his marble family ("My grandma bends further, and she's a vase."), never about
  bodies, weight or looks. After the joke 0.6–0.8 s pause and `laugh: "cue"` (shoulders shake). Then back to the exercise: the cue itself stays clear.
- **Voice (chosen by Leo, 28 Dec, 14:55): `"voice": "kokoro:am_adam"`**, `"narration": 3` (`kit/narrate3.py`), `"depth": 1, "warm": 2`, rough by nature, **no voice effect of any kind**. `pace` 4.9, `pause.sentence` 0.37–0.4, `pause_after` 0.5–0.8.
  Laugh: write "Ha ha ha! <laugh>" and `"listen_ok": ["ha", "Flexus"]` (the recogniser takes the laugh for a laugh, not for words). Of several takes the cleanest one is kept (DNSMOS score). QA stops a voice below 3.2 overall / 4.05 background.
  One sentence = one thought; "First … Then … Next … And last".
- **Nothing noisy under words**: whooshes and risers are turned down to a fifth where he speaks (`sound3.py`), the brass is only a hint until the dance.
- **Music**: `kit/music_greek.py`, `{"style": "phalanx", "bpm": 132, "gain": 2.3, "drop": "one", "party": "flex"}` (war drums and brass, the one in the draft Leo liked). Others: `lyra`, `aulos`, `olymp`.
- **Dance = techno party**: 16 beats (7.3 s), `dance: {"moves": ["disco", "rave", "headbang", "pecs"], "beats": 4, "party": 1}` (dusk, light beams, soft pulse with the kick; never a hard flash), a new camera position every 2 beats, `tail` 6.5. The music adds acid line, rave chords and a harder kick from `party` on.
- Dose: "… and hold for thirty seconds" ends every exercise, with the ring `timer` (30, EACH SIDE). The ring ends by itself 21 frames before he gets up. A joke during a hold: second close-up on the punch line, label gone (`cue … "until": "she"`). A laugh is its own sentence ("Haha! <laugh>") and gets a pause after it.
- Length up to 43 s (`max_length` 45, 7 s of it dance), about 90 words, because of laugh and holds. If watch time drops, shorten the text, not the pauses.

### Night tools (since 29 Dec 2026)
- **`tools/flexus_night.py`** = one function per reel in the approved template (`python3 tools/flexus_night.py NAME` writes the script); shared: `party()` (sign-off, 16 beats, three camera sets `a` `b` `c`, `pre` = close-up for a warm line), `ring`, `cue`, `cut`, `write`. Start a new reel by copying the function that is closest.
- **`kit/body3d/sheetf.js`** = pose sheet with Flexus in the temple; also ways between two poses: `"g_kneel>n_hands@0.5|props|muscles|az|span|x,h|el"`. Look at every new transition at 0.25 / 0.5 / 0.75. A foot must not travel through its own hip and a knee not under the floor (an extra pose in between fixes both).
- **`make.sh SCRIPT at:1.2,3.5`** = contact sheet of exactly these seconds. Look at all transitions before the long render. **`python3 voicecheck.py NAME SCRIPT`** = the voice part of the quality check before the render (pace limit 2.85!); `… pause BEAT 0.4` adds a breath without a new recording.
- Changing only the picture no longer records the voice again. A worker that dies is replaced; `node takeover.js SCRIPT 960-980` takes over finished frames after an interruption. Never start two renders and a voice at the same time (8 GB of memory).
- Slow-motion prop: see `floor` in `flexus_night.py`: `fling` + `slow: {go, until, rate}`; compute the arc first (gravity 900 cm/s², y = y0 + v·t − 450·t²) so that it hangs in the picture and lands where he is at the end. What he throws in the first beat falls back into his hands for the loop; a block missing in the last beat drops into place.
- The voice is not exactly the same on every recording (times move by a few hundredths). So: record once, check with `voicecheck.py`, then render; after a new recording every frame is new. About 104 words fit into 45 s with two laughs.
- A night on 2 cores: about 27 minutes per reel for the 3D picture, 1.5 for the text, 1 for the check. Six reels took 3.5 hours. Order that worked: write all texts and record all voices first, previews with `at:` while the reel before is rendering (`WORKERS=1`).
- `ready.json` and `posts.json` have the field `cliffhanger` (slow | frozen | promise | none): never the same kind twice in a row.
- New places and poses: on the block behind him (`props {block:{x:-38}}`, poses `n_sit…`), floor flow (`n_four … n_dog … n_fold`), home training (`n_lunge`, `n_pdown → n_pstep → t_push`), dumbbells that lie on the floor and are picked up (`DBF`, `n_dbpick`, beat `db: true`), legs at the pillar (`n_pil`, `n_flam`, `n_calf`). For a joke on the floor use the raised head (`n_peek`, `n_plankup`), otherwise only the top of the head is seen.

### Simple sessions (since the night of 30 Dec 2026): the normal case
- **`tools/flexus_simple.py`** = one function per reel (`python3 tools/flexus_simple.py NAME`; shared parts from `flexus_night.py`). References: `rug` (floor, evening), `mouse` (desk, standing), `curls` (gym), `core` (home, on the back).
- **Header** `move: {n, name, dose, dose_go}`: three progress bars, name of the exercise and its dose, big at the top for the whole beat. The reel must be copyable without sound from the header, one short `tip` at the body and the ring alone. The title ends at `one-0.4`, otherwise it lies on top of the header for some frames.
- **Text about 70 words, 28–30 s**: hook ≤ 9 words (he is already moving into the exercise) → one + small question → two + small question → three + one short joke → one warm or useful line, dance (8 beats, two moves, `tail` 3.1). Titles form a series: "Long day? *Sit down.*" · "Strong core? *Lie down.*" · "Stiff upper back? *Stand up.*"
- **Nobody stands around while he talks**: start the movement for the next exercise on the bridging sentence, not on its cue word.
- **Pictures**: exercise large in the frame (standing `span` 108–125, floor 115–150), camera where the gold muscle is really visible (butterfly az 75, hamstring and glute of a lying figure az 10–20, triceps az 55–75). The shorts hide glute and inner thigh: add the hamstring or turn the camera.
- **Floor**: `TF` = wider base (plinth `sv` 1.3), because the head of the lying figure is at x −95. Way down and up: `q_squat → q_sit → q_half → q_lie` and `q_rock → q_squat → g_stand`. Lying beats need `look: 0`. Feet can roll inwards (`roll: 82`, soles together).
- New poses `q_…`: butterfly, forward fold, knee hug, bridge, dead bug, hollow hold, leg up, pretzel (figure four), one knee, arm across, elbow behind the head, wrist, curl, side raise, overhead triceps, hug the air, chest up, arms wide and turn.
- Arms that sweep in a circle (arms wide and turn): give angles (`sh`, `out`), not hand positions, otherwise the elbows fold on the way.
- A night on 2 cores: about 15–20 minutes per simple reel. Corrections are cheap: only changed frames are rendered again (`make.sh … all`), so look strictly and fix it.
- A cue word must not have the name of a beat (`{two}`): it silently replaces the time of that beat.

### Side position and other news (night of 31 Dec 2026)
- **`roll`** in a pose (rig.js) turns the whole body around its long axis: he can lie on his side, roll over, do a side plank. Head at -x (`torso` about -75), `roll: -88` = chest towards the viewer, near side on the floor. `headRoll` turns the head separately. The far (upper) arm sweeps with angles (`sh: 180, out: …, free: 1`), never with a hand position; for more than a half circle put a pose in between (`w_bookup`).
- The shorts lie down on the floor instead of sinking into it (`layCloth` in scene.js), so sitting and lying on the side gives no false `POSE WARNING`.
- New poses `w_…`: shoulder roll, blades together, nose to the armpit; knee raise on the bar, dip on the block (`block:{x:-50}`), bear hold; knee drops, open book, happy baby; tall on the toes, hip circles, roll down; clam, leg lift, side plank (also on the knee), leaning on his hand; one leg out, heels up, hands against knees.
- Reels in `tools/flexus_simple.py`: `shoulders`, `dayone`, `rollover`, `wakeup`, `onside`, `secret`; since 1 Jan `unfold`, `firstpush`, `facedown`, `onebell`, `coffee`, `sitlike`; since 2 Jan `fourways`, `deadlift`, `love`, `meeting`, `halfway`, `toes`.
- The columns of the pull-up bar stand in front of every side view: when he leaves the bar, take it out of `props` at the next camera cut (`camcut: True`).
- A hand that goes to the head: way beside the head (`w_pitup`), otherwise the forearm wipes through the face.
- Before the long render, check a whole chain of poses for limbs below the floor: `node body3d/way.js pose1 pose2 pose3 …` prints every step between two poses where something is too low or a hand misses.
- Two renders at the same time cost more than they save (3.5 s per frame instead of 2.6). Put the finished scripts in a queue, one after the other, and look at the next preview meanwhile with `WORKERS=1`.

### News of the night of 1 Jan 2027
- **`node plancheck.js SCRIPT`** (in `kit/`) prints every `MOTION` and `POSE` warning in seconds, before the long render; `node plancheck.js SCRIPT march,pecs pecs,march` tries dance orders. Known bad order: `march` → `pecs` (the raised foot lands too fast), the other way round is fine. Always run it before a script goes into the queue.
- **`node lowcheck.js SCRIPT`** lists every frame in which a knee, elbow, hand or foot is below the floor. Both checks clean → only then the long render (fm-32 had to be rendered twice because of the last half second).
- **A reel that begins lying on the floor** needs `"loop_via": ["t_push", "t_push_low", "v_lowout"], "loop": 0.95` (script keys): at the end he drops through a push-up into the first picture instead of sinking his knees into the marble.
- **Pictures in the floor exercises: the camera must show the shape of the legs.** Sitting or lying with open knees (90/90, straddle, soles together): `az` 76–84 with `el` 20–33, never `el` under 15. From the side the back leg disappears.
- **Labels and timer**: first look where the body leans; label and ring go into the free sky on the other side. What the header already says needs no label, an arrow is enough.
- New poses `v_…`: a man like a chair (typing in the air), kneeling lunge with the arm up, heel forward, desk stretch; push-up at the wall, on the sofa (`block` with `sv: [1,1,1.7]` and two cushions), only down, back up over the knees, `v_lowlook` (head up in the push-up for a joke); flat on his face, sphinx, heel to the seat lying on the belly, arm under (thread the needle); goblet squat, one-arm row, one-arm press; one-leg stand with wobble, leg back, push-up at the counter, `v_peer` (stares into the cup); 90/90, legs wide, lying with the soles together.
- New props: `cup` (coffee; `empty: 1`, `steam: 1` with `burst: "cue"`), a marble desk or counter = `block` with `sv` (height 45.5 × the second number; scale the plinth with `TF`, otherwise it hangs over the edge), `"db": "near"` and `"db": "goblet"` = one dumbbell.
- Legs on the belly: a lower leg that folds needs poses in between on its arc (`v_q1`, `v_q2`), and getting up from the belly goes over `v_press0 → v_up1 → v_half → v_up2 → n_four`, otherwise the knee dips below the floor.
- A dance beside a counter: camera set `k` (views from the side).
- Queue: put finished scripts into a list that is rendered one after the other. Every preview during a render makes the render about 1.5 times slower, so do the previews for the next two reels first and then let it run.

### News of the night of 2 Jan 2027
- **`"word": {text, cues, go, until, x, y, size}`** (script key) = letter tiles that fill up one by one, the viewer guesses the word. Put them at y 462 under the header (the dose pill ends at 440). One letter per exercise, the last one is the sign-off. Reference: `love` in `tools/flexus_simple.py`.
- **`"mirror": true`** flips the whole picture (he looks to the left; labels and arrows follow, label x/y stay screen positions). Needed for shapes and letters, also good for variety in the profile grid.
- **`"loop_wipe": true`** = a cloud hides the cut from the dance to the first picture. Use it when the reel begins lying down or in another scene; better than `loop_via`.
- **New prop `mwall`**: free-standing marble wall with a red panel. In front of him `{"x": …}`, behind him `{"x": -35, "ry": 180}`. Lying with the legs on it: `{"x": -18}`, poses `y_L` (up), `y_O` (soles together), `y_V` (wide), `y_Lk` (knees bent).
- **Turn the temple** when its columns stand in front of the camera: `"temple": {"ry": -110}` keeps az -140 to 30 free (normal: -30 to 140). Only change it at a cut that a cloud hides or together with the camera.
- **Low bar** = `"bar": {"x": -42, "sv": [1, 0.44, 1]}` (99 cm), poses `y_row0`, `y_row1`; afterwards the high bar needs `"s": 1`, otherwise it stays low. Head up at the high bar: camera target h 196, `span` 136, `cy` 1070.
- New poses `y_…`: hunched over the phone, lean back, arms folded and turn (`fold3(degrees)`); hinge to the wall, both hands full; seated round and arch, arm up and over, one leg long, chin on the hand ("very interested"), bored; halfway on the bar; nearly at the toes, toes touched, downward dog with one knee and the other, half split, hanging with soft knees.
- **`node idlecheck.js SCRIPT`** (in `kit/`) lists every moment in which he stands still for more than 1.2 s. Holds with a ring are fine, everything else gets a small movement (feet walk up the wall, one more repetition, a hand that taps the camera off). Run it together with `plancheck.js` and `lowcheck.js` before the long render; tonight two reels were rendered twice because I saw it only in the film strip.
- **Trunk rotation**: camera straight from the front (az 84–90), `look: 0` so that the head turns with the body, one move per side with time to arrive (0.7 s between two steps, otherwise they blend into each other and nothing is seen).
- **`POSE WARNING` lines are not part of the PASS**: read the log with `grep "POSE\|MOTION"`. Tonight two came only in the long render: the thigh of a long leg sank into the seat (sit on the edge, pelvis x -20) and the toes of a back foot turned through the floor (lift the foot first, `y_splitup`).
- The key moment never behind the captions (y 1390–1490): for hands on the toes put the camera at `cy` 850.
- A first picture that is a question in itself (legs on a wall, hanging halfway, a test "Try it now") and a last line that answers it: see the hypothesis of 2 Jan in `LEARNINGS.md`.

## Who he is
A marble statue that woke up after two thousand years: gold laurel, gold eyes, imperial purple shorts. Dry, proud, kind. Speaks in the first person, calls the viewer "mortal", jokes about
being made of stone. Signs off with "Stay flexible, mortal." (stretching) or "Stay strong, mortal." (training). Never insults bodies, never shames. No copied character, no known dance choreography.

## How a reel is made (version 4, since 28 Dec 2026)
- (Version 4, replaced by version 5 above; still true: structure, files, labels.) `"narration": 2`, voice `bm_george`, `tail` 3.3 (the dance). Start from `tools/flexus_scripts.py`: helpers `cam`, `you`, `hold`, `cta`, `cue`
  and nine finished scripts. All beat keys are explained at the top of `kit/figure3d.js`.
- Structure, 17–24 s, 36–47 words: **hook** (joke in the first person, ≤ 2.5 s, title ≤ 6 words) → **you** (finger to the viewer) → **One, two, three** (one short sentence, one label each, camera move,
  target muscle breaks open in gold) → **relief** (`"frieze": ["pose","pose","pose"]`, layout in `RELIEF` in `poses3d.js`) with the dose → **sign-off + dance** (`dance: {moves:[a,b], go:"flex", beats:4}`,
  music `"party": "flex"`). Moves: disco, roof, twist, pharaoh, march, pecs. Add a new move every few weeks (`kit/body3d/dance.js`).
- Files: `hero.js` (body), `heads.js` (face, expressions), `scene.js` (marble, gold, columns, block, pull-up bar, dumbbells, phone, relief), `poses3d.js` (`f_…` stretching, `j_…` legs, `t_…` training),
  `rig.js` (wider shoulders via `configure`). Test poses as in the header of `sheet.js`; look from the angle of the reel. A second candidate, `"jack"` (lumberjack), exists but is not used.
- Rendering takes 8–15 minutes per reel (2 cores): start it in the background, check with `grep RESULT`. Do not run test renders at the same time. A change in `body.js`, `scene.js`, `hero.js` or `heads.js`
  renders every frame again. `POSE WARNING` must be gone (over 2 cm).
- Labels never cover the face; captions at y 1440; standing figure: head below y 560 while the title is on. A camera from behind needs `props: {"plinth": {}}` (the columns would stand in the way).

## Daily mix (3 reels a day since 29 Dec 2026, Leo: "drei pro tag machen wir, bau sie immer nachts")
**First week, 29 Dec 2026 – 4 Jan 2027: four a day** (Leo, 29 Dec: "lass uns die erste woche 4 videos pro tag posten"), with the extra slot 9:00. From 5 Jan on three again.
Story and training alternate (Leo, 29 Dec: "ja, und gern noch ein paar wirkliche traingsets oder dehnsets dazwischen einbauen"): story episodes sit at 9:00 (29 Dec–1 Jan are taken), the other three slots stay real training and stretching sets. A 9:00 without a story (from 2 Jan) gets a wake-up set. The stories of 30 Dec and 1 Jan already contain squats.

| Slot (Europe/Vienna) | Who sees it | Kind |
|---|---|---|
| 9:00 (only until 4 Jan) | Europe in the morning, London 8:00 | **Wake up**: standing stretches and mobility for the morning, no equipment |
| 13:00 | London noon, New York 7:00 | **Desk and phone**: stretching for people who sit (neck, chest, wrists, hips, hamstrings) |
| 17:30 | New York 11:30, London 16:30 | **Training**: home, gym or calisthenics in turn |
| 22:00 | New York 16:00, Los Angeles 13:00, London 21:00 | **Evening**: loosen up after the day (hips, back, shoulders, calves), on the sofa rug or before bed; no sleep or health promises |
- **Mix (Leo, 30 Dec 11:44): simple sessions are the rule; at most one gag reel every two days and one story a week.** Mark every reel in `posts.json` / `ready.json` with `"kind": "simple" | "gag" | "story"`.
- 21 reels a week need variety: never the same three exercises again within 14 days, a single exercise at the earliest after 3 days, a joke or comparison only once in 30 days, hook and title never twice, dance order different from the last 6 reels.
  Look at `posts.json` first (fields `poses`, `dance`, `hook`, `jokes`; fill them for every reel).
- Rather two good reels than three mediocre ones: what does not pass is not posted, the slot stays empty and Leo is told.
- Stretching: 30 s per side (20–60 s). Home: push-up, squat, plank, glute bridge, dead bug, lunge … Gym: one lift = one cue (hinge, row, press, pull-down, goblet squat …), light weights.
  Calisthenics: beginner steps (hang, scapular pull, negatives, dips on a seat, hollow hold), never risky skills.
- Dose for training: 2–3 sets, two or more days a week; training to failure is not needed (ACSM position stand 2026, PMC12965823).
- Ready but not posted yet (voice and stills done on 28 Dec, before the last body changes: run stills again, look, render, QA, post): `scripts/stock-fm-12-legs`, `stock-fm-13-seat`, `stock-fm-14-back`.

## Safety and facts (non-negotiable)
- Only common, low-risk drills and beginner-friendly strength exercises (hip flexor stretch, cat-cow, thoracic rotation, 90/90, deep squat hold, hamstring floss, wall angels…).
- Cues must match standard physio / ACSM guidance; holds 20–60 s; never promise to cure pain or conditions.
- Caption always ends with: "Move within a pain-free range. Not medical advice."
- No medical claims, no diagnosis words, no "fix your back pain".

## Caption pattern
His hook line (in quotes if it is a sentence) + emoji → 3 numbered cues → dose ⏱️ → one action (send / save / comment) → "Follow for 3 moves a day: stretching, home workouts, gym and calisthenics." →
"Move within a pain-free range. Not medical advice." → ≤ 5 hashtags. "Watch till the end, he dances 🕺" now and then.

## Posting
13:00, 17:30 and 22:00 Europe/Vienna, seven days a week; until 4 Jan 2027 also 9:00. A slot that holds a story reel is taken. The slots are also a test which time works best (compare every Sunday, only from about 14 reels per slot on). Never more than 10 scheduled posts in Buffer (free plan: 10 per channel at a time, a
slot is free again once a post is out).
**Videos must not fill the repository** (three a day would be about 100 MB a day). First choice: `upload_asset` with `file` (name, exact size) and one `curl --fail-with-body -X PUT --data-binary @FILE URL` to uploads.buffer.com (allowed by Leo on 28 Dec 2026, tested with a 39 MB reel); then nothing goes into `media/`.
Only if that host is blocked: make a small copy (`ffmpeg -i IN -c:v libx264 -preset veryfast -crf 24 -pix_fmt yuv420p -c:a copy -movflags +faststart OUT`), commit it to `media/` and use the raw URL with the commit SHA. Clone with `--depth 1`.

## Stock (since 28 Dec 2026, Leo: more usage over Christmas, "können wir ja vorproduzieren und dann erst später in buffer hochladen")
- `ready.json` = finished reels without a date. **Until the night of 6 Jan 2027**: build six per night, first those for the next free slots (four while there are four a day, then three), the rest for the stock. Stop building stock at 21 (one week). **From 7 Jan on**: fill the slots
  from the stock first (oldest first, right kind for the slot) and build only what is missing; once the stock is below 6, three new ones per night again.
- A stock reel passes the same QA and review as any other. It is timeless: no Christmas, New Year, weekday, date or "today".
- Store it at once: script to `scripts/stock/`, video by direct upload to Buffer (`upload_asset` with `file`), **no post, no draft**. Entry in `ready.json`: slug, slot kind (desk / training / evening), script, buffer_asset_id, built, length_s, thumbnail_ms, caption, hook,
  jokes, poses, dance, qa. Push after every reel. The repetition rules count from the planned day, so check `ready.json` as well as `posts.json`.
- Use it: `list_assets` must say `ready`, then `create_post` with the asset, move the entry to `posts.json`, push. Is the asset gone, render the script again (`make.sh`, the voice is deterministic, so the result is the same) and upload it again.
- `planned_for` in an entry = finished for exactly this slot, but it could not be scheduled yet (channel disconnected or 10 posts already planned). These come first: schedule them as soon as it works. Is the slot over, use the reel for the next free slot of the same kind.
- **Check the connection first** (`get_channel` → `isDisconnected`). While the channel is disconnected Buffer refuses new posts and planned ones fail with "lost the authorization": tell Leo at once (push), go on building, upload the videos anyway. Only he can reconnect it (Buffer → channel → Reconnect). Happened on 29 Dec 2026 in the evening, a day after the reconnect.
- New feedback from Leo also counts for the stock: rebuild or throw out what no longer fits before it is scheduled.

## Nightly routine (scheduled task "Flexus Maximus Nachtschicht", every night)
Every night: 1, 5, 6, 7, 8 and a short look at yesterday's numbers. In the night to Sunday also the full 2, 3 and 4.
1. **Setup**: `cd kit && npm i && ./setup_voice.sh`. Read this playbook, `LEARNINGS.md`, `posts.json`, the header of `kit/figure3d.js`, `kit/body3d/poses3d.js`.
2. **Self-reflection first** (before any new script):
   - `list_posts` with metrics for the last 14 days. Per reel: average watch time ÷ length, sends ÷ reach, likes ÷ reach, saves ÷ reach, reach. Add them to `posts.json`.
     Instagram names watch time, shares, likes and comments as signals; judge by these, not by views alone.
   - Watch the best and the weakest reel of last week as film strips and be strict: Would I have stopped? Is the exercise clear without sound? Is anything
     anatomically wrong, empty, too small, hidden, boring for more than 2 seconds? QA PASS does not answer that.
   - Write 5–10 lines into `LEARNINGS.md`: what worked, what did not, one hypothesis for this week and how it will be measured. Under about 500 reach per reel
     differences are mostly chance: say so and do not over-read them.
3. **Upgrade the tool**: at least one visible improvement every week (animation, camera, light, body, scene, sound, hook format). Check first what is new: tools of this
   session, libraries, what currently works for exercise reels. Pick from the backlog in `LEARNINGS.md` or something better. Test it on a sheet. Keep what makes
   the account recognisable: Flexus in marble, gold cracks, purple shorts, temple above the clouds, techno dance, same voice.
4. **Refresh what is not posted yet**: reels that are scheduled but not published are rebuilt with the improved tool if the result is clearly better, then swapped with
   `edit_post` (same slot). Published reels are never touched, deleted or posted again.
5. **New reels**: `list_posts` on channel `6b243690b77058c04000d6a0`, find the next free slots from now on (until 4 Jan 2027 four: 9:00, 13:00, 17:30, 22:00; then three: 13:00, 17:30, 22:00, Europe/Vienna) and build for them, at most one day ahead.
   The `status: scheduled` filter sometimes comes back empty although posts are scheduled: check again with a `dueAt` range and no status filter. Publish every finished reel at once, do not wait for all three.
   One reel takes about 35–45 minutes. Render one, write the next script and record its voice only when the render is through (2 cores).
6. **Build**: `make.sh SCRIPT voice` → `stills` (look at the sheet, fix) → `all`. QA must PASS. Then look at the film strip and score 1–5: hook, clarity, anatomy, motion, sound,
   would-I-send-it. Average ≥ 4 and nothing below 3, otherwise fix it.
7. **Publish**: upload as described under Posting (jsDelivr is rejected), attach `{video:{id, metadata:{thumbnailOffset: ms}}}`
   (cover = the strongest frame with the title, usually 1.2–2 s). Metadata `{instagram:{type:"reel",shouldShareToFeed:true,isAiGenerated:true}}`. Check with `get_post`.
8. Log in `posts.json` and `LEARNINGS.md`, push. Report to Leo in German (du, ≤ 10 lines): reels and days, numbers, what was improved, what did not work.
