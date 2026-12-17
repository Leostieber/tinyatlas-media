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
