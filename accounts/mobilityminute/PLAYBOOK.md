# Mobility Minute – playbook

Leo's second account, run by Claude. English, body mobility for people who sit a lot. One short follow-along routine a day.

## Account
- Instagram: @mobilityminute.daily ("Mobility Minute"), created 17 Dec 2026, email luckyleostieber+mobility@gmail.com (Leo's Gmail).
- Bio: 1-minute mobility for stiff hips, backs & shoulders / New follow-along routine every day 🧘 / Move better. No equipment. / Not medical advice.
- Profile picture: `accounts/mobilityminute/avatar.png`.
- Buffer: org `6b0ef6170a8945177b6a615b`, channel `6b243690b77058c04000d6a0` (mobilityminute.daily, Instagram business, connected 2026-12-17).

## How a reel is made
- Module `kit/figure.js` (animated mannequin, side view), poses in `kit/figure_poses.js`. Voice `af_heart`, speed 0.93.
- Scripts live in `accounts/mobilityminute/scripts/`, built with `kit/make.sh SCRIPT voice|stills|all` like Tiny Atlas.
- Brand block in every script: `{"name":"Mobility Minute","handle":"@mobilityminute.daily","accent":"#5CFFD2","logo":"brands/mobility_logo.js"}`.
- Beat directives: pose, to, reps, hold, focus, cue, verdict, timer, arrow, props, big, follow, flash, zoom (see the header of figure.js).
- New exercise = new poses in figure_poses.js first; check them on a pose sheet before scripting (side view must read clearly).

## Formats (rotate)
1. **Desk fix** – "Sitting all day? Do this" → one drill, 3 numbered cues, hold timer, one common mistake (✗ then ✓).
2. **Self-test** – "Can you do this?" (e.g. deep squat with heels down, toe touch, wall angel) → what it means → one drill to improve.
3. **Routine** – 3 moves × 20 s, each with one cue.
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
1. Setup: `cd kit && npm i && ./setup_voice.sh`. Read this playbook, `accounts/mobilityminute/posts.json`, the header of
   `kit/figure.js` and `kit/figure_poses.js`, and `skill/tiny-atlas-reels/SKILL.md` (same quality bar: voice from frame 0,
   no dead air, captions, loop, QA must PASS – only the topic, voice and module differ).
2. `list_posts` on channel `6b243690b77058c04000d6a0`: plan only the free days from Sunday to Saturday, 17:30 Europe/Vienna.
   Never more than 10 scheduled posts in this channel.
3. 7 reels per week: 3 Desk fix, 2 Self-test, 1 Routine, 1 Wildcard (best format of the last 2 weeks). No exercise that
   ran in the last 14 days (`posts.json`). Rotate body areas: hips, upper back, shoulders, hamstrings, ankles, neck, wrists.
4. New exercise → new poses in `figure_poses.js`, check them on a pose sheet (`node posesheet.js out/x.png pose+wallR:350@calf/near …`;
   props: +stool[:dx], +door:X, +wall:X, +wallR:X, +desk:X0:X1:H), side view must read clearly. `chin` nods only the face (chin tucks).
   Standing figure: zoom ≤ 1.0 on the cover/hook so the head and raised arms stay clear of the title. Focus the red
   target with `{muscle: 'hipFlexor'|'hamstring'|'quad'|'calf'|'glute'|'lowerBack'|'lats'|'chest'|'deltoid'|…, side}`.
5. Build: `./make.sh SCRIPT voice` → fix lines → `stills` → look at the sheet → `all` (QA PASS).
6. Upload: copy to `media/YYYY-MM-DD-mm-N-<slug>.mp4`, commit, push. Schedule with the **raw.githubusercontent.com** URL
   (`https://raw.githubusercontent.com/Leostieber/tinyatlas-media/<SHA>/media/<file>.mp4`); Buffer rejected the jsDelivr URL
   for this channel. Buffer's create_post needs an asset id: `upload_asset` with that raw URL, then attach `{video:{id}}`.
   Metadata `{instagram:{type:"reel",shouldShareToFeed:true,isAiGenerated:true}}`. Check with `get_post`.
   Before posting also run `python3 listen.py NAME mix` on the finished reel: music/whooshes can mask a beat's first consonant
   ("Knees" → "Ease"); rephrase such a line (the voice-only check can be 100 % while the mix is not).
7. Log in `posts.json`, push. Report to Leo in German (du, ≤ 8 lines).
