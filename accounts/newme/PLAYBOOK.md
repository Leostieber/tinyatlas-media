# New Me – playbook

Marketing account for Leo's iPhone app **New Me** (New Year's resolutions, one tick a day). Run by Claude. English.
Replaces Spielpause (German games) as of 2026-12-18: same Instagram account and Buffer channel, renamed.
Goal: a strong start now, a big push around New Year's Eve, as many App Store downloads as possible from January 1.

## Account
- Instagram: **@thenewme.app** (formerly @spielpause.mitmachen; @newmeapp was taken). Renamed 2026-12-18.
  Email luckyleostieber+spielpause@gmail.com. Display name "New Me | Resolution Tracker".
- Bio: `New year, new me – for real this time. / Pick your resolutions, tick them off daily, see what you gain. / iPhone app · launching January 1 👇` (set)
  (from launch: last line `Free on the App Store 👇` + link).
- Profile picture: `accounts/newme/avatar.png` (logo: black disc, four-colour progress ring, white tick).
- Buffer: org `6b0ef6170a8945177b6a615b`, channel `6b243914b77058c04000f4ed` (Buffer may still show the old name).

## The app (what reels may show and claim)
- Pick resolutions from 15 suggestions or your own; one reminder a day; tick off what you did today (or yesterday).
- Each habit shows what it adds up to: money saved (nicotine, alcohol), sugar skipped, pages and books, km walked,
  hours won back, water, plus streaks, a 5-week calendar, milestones and concrete tips. Stretching: a weekly reach test in cm.
- Quitting nicotine shows the WHO health timeline (20 min heart rate, 12 h carbon monoxide, 2–12 weeks circulation, 1 year
  heart disease risk about half). The daily reminder carries a progress line ("🚭 €128 saved. Keep it going.").
- Data stays on the phone. Light and dark mode. iPhone first.
- Real screenshots: `accounts/newme/screens/*.jpg` (date set to Fri, January 15, sample data). Use only these; never draw a
  fake app screen. Dark versions end in `-dark`.
- **App Store status lives in `accounts/newme/status.json`.** `app_store_url` null → "Launching January 1" / "link in bio soon".
  Set → "Free on the App Store – link in bio". Never claim the app is downloadable before `app_store_url` is set.

## Honesty rules (no exceptions)
- Numbers are simple arithmetic from an assumption that is shown on screen (e.g. "€8 a day" → €2,920 a year). See the table.
- No invented statistics ("92% fail…"), no fake reviews, testimonials, user counts, download counts or ratings, no fake
  urgency, no before/after bodies, no medical promises beyond the WHO lines above, no other brands, music or characters.
- No automatic liking, following, commenting or DMs.

## Number library (one year = 365 days)
| Habit | Assumption | Year |
|---|---|---|
| Quit nicotine | €8 a day | €2,920 |
| No alcohol | €5 a day | €1,825 |
| Less sugar | 30 g a day | ~11 kg ≈ 2,700 sugar cubes (4 g) |
| Read | 10 pages a day | 3,650 pages ≈ 12 books (300 pages) |
| Steps | 10,000 a day, 0.75 m a step | ~2,700 km |
| Screen time | 1 hour less a day | 365 h ≈ 15 days |
| Meditate | 10 min a day | ~61 hours |
| Language | 15 min a day | ~91 hours |
| Water | 2 L a day | 730 L |
| Stretch | 10 min a day | ~61 hours |

## How a reel is made
**Read `accounts/newme/CREATIVE_BRIEF.md` first and follow it for every reel** (Leo, 2026-12-18: the ads must be far more
gripping, emotional and simple, use proven marketing techniques and triggers, voiced, and sell the known problem).
Standard since 2026-12-18: **voiced story reels** (male voice blend `am_fenrir*0.6+am_michael*0.4`, speed 1.1,
`flow: true`, `voice_fx.drive 0.3`, sad rock music (`mood: "sad"`), illustrated person in `scene: "story"` for the first half, app from the
reveal on, "It's free" in every reel – see CREATIVE_BRIEF "Leo's direction") built with `kit/make.sh SCRIPT voice|stills|all`
(setup once: `cd kit && npm i && ./setup_voice.sh`). Script format: `beats` with `say` + scene fields (see `kit/promo.js`
header and `accounts/newme/scripts/2026-12-19-nm-1-trick-your-brain.script.json`). Mark the turn beat `reveal: true` – the
music stays filtered until then and drops in there. `cover: "split"` gives the Jan 1 / Jan 14 poster as cover frame.
Voiced reels are posted with `isAiGenerated: true`.
The older music-only mode (`sections`, `kit/beatmake.sh`) is only for pure game reels.

- Module `kit/promo.js` (scenes `stat`, `phone`, `words`, `pick`, `end` – see its header) + music `kit/beatmusic.py`.
  Build with `kit/beatmake.sh SCRIPT stills|all`; QA must print PASS. Scripts in `accounts/newme/scripts/`.
- Brand block: `{"name":"New Me","handle":"@thenewme.app","accent":"#FF6A3D","logo":"brands/newme_logo.js","follow":"FOLLOW"}`
  (use the handle from `status.json`).
- Every reel: hook in the first second (a big number counting, or a question), music from frame 0, 13–24 s,
  one idea per reel, real app screens, ends on the `end` scene (logo, line, pill, follow chip). Text in sentence case,
  `*word*` for the accent colour, no emoji in video text. Habit colours: nicotine #FF6A3D, sugar #F43F5E, stretch #8B5CF6,
  water #3B82F6, steps #14B8A6, workout #F59E0B, read #6366F1, meditate #06B6D4, journal #EC4899, language #0EA5E9,
  sleep #4F46E5, alcohol #BE123C, early #EAB308, call #22C55E. Black #0B0B0D and white for everything else.
- Look at the stills sheet before the full render; fix overlaps, text under the phone, unreadable screens.

## Formats (rotate)
1. **Year in numbers** – 1 habit per reel: label → big number counting up → assumption → the habit's detail screen → end.
   Or the 4-habit mix (first post, 2026-12-19).
2. **How it works in 10 seconds** – `phone` scenes: pick → tune → Today ticking → detail → end.
3. **Pick your resolution** – `pick` scene flickers through resolutions: "Screenshot now. That's your 2027 resolution."
   → comment prompt. Then its year number.
4. **Countdown** – `words`: "*12* days to New Me" + one concrete tip from the app (tips are in the app's `src/kinds.js`,
   copied below) → phone → end.
5. **Tip** – one concrete tip for one resolution, big type, then the app screen with the tips list.
6. **From launch:** "Day N" – "Still going? Day 5 of 2027." + what N days add up to + "Free on the App Store".

Tips (from the app): cravings pass within minutes – water, short walk, wait it out · swap soft drinks for sparkling water
with lemon · sugar hides as glucose syrup, dextrose, maltose · warm up before stretching, hold 20–30 s, never bounce ·
keep a bottle in sight · get off one stop early · leave your book where your phone usually lies · move social apps off
the home screen, charge the phone outside the bedroom · make it tiny: a two-minute version still counts · tie it to
something you already do · never miss twice.

## Campaign calendar (Europe/Vienna)
- **Phase 1 – teaser (Dec 19–26):** daily 19:00. Mix: 3 Year in numbers, 1 How it works, 1 Pick, 2 Countdown/Tip.
  Countdown starts Dec 20 ("12 days to New Me").
- **Phase 2 – countdown (Dec 27–31):** daily 19:00 countdown reels; Dec 31 two posts: 12:00 "Pick your resolution"
  and 19:00 "Tonight it starts" (How it works, "set up New Me before midnight").
- **Phase 3 – launch (Jan 1–10):** Jan 1 10:00 launch reel ("It's here" only if `app_store_url` is set, otherwise
  "Almost there – follow for the link"); then daily 19:00 "Day N" + Year in numbers + How it works.
- **After Jan 10:** 5 reels a week at 19:00 (skip Tue and Thu).
- Never more than 10 scheduled posts in the channel.

## Caption pattern (English)
Hook line with one emoji → 2–4 short lines with the numbers (each with its assumption) → "New Me counts it for you. One tick a day."
→ status line (before launch: "Launching January 1." / after: "Free on the App Store – link in bio.") → comment prompt
("Which one are you starting with?") → "Follow @thenewme.app so you're ready on January 1." → ≤5 hashtags
(#newyearsresolution #newyearnewme #habittracker #resolutions #2027goals). No "#1"-style numbers (write "Day 1").

## Posting
Buffer `create_post` with `assets: [{"video": {"id": null, "url": RAW_URL}}]` – the raw.githubusercontent.com URL of the
pushed file at its commit SHA (`upload_asset` is not permitted on this Buffer connection), `schedulingType` automatic,
`mode` customScheduled, metadata
`{instagram:{type:"reel",shouldShareToFeed:true,isAiGenerated:true}}` (voiced; `false` only for music-only reels), `dueAt` with +01:00. Check with `get_post`.
Log every post in `accounts/newme/posts.json`.

## Weekly routine (scheduled task "New Me Wochenpaket", Sundays)
1. `cd kit && npm i`. Read this playbook, `status.json`, `posts.json`, the header of `kit/promo.js`.
2. `list_posts` on the channel: plan only the free slots from today (Sunday) to Saturday per the calendar above.
3. Write the week's scripts (vary formats, habits, colours, bpm 118–128, key), `stills` → look → fix → `all` (PASS).
4. Push media, schedule, `get_post`, log in `posts.json`, push.
5. Short German summary for Leo (≤ 8 lines): what comes when, best reel of last week with numbers, anything Leo must do
   (rename, App Store link, bio link).

## Format B – glow3d (3D gravity grid), added 2026-12-18
Leo liked a 3D reel style (glowing figure in a dark violet grid world, big word-by-word captions, cuts on every line).
Own version: `kit/glow3d/` (three.js in headless Chromium). Reference script: `scripts/2026-12-20-nm-2-heavier.script.json`
("Your phone weighs about two hundred grams…" – phone bends the grid, a tiny habit cube grows heavier, the figure rolls to it).
- Build: narrate with `kit/make.sh SCRIPT voice`, then `python3 glow3d/render3d.py SCRIPT stills` (look at `out/NAME_sheet.jpg`),
  then `python3 glow3d/render3d.py SCRIPT render && ./finish.sh NAME SCRIPT && python3 qa.py NAME` (≈7 min render).
- Shots live in `glow3d/scene.js` (`camera()` per beat id, `figureState()`, wells): a new story means new shots there.
- Same rules: same voice, sad rock, "It's free", no app/brand until the reveal beat, own story (never copy the reference's script or music).
