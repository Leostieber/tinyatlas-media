# Tiny Atlas – Playbook for the weekly reel run

This file is the brief for the scheduled weekly run that builds and schedules Tiny Atlas reels.
Owner: Leo (GitHub `Leostieber`). Leo wants the account to run **fully automatically**: no previews,
no approvals. He only gets a short summary afterwards. Write reports to Leo in **German** (du-Form, short).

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
4. **Check Buffer** (`list_posts` status `scheduled`): never exceed 10 scheduled posts. Skip days already filled.
5. **Plan 7 reels** (see Formats). New topics only – nothing that repeats a topic or country set in `posts.json`.
6. **Fact-check** every on-screen claim (see Facts). Drop any topic that can't be verified cleanly.
7. **Build** each reel with the kit (see Rendering). Draw stills first and **look at them** before the full render.
8. **Upload**: copy each final mp4 to `media/YYYY-MM-DD-<slug>.mp4`, commit, push to `main`, take the commit SHA.
9. **Schedule** each reel in Buffer (see Buffer post) for its day at 18:30.
   After creating, call `get_post` and check there is no `error`. If Buffer rejects a video, retry once with the
   raw URL `https://raw.githubusercontent.com/Leostieber/tinyatlas-media/<SHA>/media/<file>.mp4`; if it still fails, skip it and report.
10. **Log** every reel in `posts.json` (schema below), commit + push.
11. **Report** to Leo in German: the 7 titles with dates, last week's best reel (with numbers), anything that failed.

If something breaks (render error, Buffer error, unverifiable fact), skip that reel rather than posting something wrong.

## Formats (rotate; default mix per week)

All reels: 9:16, 1080×1920, 30 fps, **15–25 s** including a 3.2 s end card. English. Hook readable in the first second.

| Format | Per week | Chip | What it is |
|---|---|---|---|
| **Map Lies #N** | 2 | `MAP LIES #N` | A common map misconception, revealed with a transformation (true-size move, projection morph, overlay at the same scale). End card: "Follow for *Map Lies #N+1*". Continue numbering from `posts.json`. |
| **Map Quiz** | 2 | `MAP QUIZ` | 3 rounds EASY / MEDIUM / HARD with a 3 s countdown and a reveal (shape quiz, "which is bigger?", "which country is this capital in?" …). Outro: "How many did you get? Drop your score in the comments." End card: "Follow for a *map quiz* every day". |
| **World in 1 Map** | 2 | `WORLD IN 1 MAP` | One surprising fact shown on one map/globe (population, extremes, distances, "countries that …"). Build to a twist at the end. |
| **Wildcard** | 1 | – | Repeat the best-performing format of the last 2 weeks with a new topic. |

**How a reel is made (since 2026-12-03): the voice-first pipeline in the skill `tiny-atlas-reels`.**
Its full text is in `skill/tiny-atlas-reels/SKILL.md` – read it before building anything. In short: script in beats →
`kit/make.sh SCRIPT voice` (Fenrir narration, no dead air) → `show` directives → `make.sh SCRIPT stills` (review the sheet) →
`make.sh SCRIPT all` (render + mix + `qa.py`, every check must pass). Voice = `status.json` → `voice` (`am_fenrir`, Leo's choice);
with a voice set `isAiGenerated: true` in Buffer (Instagram requires the AI label for realistic generated audio).

Retention and follow drivers to use every time:
- **Hook**: a bold claim or question on frame 0. Frame 0 is the Instagram cover – it must show the hook and the map, no fade-in.
- **Open loop**: something the viewer waits for (countdown, "watch what happens at the equator", twist at the end).
- **Series**: numbered series + end card that names the next part. Only promise a part that is in this batch or the next.
- **End card** (`L.endCard`): logo, CTA line, pulsing FOLLOW button, handle. Always.
- **Watermark** handle at the top (`L.watermark`) so re-shares lead back.

Idea backlog (each must still be fact-checked before use): Russia vs Africa at the equator; Australia's
east–west width vs the Moon's diameter; Alaska moved next to the contiguous USA; how many UKs fit into Texas;
quiz: which is bigger (pairs); countries the equator crosses; countries with only one land neighbour;
the most remote capital; Europe placed over the USA at the same scale; island shape quiz.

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

Use the voice-first pipeline described in `skill/tiny-atlas-reels/SKILL.md`:
- `kit/narrate.py` – beat script → continuous Fenrir voice + word-timed `out/NAME.timeline.json`
- `kit/engine.js` + `kit/fx.js` – globe/map engine driven by `show` directives (lit globe, shadowed map, glow highlights,
  word-synced captions, cover poster, follow card, loop, grain); custom modules for special ideas
- `kit/render.js` – stills + contact sheet for review, or the silent picture
- `kit/finish.sh` + `kit/sound.py` – music with a drop on the reveal, automatic sound design, voice ducking, -14 LUFS
- `kit/qa.py` – quality gate (dead air, frozen picture, cover, length, loudness)
- `kit/make.sh SCRIPT voice|stills|all` – all of the above in one command; templates in `kit/templates/`
- Legacy (first three reels, no voice): `kit/examples/reel*.js`, `kit/assemble.sh`, `kit/voice.py` – don't use for new reels.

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

## posts.json schema

```json
{ "date": "2026-12-03", "slug": "map-lies-1-greenland", "format": "map-lies", "series": 1,
  "title": "…", "topic_keys": ["greenland", "africa", "mercator"], "file": "media/….mp4",
  "commit": "<sha>", "buffer_post_id": "…", "dueAt": "…", "caption": "…",
  "facts": [{ "claim": "…", "sources": ["url", "url"] }], "metrics": {} }
```

## Learnings (update every weekly run)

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

