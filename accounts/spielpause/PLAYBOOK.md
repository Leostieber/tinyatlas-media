# Spielpause – playbook

Leo's third account, run by Claude. German, funny and cool participation games ("Mitmach-Spiele") inspired by interactive
music reels. No voice (Kokoro has no German): the music is the clock, the text cues tell viewers what to do.

## Account
- Instagram: @spielpause.mitmachen (@spielpause was taken), email luckyleostieber+spielpause@gmail.com (Leo's Gmail).
- Bio: Mitmach-Spiele für zwischendurch 🎮 / Halt den Takt, finde den Fehler, blinzel nicht. / Jeden Tag ein neues Spiel – wie viele schaffst du?
- Profile picture: `accounts/spielpause/avatar.png`. Creator account (Digital Creator).
- Buffer: org `6b0ef6170a8945177b6a615b`, channel `6b243914b77058c04000f4ed` (spielpause.mitmachen, connected 2026-12-17). This is the 3rd of 3 free Buffer channels.

## How a reel is made
- Module `kit/beatgame.js` + music `kit/beatmusic.py`; build with `kit/beatmake.sh SCRIPT stills|all` (QA prints PASS/FAIL).
- Scripts in `accounts/spielpause/scripts/`. Brand block: `{"name":"Spielpause","handle":"@spielpause.mitmachen","accent":"#FFD23D","logo":"brands/spielpause_logo.js","follow":"FOLGEN"}`.
- Sections: `{id, bars, parts:[pad|drums|drums_soft|bass|switch|lead|riser], lit:none|left|right|switch|both|both_soft, text, sub, accent:left|right, countdown, drop, reveal:"hidden"}`.
  Text uses `*accent*`. No emoji in video text (the font has none).
- **The groove runs from frame 0** – no quiet intro; every section keeps drums/bass/hats going (`drums_soft`, `bass_soft`, `hats`).
- Every game has a **hidden detail** for the rewatch that is *hard* to spot (Leo: a dancer who simply never stops was too easy).
  Default: one person dances exactly like everyone else but half a beat late; every dancer has a little timing jitter and idle nodding,
  so only careful viewers catch it. Place `hidden` {side,row,x} in the middle rows, never at an edge, and move it each time.
  Reveal text asks for the second they spotted it (comments).

## Formats (rotate; vary bpm 114–128, key, colours, order of sides, hidden position)
1. **Takt-Duell** – pick a side, move only with your instrument, switch, freeze + countdown, drop, hidden reveal.
2. **Gegenteil-Modus** – "Beweg dich nur, wenn deine Seite NICHT leuchtet" (same engine, inverted cues).
3. **Nur zählen** – "Zähl die Klatscher" (claps only in one bar), answer at the end; comments with the number.
4. Planned (needs engine work): Finde den Fehler, Nicht blinzeln, Wer bewegt sich zuerst.

## Caption pattern (German, du-Form)
Spielname + Emoji → one-line challenge ("Bleib auf deiner Seite und beweg dich nur im Takt.") → question for comments
("Links oder rechts? Und hast du den Typen gesehen? 👀") → follow line (rotate: "Folg @spielpause.mitmachen für jeden Tag ein neues Spiel." /
"Jeden Tag ein Spiel für zwischendurch – folg @spielpause.mitmachen.") → ≤5 hashtags (#mitmachen #spiel #musik #challenge #spaß).

## Posting
Daily 19:00 Europe/Vienna (German-speaking audience, evening). Up to 10 scheduled posts in Buffer (free plan, per channel).
