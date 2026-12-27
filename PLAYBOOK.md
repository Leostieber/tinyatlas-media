# Tiny Atlas – Playbook for the weekly reel run

This file is the brief for the scheduled weekly run that builds and schedules Tiny Atlas reels.
Owner: Leo (GitHub `Leostieber`). Leo wants the account to run **fully automatically**: no previews,
no approvals. He only gets a short summary afterwards. Write reports to Leo in **German** (du-Form, short).

## Leo's direction (27 Dec 2026, standing)

"Bitte jede Woche immer alle Videos anpassen mit neuen KI-Fähigkeiten und besseren Animationen und Selbstreflexion, wir wollen eine große
Reichweite." Said for Mobility Minute; the same evening Leo confirmed that the weekly run of Tiny Atlas works the same way.
→ Every week: look honestly at the own work, improve the tool, then make that week's reels with it. Never just repeat last week.

## Account facts

| What | Value |
|---|---|
| Instagram | `@tinyatlas.daily` – name "Tiny Atlas \| Daily Maps" (Business account) |
| Buffer organization | `6b0ef6170a8945177b6a615b` ("My organization") |
| Buffer Instagram channel | `6b0efc1d8541f09ecb0bcec8` (may still be listed under its old name `alpenchalet.grossarl`) |
| Buffer plan | Free: max **10 scheduled posts** at a time. No custom covers, no first comments. |
| Timezone | Europe/Vienna (UTC+1 in winter, UTC+2 from the last Sunday in March to the last Sunday in October) |
| Posting slot | **18:30 Europe/Vienna, one reel per day** |
| Media host | this repo, served by jsDelivr: `https://cdn.jsdelivr.net/gh/Leostieber/tinyatlas-media@<COMMIT_SHA>/media/<file>.mp4` |
| Reel archive page | Claude artifact "Tiny Atlas Reels" (slug `2f60724d-f74e-4442-a5d3-45d83b9aa57e`, public). Optional to update. |

**Never touch** the 9 old Buffer drafts created on 2026-12-01 (chalet / Schloss Pesenbach posts). Never delete sent posts.
Do not post to any other channel. No liking, following or commenting automation of any kind.

## Weekly run – step by step

The run happens on Sunday morning and fills **Sunday to Saturday** (7 reels, one per day at 18:30).
The very first run (Sunday 2026-12-06) must include **Map Lies #2** – Map Lies #1's end card promises it.

0. **Check `status.json`**: if `account_renamed` is false, the Instagram account still has its old name. Then build and
   upload everything as usual, but create the Buffer posts with `saveToDraft: true` (not scheduled) and open the report
   with: "Der Account heißt noch nicht @tinyatlas.daily – bitte umbenennen und mir ‚fertig‘ schreiben, dann gehen die Reels raus."
1. **Set up**: clone this repo (shallow), `cd kit && npm i && ./setup_voice.sh`. Check `ffmpeg`, `python3` with numpy + scipy.
2. **Read** `posts.json` (everything already posted: formats, topics, series numbers, countries used).
3. **Review performance**: `list_posts` for the channel, status `sent`, last 14 days, `includeMetrics: true`.
   Record views/reach, likes, comments, shares, saves into `posts.json` (field `metrics`). Note which format
   did best. From week 3 on, shift the format mix toward what gets the most reach + shares + saves.
   **Self-reflection:** also compute watch time ÷ length, sends ÷ reach, likes ÷ reach. Watch the best and the weakest reel of last week as
   film strips and be strict: Would I have stopped? Clear without sound? Anything wrong, empty, too small, hidden, or boring for more than two
   seconds? (QA PASS does not answer that.) Was last week's hypothesis right? Write the answer and one new, measurable hypothesis into
   *Learnings*. Differences between a few reels are often chance: say so.
   **Upgrade:** at least one visible improvement every week (animation, camera, light, scene, sound, hook). Check what is new in this session's
   tools and libraries and what currently works for map reels, test it on stills, document it in the skill. Keep what people recognise: the 3D
   planet, Fenrir, the big two-line title.
   **Refresh:** reels that are scheduled but not posted are rebuilt when the new version is clearly better and swapped with `edit_post` in the
   same slot. Published reels stay untouched. Special reels agreed with Leo keep their content.
4. **Check Buffer** (`list_posts` with a `dueAt` range and no status filter; the filter `scheduled` came back empty on 20 Dec although a
   post was scheduled): never exceed 10 scheduled posts. Skip days already filled.
5. **Plan the week** (see Formats): first `ready.json`, then new reels for the free days. New topics only – nothing that repeats a topic or country set in `posts.json`.
6. **Fact-check** every on-screen claim (see Facts). Drop any topic that can't be verified cleanly.
7. **Build** each reel with the kit (see Rendering). Draw stills first and **look at them** before the full render.
8. **Upload**: copy each final mp4 to `media/YYYY-MM-DD-<slug>.mp4`, commit, push to `main`, take the commit SHA.
9. **Schedule** each reel in Buffer (see Buffer post) for its day at 18:30.
   After creating, call `get_post` and check there is no `error`. If Buffer rejects a video, retry once with the
   raw URL `https://raw.githubusercontent.com/Leostieber/tinyatlas-media/<SHA>/media/<file>.mp4`; if it still fails, skip it and report.
   jsDelivr only serves files up to 20 MB: for a bigger reel use the raw URL straight away.
10. **Log** every reel in `posts.json` (schema below), commit + push.
11. **Report** to Leo in German: the 7 titles with dates, last week's best reel (with numbers), anything that failed.

If something breaks (render error, Buffer error, unverifiable fact), skip that reel rather than posting something wrong.

## Formats (new mix since Sunday 27 Dec 2026, Leo's request of 22 Dec)

9:16, 1080×1920, 30 fps, 18–28 s (quiz up to 36 s), English, calm narration v2, 3D stage. Details in the skill.

| Per week | Format | Scene |
|---|---|---|
| 2 | **Map Lies #N** – the wall map rolls up into the globe (best reach, keep numbering from `posts.json`) | planet |
| 1 | **Earth, but 3D** | planet |
| 1 | **To scale** (how deep, how high) | dive |
| 1 | **100 people** | crowd |
| 1 | **Quiz from space** | planet |
| 1 | **Wildcard**: best format of the last two weeks with a new topic, or the first reel of a new scene | any |

Order: never the same scene two days in a row, the bright stage or the ocean between two space reels. A special reel Leo has asked for
(e.g. "Pick a side") replaces the quiz of that week.

**`ready.json` first:** it lists finished, checked reels with caption and sources that only need a date. Schedule these first, then build
the missing days. Remove an entry once it is scheduled.

Topic ideas (fact-check before use):
- Earth, but 3D: every planet between Earth and the Moon; all the air as a ball; the night side and its lights; the real shape of the
  sea floor when the water is gone; the Moon at its true distance.
- To scale: Mauna Kea from foot to top next to Everest; the deepest hole ever drilled; how thin the air is that we live in; Lake Baikal;
  how high planes, balloons and the space station fly.
- 100 people: city and countryside; young and old; who lives by the sea; which half of the planet; first languages.
- Map Lies: Canada shrinking on the globe; Scandinavia laid over Madagascar; how many countries fit into Africa side by side; Svalbard and
  Sri Lanka; why flight routes look curved on a flat map.

## Facts

- Every number and claim on screen needs **two independent reputable sources** (WebSearch; e.g. Wikipedia + an
  official/statistical source or major publication). Note the sources in `posts.json`.
- Geometry you can compute yourself (areas with `d3.geoArea × 6371²`, distances with `d3.geoDistance × 6371`,
  "which countries are inside") – compute it from the data and state it conservatively (round down, "more than").
- Prefer stable facts over fast-changing ones. Say "about"/"more than" where sources differ.

**Avoid topics**: disputed borders/territories (Kashmir, Taiwan, Crimea and other occupied areas, Western Sahara,
Israel/Palestine, South China Sea claims…), wars and conflicts, disasters and deaths, politics and elections,
religion, comparisons of ethnic groups, anything about real private persons, national flags, logos, copyrighted
images or music. If a country's border is disputed in the data, don't feature that country's outline.
In the map data Crimea belongs to Russia, so Ukraine's (and Russia's) outline counts as disputed: don't highlight the
"Europe" region or either country; use labels instead. Prefer figures every source agrees on (e.g. Indonesia: say
"more than 14,000 islands" – official named count 14,572 – not "17,000+").

## Rendering (kit/)

`kit/make.sh SCRIPT voice | stills | frame:3.2,7.5 | all` does everything for scripts with `"narration": 2`:
- `narrate2.py` – one calm take, pauses at punctuation, word cues → `out/NAME.timeline.json`
- `world3d/` – 3D stage (three.js in headless Chromium, two workers, 5–12 min per reel): `stage.js` + scenes `planet.js`, `dive.js`, `crowd.js`
- `sound3.py`, `finish3.sh` – calm music by mood, effects on the picture, voice in front, -14 LUFS
- `listen.py`, `qa3.py` – speech recogniser and quality gate; `out/NAME_film.jpg` = film strip of the finished reel
- Reference scripts: `scripts/reference/`. Imagery in `kit/data/planet/` is NASA (public domain), clouds are generated.
- Old pipeline without `"narration": 2` (`narrate.py`, `engine.js`, `finish.sh`, `qa.py`): other accounts still use it, don't change it.

## Buffer post

```
create_post(
  channelId: "6b0efc1d8541f09ecb0bcec8", schedulingType: "automatic", mode: "customScheduled",
  dueAt: "<YYYY-MM-DD>T18:30:00+01:00"   # +02:00 in summer time
  text: <caption>,
  assets: [{ video: { url: "https://cdn.jsdelivr.net/gh/Leostieber/tinyatlas-media@<SHA>/media/<file>.mp4" } }],
  metadata: { instagram: { type: "reel", shouldShareToFeed: true, isAiGenerated: <true if voiceover> } }
)
```

Caption pattern (English, ≤ 5 hashtags, emojis sparingly):
1. Hook line restating the reveal (with one emoji).
2. One or two sentences of context (verified facts only).
3. Engagement question or "Save this for…", then a follow line from the rotation in the skill ("Caption follow line"), then the series hook if any.
4. Hashtags: `#maps #geography` + up to 3 topic tags.

Never write `#` followed by a number in a caption ("Map Lies #2" turns `#2` into a hashtag): write "part 2". On screen `#2` is fine.

If `create_post` / `edit_post` asks for an asset id instead of a URL: `upload_asset` with the public URL first, then attach
`{ video: { id, metadata: { thumbnailOffset: <ms> } } }`. `thumbnailOffset` picks the cover frame.

## posts.json schema

```json
{ "date": "2026-12-03", "slug": "map-lies-1-greenland", "format": "map-lies", "series": 1,
  "title": "…", "topic_keys": ["greenland", "africa", "mercator"], "file": "media/….mp4",
  "commit": "<sha>", "buffer_post_id": "…", "dueAt": "…", "caption": "…",
  "facts": [{ "claim": "…", "sources": ["url", "url"] }], "metrics": {} }
```

## Learnings (update every weekly run)

- 2026-12-27, fourth week (metrics as of 26 Dec 17:18 UTC): Map Lies stay on top: #8 South America east of Detroit 1,433 views / 1,131 reach
  (best of the week), #9 Algeria 1,346 views with 10 likes, #7 Peru now 1,486. World in 1 Map stays bimodal: antipodes 1,347, water
  hemisphere 417. Map Quiz #6 416. **Pick a side #1 (Iceland vs Cuba) flopped: 207 views, 0 likes, 0 comments** – the participation idea
  did not bring comments, so it does not become a weekly slot. Comments are still almost zero on every format.
- 2026-12-27, run: the weekly task prompt still lists the old mix (2 Map Lies, 2 Map Quiz, 2 World in 1 Map, 1 Wildcard). This run used
  the 3D mix of this playbook (Leo's request of 22 Dec): Earth 3D, To scale and 100 people stand in for World in 1 Map, Quiz from space for
  Map Quiz. Week: water ball, 100 people, Map Lies #11, ocean depth (all from ready.json), Map Quiz #7 from space, To scale #2 Mauna Kea,
  Map Lies #12 Canada vs Australia. First week of the new formats: compare their views, watch time and comments next Sunday.
- 2026-12-27, kit: the speech recogniser archive now ships `encoder.int8.weights` separately; setup_voice.sh copies it and warns if the
  recogniser does not load (without it qa3 stopped silently after six checks). qa3's caption check now counts the spoken countdown
  numbers as the word before (quiz answers failed with +1.9 s). dive.js: `snow` (snow line), `murk` + `murk_<id>` (the part of a
  mountain below sea level stays see-through until the camera dives), and the unlit headlight cone is hidden: with the sub hidden and
  `subx` far from -0.08 it produced invalid pixels that the bloom smeared into a black frame. stage.js: `shade` on `big` marks (dark
  spot behind a number on a bright picture, e.g. Arctic ice). finish3.sh: limiter 0.79 instead of 0.83 (AAC overshoot gave -0.3 dBFS).
- 2026-12-27: jsDelivr is not reachable from the sandbox shell (proxy 403), but Buffer fetches the video fine; check
  that the `create_post` result shows the right `durationMs` and no `error`.

- 2026-12-22, Leo: narration sometimes too fast, pauses in the wrong places, sound not matching the picture; animation boring, always only
  maps. Rebuilt from scratch (skill version 3). Measured on the reels of 20–26 Dec: full stops 0.10 s, pace 2.3–4.2 words/s within one reel,
  clipped first consonants, stray noises after every countdown number. All fixed in narrate2.py and checked by a speech recogniser.
  From 27 Dec compare the new formats with the old Map Lies average (about 1,400 views, 8.8 s average watch time): watch time and
  comments are the numbers to beat. South America / Detroit (Map Lies #8) reached 1,432 views in a day, the water hemisphere 300.
- 2026-12-10, first 7 reels: Map Lies and World in 1 Map reach about 1,000–1,500 views each; Map Quizzes only about 130–180.
  Best so far: Map Lies #3 Indonesia (1,413 views, 13.5 s average watch time of 17.4 s).
  Proposed to Leo on 2026-12-10, not active until the weekly task prompt says so: at most 1 quiz per week until a quiz
  passes 500 views, free slot to Map Lies / World in 1 Map.
- Countdown in quizzes is now metronomic (one number per second, see skill). Leo found the old one too fast and oddly paused.
- Proposed to Leo on 2026-12-10, not active until the weekly task prompt says so: posting time test, alternate 18:30 (US midday, Europe evening) and 01:30 Europe/Vienna (US evening,
  19:30 New York). Compare reach after 48 h within the same format; after two weeks keep the better slot.
- 2026-12-13, second week (metrics as of 13 Dec 05:00 UTC): every voiced Map Lies passed 1,000 views (Brazil 1,506 views /
  1,185 reach, Indonesia 1,421 with 20 likes, 2 saves and 13.5 s average watch time, Rome–New York 1,396 within ~11 h).
  World in 1 Map is mixed: Point Nemo 1,259, but the Moon reel only 113 and the circle 159. Quizzes stay at 120–176.
  Comments are 0 on every post, shares 1 and saves 3 in total: the reels get watched but not yet passed on.
  The quiz cap and the posting-time test are still only proposals: the weekly prompt of 13 Dec asked for 2 quizzes at 18:30.
- 2026-12-13, craft: Fenrir runs ~3.3 words/s on short words (cut words, `gap_after` 0.25 or speed 1.0). A `whip` smears labels.
  Quiz reels whose first silhouette is big (Canada) failed the loop check, so the engine now fades the opening silhouette back
  in at the end. New: meridian lines (`line: {lon}`), part "Mainland Norway". Countries with claimed territory outside their
  outline (Argentina, Japan, China, India …) are only labelled, never highlighted.
- 2026-12-10: Leo wants the countries guessed in quizzes to stay marked until all are done. Since Map Quiz #3 the globe keeps
  all found countries in teal with a "N/193 FOUND" counter (pool: UN member states). See the skill, Map Quiz.
- 2026-12-13: Leo asked for much better animations ("richtig gut"). New look in the engine: relief on all land, 3D tiles
  for highlights (with `depth`), reveal bursts, light sweeps on hero text, countdown digits. The six reels of 14–19 Dec were
  re-rendered with it. Watch whether average watch time and likes move against the week before.
- 2026-12-20, third week (metrics as of 19 Dec 21:59 UTC): Map Lies stay on top: #5 Alaska 1,356 views, #6 Chile 1,345 (11 likes),
  #7 Peru 1,469 views / 1,202 reach only ~4.5 h after posting. Kiribati (World in 1 Map) 1,201 views with 24.0 s average watch time on a
  16.6 s reel (rewatches) and 382 watch minutes, the most of any reel so far. Map Quiz #5 (giants) 590 views: the first quiz above 500
  (the threshold of the proposed quiz cap), so the theme was repeated in Map Quiz #6. Enclaves 191 views, Quiz #4 176. Reach is bimodal:
  a reel either gets pushed (~1,000–1,500) or stays at ~100–200. Comments still almost zero, shares 0–1 per reel.
- 2026-12-20, craft: new engine features: `"Antipode of X"` as a highlight (mirror image straight through the Earth), `quiz.shape` (silhouette
  without far-off islands, e.g. "Australia and Tasmania"), part "Mainland New Zealand". The opening quiz silhouette is no longer faded in
  after the cover frame (it flickered and failed the loop check). For a true-size move over a very long distance, pre-move the country
  during a split-screen beat (not drawn) so the visible slide is short and readable (Map Lies #10).
- 2026-12-17: Leo liked an interactive music reel (pick a side, hidden detail, 282 comments). Test: "Pick a side #1" (Iceland vs
  Cuba) on Tue 22 Dec replaces one Map Quiz. The weekly task now skips days that already have a scheduled reel. Compare
  comments and shares against the Map Lies average; if it wins, make it a weekly slot.

