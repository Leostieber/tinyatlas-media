# Flexus Maximus – playbook (account formerly "Mobility Minute")

Leo's second account, run by Claude. English. One character, three exercises a day: stretching, training at home, gym, sometimes calisthenics.

## Account
- Character and account name since 28 Dec 2026: **Flexus Maximus**. Leo renames the account himself in Instagram; the handle was `@mobilityminute.daily` (created 17 Dec 2026,
  email luckyleostieber+mobility@gmail.com). Until Leo has confirmed the new handle, never write a handle into a caption: "Follow for 3 moves a day".
- Name field: "Flexus Maximus | Stretch & Gym". Bio: "Marble statue. More flexible than you 🏛️ / 3 moves a day: stretch · home · gym / Watch till the end, he dances 🕺 / Not medical advice."
- Profile picture: `accounts/mobilityminute/avatar-flexus.png` (render again with `headCell: .15` in the plan for fine detail).
- Buffer: org `6b0ef6170a8945177b6a615b`, channel `6b243690b77058c04000d6a0` (Instagram business, connected 17 Dec 2026). After the rename check with `get_channel` that it is still connected.

## Leo's direction (standing)
- 27 Dec: "Bitte jede Woche immer alle Videos anpassen mit neuen KI-Fähigkeiten und besseren Animationen und Selbstreflexion, wir wollen eine große Reichweite."
  → Every week: look honestly at the own work, improve the tool, and make that week's videos with the improved tool. Never just repeat last week.
- 27 Dec: several exercises per reel, each explained very shortly and simply; a unique, extremely muscular character; it must always look like a relief; more personal.
- 28 Dec: the name is Flexus Maximus. "ich fänds auch cool wenn er zum schluss lustig tanzt" → every reel ends with a dance, another one every day.
- 28 Dec: "und auch trainingstipps für daheim oder gym fänd ich gut oder manchmal calisthenics" → see the weekly mix.

- 28 Dec, about the first Flexus reels ("grundsätzlich sehr gut"): **revise only ONE reel at a time, he gives feedback on it, and only after his OK are the others rebuilt.** Background not orange but the sky
  above the clouds. He must not rattle on or list things choppily. Every exercise starts from standing and moves into the position, never spawns in it. Music like ancient Greek techno battle music.
  **These rules overrule older lines in this playbook and in the weekly prompt (coral backdrop, `narration` 2, `cut: true` into an exercise).**

## Version 5 (draft since 28 Dec 2026, waiting for Leo's choice of music 1–4 and voice A–C)
- Reference: `scripts/drafts/draft-statue-sky.script.json`, generator `tools/flexus_v5.py`. Until Leo has chosen, build no other reel in this style and leave the scheduled ones alone.
- Sky world: `kit/body3d/sky/` (`make_sky.py` paints panorama, reflections and single clouds). A bank of clouds hides the cut: `"wipe": true`.
- Movement: `"steps": [{to, go, dur}, …]` in one beat (stand → step → knee down → hips forward → back up), camera flows (`cam.to`), no cut between exercises; the column stands there from the first frame.
  Gold appears only with the last step.
- Voice: `"narration": 3` (`kit/narrate3.py`): one sentence = one thought, same calm pace (`pace` 4.6 syllables/s), real pauses (`pause.sentence` 0.5, `pause_after` 0.6–0.9), the recogniser picks the best take.
  Voices: A `super:7`, B `pocket:bm_lewis`, C `kokoro:bm_george`. Text: whole sentences with "First … Then … Next … And last", never "One, two, three" plus keywords.
- Music: `kit/music_greek.py`, `"music": {"style": …, "bpm": 132, "gain": 1.6, "drop": "one", "party": "flex"}`; styles 1 `phalanx` (war drums, brass), 2 `lyra`, 3 `aulos`, 4 `olymp` (choir, fanfares).
- Length 28–30 s with 65 words. If watch time drops, shorten the text, not the pauses.

## Who he is
A marble statue that woke up after two thousand years: gold laurel, gold eyes, imperial purple shorts. Dry, proud, kind. Speaks in the first person, calls the viewer "mortal", jokes about
being made of stone. Signs off with "Stay flexible, mortal." (stretching) or "Stay strong, mortal." (training). Never insults bodies, never shames. No copied character, no known dance choreography.

## How a reel is made (version 4, since 28 Dec 2026)
- `"module": "figure3d.js"`, `"character": "flexus"`, `"narration": 2`, voice `bm_george`, speed 0.94, pause 0.37 / 0.2, `tail` 3.3 (the dance). Start from `tools/flexus_scripts.py`: helpers `cam`, `you`, `hold`, `cta`, `cue`
  and nine finished scripts. All beat keys are explained at the top of `kit/figure3d.js`.
- Structure, 17–24 s, 36–47 words: **hook** (joke in the first person, ≤ 2.5 s, title ≤ 6 words) → **you** (finger to the viewer) → **One, two, three** (one short sentence, one label each, camera move,
  target muscle breaks open in gold) → **relief** (`"frieze": ["pose","pose","pose"]`, layout in `RELIEF` in `poses3d.js`) with the dose → **sign-off + dance** (`dance: {moves:[a,b], go:"flex", beats:4}`,
  music `"party": "flex"`). Moves: disco, roof, twist, pharaoh, march, pecs. Add a new move every few weeks (`kit/body3d/dance.js`).
- Files: `hero.js` (body), `heads.js` (face, expressions), `scene.js` (marble, gold, columns, block, pull-up bar, dumbbells, phone, relief), `poses3d.js` (`f_…` stretching, `j_…` legs, `t_…` training),
  `rig.js` (wider shoulders via `configure`). Test poses as in the header of `sheet.js`; look from the angle of the reel. A second candidate, `"jack"` (lumberjack), exists but is not used.
- Rendering takes 8–15 minutes per reel (2 cores): start it in the background, check with `grep RESULT`. Do not run test renders at the same time. A change in `body.js`, `scene.js`, `hero.js` or `heads.js`
  renders every frame again. `POSE WARNING` must be gone (over 2 cm).
- Labels never cover the face; captions at y 1440; standing figure: head below y 560 while the title is on. A camera from behind needs `props: {"plinth": {}}` (the columns would stand in the way).

## Weekly mix (7 reels)
3 stretching · 2 training at home · 1 gym · 1 calisthenics or experiment. Never two of the same kind in a row; body regions alternate; no exercise of the last 14 days twice.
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
Daily 17:30 Europe/Vienna (English audience, US lunchtime). Up to 10 scheduled posts in Buffer (free plan, per channel).

## Weekly routine (scheduled task "Mobility Minute Wochenpaket", Sundays)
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
   the account recognisable: Flexus in marble, gold cracks, purple shorts, coral backdrop with columns, relief finale, dance, same voice.
4. **Refresh what is not posted yet**: reels that are scheduled but not published are rebuilt with the improved tool if the result is clearly better, then swapped with
   `edit_post` (same slot). Published reels are never touched, deleted or posted again.
5. **New reels**: `list_posts` on channel `6b243690b77058c04000d6a0`, plan only the free days Sunday to Saturday, 17:30 Europe/Vienna, never more than 10 scheduled posts.
   The `status: scheduled` filter sometimes comes back empty although posts are scheduled: check again with a `dueAt` range and no status filter.
   7 per week after the weekly mix above, one of them is the experiment for the hypothesis. First use the ready scripts (`stock-…`).
6. **Build**: `make.sh SCRIPT voice` → `stills` (look at the sheet, fix) → `all`. QA must PASS. Then look at the film strip and score 1–5: hook, clarity, anatomy, motion, sound,
   would-I-send-it. Average ≥ 4 and nothing below 3, otherwise fix it.
7. **Publish**: copy to `media/YYYY-MM-DD-fm-N-<slug>.mp4`, commit, push. `upload_asset` with the raw.githubusercontent.com URL (jsDelivr is rejected), attach `{video:{id, metadata:{thumbnailOffset: ms}}}`
   (cover = the strongest frame with the title, usually 1.2–2 s). Metadata `{instagram:{type:"reel",shouldShareToFeed:true,isAiGenerated:true}}`. Check with `get_post`.
8. Log in `posts.json` and `LEARNINGS.md`, push. Report to Leo in German (du, ≤ 10 lines): reels and days, numbers, what was improved, what did not work.
