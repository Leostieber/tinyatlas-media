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

**Voiceover: use the narrator voice named in `status.json` → `voice`. If it is null, make reels without voice (and with `isAiGenerated: false`).**
- Kokoro TTS (open weights, Apache-2.0), speed 1.0 – installed by `kit/setup_voice.sh`. Pass the voice as the 6th argument of `assemble.sh`.
- Write lines like someone talking, not reading: short, contractions, questions ("See this circle? More than half of all humans live inside it."). No numbers in digits, no lists of more than two names.
- Write `examples/<name>.voice.json` = `[[start_seconds, "line"], …]`: one short line per text phase, spoken from the
  phase start; the hook line starts at 0.25 s; last line is the follow CTA on the end card (e.g. "Follow for a new map every day.").
  `voice.py` speeds a line up (max 1.18) if it would run into the next one – if a line still overlaps, shorten it.
- Lines say the same as the on-screen text (shorter is fine), never extra claims.
- `./assemble.sh <name> <events.json> <bpm> <key> examples/<name>.voice.json` ducks the music under the voice.
- Instagram requires a label for realistic AI-generated audio: with a voiceover set `isAiGenerated: true` in the Buffer
  Instagram metadata.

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

## Rendering (kit/)

- `kit/lib.js`: canvas 1080×1920, fonts (Inter Display: `IDBlack`, `IDXBold`, `IDBold`, `IDSemi`), colours `C`
  (bg `#0A0F1F`, land `#26324D`, yellow `#FFC83D`, coral `#FF5D5D`, ice `#8FD8FF`, green `#3DDC97`),
  map data (`countries50`, `countries110`, `land110`, `byName`), easing, `headline` (rich text, `*word*` = accent),
  `chip`, `watermark`, `endCard`, `renderScene(out, frames, draw)`, `stillsOnly(prefix, frames, draw)`.
  A headline that starts at frame 0 is fully visible on frame 0 (cover).
- `kit/examples/`: the first three reels – copy one as the starting point for a new reel of the same format.
  - `reel1_truesize.js` (Map Lies: move Greenland to the equator, upright, Mercator, camera zoom)
  - `reel2_quiz.js` (Map Quiz: 3 shape rounds with countdown ring, reveal + locator globe, outro)
  - `reel3_circle.js` (World in 1 Map: orthographic globe, geoCircle, inside highlight, twist)
- Safe zones: keep text between y≈140 and y≈1500; nothing important in the right 140 px below y≈1000 (Instagram buttons)
  or below y≈1550 (caption).
- Workflow per reel: `node examples/<new>.js stills` → look at the PNGs → `node examples/<new>.js render`
  (writes `out/<name>_main.mp4` and `out/<name>_end.mp4`) → write `<name>.events.json` (sound effects in seconds:
  `whoosh`, `whoosh_long`, `pop`, `tick`, `ding`, `hit`, `riser`) → `./assemble.sh <name> <events.json> <bpm> <midi-key>`
  `examples/<name>.voice.json` → final `out/<name>.mp4` with music, voice and sound effects, -14 LUFS. Vary bpm (90–115) and key (52–62) between reels.
- Render the three reel types in parallel processes where possible; one full render per reel.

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
3. Engagement question or "Save this for…" + "Follow @tinyatlas.daily for …" (match the end card).
4. Hashtags: `#maps #geography` + up to 3 topic tags.

Never write `#` followed by a number in a caption ("Map Lies #2" turns `#2` into a hashtag): write "part 2". On screen `#2` is fine.

## posts.json schema

```json
{ "date": "2026-12-03", "slug": "map-lies-1-greenland", "format": "map-lies", "series": 1,
  "title": "…", "topic_keys": ["greenland", "africa", "mercator"], "file": "media/….mp4",
  "commit": "<sha>", "buffer_post_id": "…", "dueAt": "…", "caption": "…",
  "facts": [{ "claim": "…", "sources": ["url", "url"] }], "metrics": {} }
```
