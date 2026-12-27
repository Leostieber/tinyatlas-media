# Mobility Minute – playbook

Leo's second account, run by Claude. English, body mobility for people who sit a lot. One short follow-along routine a day.

## Account
- Instagram: @mobilityminute.daily ("Mobility Minute"), created 17 Dec 2026, email luckyleostieber+mobility@gmail.com (Leo's Gmail).
- Bio: 1-minute mobility for stiff hips, backs & shoulders / New follow-along routine every day 🧘 / Move better. No equipment. / Not medical advice.
- Profile picture: `accounts/mobilityminute/avatar.png`.
- Buffer: org `6b0ef6170a8945177b6a615b`, channel `6b243690b77058c04000d6a0` (mobilityminute.daily, Instagram business, connected 2026-12-17).

## Leo's direction (27 Dec 2026, standing)
"Bitte jede Woche immer alle Videos anpassen mit neuen KI-Fähigkeiten und besseren Animationen und Selbstreflexion, wir wollen eine große Reichweite."
→ Every week: look honestly at the own work, improve the tool, and make that week's videos with the improved tool. Never just repeat last week.

## How a reel is made (version 3, 3D, since 28 Dec 2026)
- `"module": "figure3d.js"`, `"narration": 2` (calm one-take voice, word cues `{cue}`), voice `af_heart`, speed 0.89, pause 0.36 / 0.14.
- 3D body made of bones and muscles (`kit/body3d/body.js`), poses in centimetres (`poses3d.js`), rig with planted feet and hands (`rig.js`),
  studio, chair, stool, desk, wall, door (`scene.js`). All beat directives are explained at the top of `kit/figure3d.js`.
- New pose → `node body3d/sheet.js out/x.jpg "pose|chair:50:-18|near:quad|25|150"` from two sides. It prints every hand or foot that misses its contact point.
- Reference scripts: the six `*-v2.script.json` of 28 Dec – 2 Jan. The flat 2D figure (`figure.js`) is retired; do not go back.
- Rendering takes about 5 minutes per reel (2 cores); start it in the background and check with `grep RESULT`. Unchanged frames are kept, so text changes are quick. A change in
  `body.js` or `scene.js` renders every frame again.
- `POSE WARNING` = a hand, foot or body part is in the wrong place (misses its contact, sits inside a prop, below the floor). It must be gone. It does not see everything:
  look at single frames in full size too (elbows once floated 8 cm above a chair and the head went through the seat while QA said PASS).
- Showing a distance to a wall: camera exactly edge-on (`az: 0`, `l` on the wall plane, shift with `cx`), otherwise the wall hides the gap.

## Characters (built 27 Dec 2026, NOT live: Leo has to choose first)
Leo wants an own, very muscular, unique character, several short exercises per reel, a personal tone and a "relief" look. Never copy a character of another account. Two candidates exist; until Leo picks one (and a name), weekly reels keep the neutral 3D body and the current account name.
- Script key `"character": "flexander"` (living marble statue: laurel, gold eyes, purple wrap; stretched muscles crack open into gold) or `"jack"` (lumberjack: beanie, red beard, plaid shorts, boots). Files: `kit/body3d/hero.js` (body), `heads.js` (faces), sets and materials in `scene.js`, poses `f_…` / `j_…` in `poses3d.js`. Extra beat keys (`look`, `face`, `frieze`, `cam.to`) are explained at the top of `kit/figure3d.js`.
- Samples: `scripts/characters/sample-flexander.script.json`, `sample-limberjack.script.json` (both QA PASS; samples only, do not post).
- Format of the samples: joke in the first person (2 s) → "You?" with a finger to the viewer → One, two, three (one short sentence and one label each) → carved relief with all three poses, "thirty seconds each side" → sign-off line. 17–20 s, about 46 words.
- Render time: about 1.5–2 s per frame on two cores (5–10 minutes per reel). Labels never cover the face.

## Picture and story rules
1. Movement from frame 0. Title ≤ 6 words, big, only during the hook. Head and hands stay clear of it (standing figure: span ≥ 180, cy ≈ 880–905).
2. **Hooks that ask or correct**: "Can you …?" (test) or "Not like this" (mistake first, ✗ on the word). No general statements like "Sitting all day?".
3. Change of camera at least every 3 s: wide → close-up on the body part that is being talked about → behind or front view for the muscle. `cut: true` whenever body
   position or prop changes (never morph from standing to kneeling).
4. The picture acts on the spoken word (`go: "cue"`). Red grows with the stretch (`ramp`). One close-up says "feel it here" with a red tag.
5. 14–19 s, 36–52 words. One exercise, one mistake, one feeling, one number (seconds).
6. CTA is an action, rotate: *send* it to somebody (best for reach), *save* it, *comment* a result. Follow card on screen, not spoken.
7. "Stand tall" must look tall: knees straight, no foot below the mat, hands really touch the wall, chair or leg.

## Formats (rotate)
1. **Not like this** – one exercise, the common mistake first, then the fix.
2. **Self-test** – "Can you …?" → test → what to do if not → drill → test again.
3. **Routine** – 3 moves × 20 s, one word each.
4. **Myth vs fact** – only with two solid sources.

## Safety and facts (non-negotiable)
- Only common, low-risk drills (hip flexor stretch, cat-cow, thoracic rotation, 90/90, deep squat hold, hamstring floss, wall angels…).
- Cues must match standard physio / ACSM guidance; holds 20–60 s; never promise to cure pain or conditions.
- Caption always ends with: "Move within a pain-free range. Not medical advice."
- No medical claims, no diagnosis words, no "fix your back pain".

## Caption pattern
Hook line + emoji → 3 short cue lines → "Save this for your next desk break 📌" → follow line (rotate: "Follow @mobilityminute.daily for one minute of mobility a day." / "Your daily minute to move better. Follow @mobilityminute.daily.") → safety line → ≤5 hashtags (#mobility #stretching #deskworker #hipmobility #flexibility, vary).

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
   the account recognisable: pale 3D body, red muscles, teal studio, mint accent, same voice.
4. **Refresh what is not posted yet**: reels that are scheduled but not published are rebuilt with the improved tool if the result is clearly better, then swapped with
   `edit_post` (same slot). Published reels are never touched, deleted or posted again.
5. **New reels**: `list_posts` on channel `6b243690b77058c04000d6a0`, plan only the free days Sunday to Saturday, 17:30 Europe/Vienna, never more than 10 scheduled posts.
   The `status: scheduled` filter sometimes comes back empty although posts are scheduled: check again with a `dueAt` range and no status filter.
   7 per week: 2–3 Not like this, 2–3 Self-test, 1 Routine, 1 experiment (the hypothesis). No exercise of the last 14 days; rotate hips, upper back, shoulders, hamstrings,
   ankles, neck, wrists.
6. **Build**: `make.sh SCRIPT voice` → `stills` (look at the sheet, fix) → `all`. QA must PASS. Then look at the film strip and score 1–5: hook, clarity, anatomy, motion, sound,
   would-I-send-it. Average ≥ 4 and nothing below 3, otherwise fix it.
7. **Publish**: copy to `media/YYYY-MM-DD-mm-N-<slug>.mp4`, commit, push. `upload_asset` with the raw.githubusercontent.com URL (jsDelivr is rejected), attach `{video:{id, metadata:{thumbnailOffset: ms}}}`
   (cover = the strongest frame with the title, usually 1.2–2 s). Metadata `{instagram:{type:"reel",shouldShareToFeed:true,isAiGenerated:true}}`. Check with `get_post`.
8. Log in `posts.json` and `LEARNINGS.md`, push. Report to Leo in German (du, ≤ 10 lines): reels and days, numbers, what was improved, what did not work.
