# Spielpause – playbook

Leo's third account, run by Claude. German, funny and cool participation games ("Mitmach-Spiele") inspired by interactive
music reels. No voice (Kokoro has no German): the music is the clock, the text cues tell viewers what to do.

## Account
- Instagram: @spielpause.mitmachen (@spielpause was taken), email luckyleostieber+spielpause@gmail.com (Leo's Gmail).
- Bio: Mitmach-Spiele für zwischendurch 🎮 / Halt den Takt, finde den Fehler, blinzel nicht. / Jeden Tag ein neues Spiel – wie viele schaffst du?
- Profile picture: `accounts/spielpause/avatar.png`. Creator account (Digital Creator).
- Buffer: org `6b0ef6170a8945177b6a615b`, channel `6b243914b77058c04000f4ed` (spielpause.mitmachen, connected 2026-12-17). This is the 3rd of 3 free Buffer channels.

## Game rules (Leo, 2026-12-17: "Takt-Duell" was pointless – no reason to pick a side, no reason to search, solution shown at once)
Every Spielpause reel must have:
1. **A clear task in the first second** (title + text band): what exactly the viewer must find, count or do.
2. **A visible timer** with music from frame 0 (ticks on the last 3 seconds).
3. **No solution in the video.** At "Zeit um!" the viewer is asked to comment the answer (a number / letter, so answers
   are checkable). The answer comes in the **next game** (`last_answer` shows it small at the end) → reason to follow.
4. A fair but not trivial difficulty: the clue must be findable by careful watching (pause / rewatch), never obvious.

## How a reel is made
- Module `kit/findgame.js` + music `kit/beatmusic.py`; build with `kit/beatmake.sh SCRIPT stills|all` (QA prints PASS/FAIL).
  (`kit/beatgame.js` = the old pick-a-side engine, not used any more.)
- Scripts in `accounts/spielpause/scripts/`. Brand block: `{"name":"Spielpause","handle":"@spielpause.mitmachen","accent":"#FFD23D","logo":"brands/spielpause_logo.js","follow":"FOLGEN"}`.
- findgame script: `chip` ("FINDE IHN #N"), `title`, `bpm` (120–132), `key`, `seed` (new crowd each game), `hidden_n`
  (middle rows, never at an edge, readable number), `last_answer` (e.g. "Nr. 22"), sections
  `{id, bars, parts, text, sub, timer, tick_last, final, drop}`. Text uses `*accent*`, no emoji in video text.
- Check difficulty with a beat strip (4 frames across one beat around the hidden one) before the full render.

## Formats (rotate; the first one exists, the others need engine work before use)
1. **Finde ihn** – 34 numbered dancers, one is always half a beat late. "Welche Nummer?"
2. **Zähl mit** – count how often something happens (claps, a colour flashing, one dancer jumping) → number in the comments.
3. **Finde den Fehler** – a grid of identical drawn objects, one differs slightly → its coordinate in the comments.
4. **Stopp bei 10,00** – a stopwatch runs; pause exactly at 10.00 and comment your time.
Harder variants: a smaller offset (quarter beat), more move types, two late dancers ("Finde beide").

## Caption pattern (German, du-Form)
Spielname + Emoji → one-line task ("Einer tanzt immer einen halben Schlag zu spät.") → comment prompt with the answer
format ("Welche Nummer? Schreib sie in die Kommentare 👀 Auflösung im nächsten Spiel.") → last game's answer if any → follow line (rotate: "Folg @spielpause.mitmachen für jeden Tag ein neues Spiel." /
"Jeden Tag ein Spiel für zwischendurch – folg @spielpause.mitmachen.") → ≤5 hashtags (#mitmachen #spiel #musik #challenge #spaß).

## Posting
Daily 19:00 Europe/Vienna (German-speaking audience, evening). Up to 10 scheduled posts in Buffer (free plan, per channel).
