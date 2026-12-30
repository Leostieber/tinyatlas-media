# Flexus Maximus – story reels ("Kultfigur", Leo, 28 Dec 2026)
Goal: he becomes famous as a person. First a sports coach, then more character with every week. "Sehr intensive Videos, die einen mitreißen." Leo wants to see intermediate results.
Generator: `tools/flexus_story.py`. Look, voice, music and dance as in PLAYBOOK version 5. Story reels are made one at a time and shown to Leo **before** they are scheduled. The nightly task goes on with coach reels and does not build story reels until this file says so.

## Who he is
- Two thousand years old, marble, stood alone on a cloud. Loud, vain, brave, cries easily (liquid gold), kind underneath. Boasts absurdly and believes it. Does not know the modern world and trains everything he finds.
- Running gags: golden tears · "you little stinker" · grandma is a vase · leg day · protein · he always ends up dancing · the city below the clouds.
- Slow change: training stays the main subject (Leo, 29 Dec: "dass wir nicht zu sehr vom training abschweifen am Anfang"). From 5 Jan at most one story episode a week (Leo, 30 Dec: "mehr trainingsfokus wenigrer story"), each with a real exercise and an open end that the next one answers. More only when Leo says so.

## Rules for the jokes with real people
Arnold Schwarzenegger and David Goggins are only named or alluded to in Flexus' own voice, as an obvious tall story. No rebuilt face, body double or imitated voice, no tag, nothing that looks like they take part or recommend something.
People in the interviews are invented characters, all adults. The women are statues too (caryatids from the temple) and give their answer freely; he takes a no with grace.

Since 29 Dec (Leo): the runner in the boats episode is addressed as "David", first name only; he stays an anonymous hooded figure.

## Episodes
| # | Episode | Needs | State |
|---|---|---|---|
| 1 | **I owe you an apology** (introduction, breakdown, name) | sad / sob / shock faces, golden tears, seat | approved by Leo (28 Dec) ; scheduled for 29 Dec 9:00 ("machs früher") |
| 2 | **He steals the camera**: grabs the lens, runs, turns it on the film crew | shaky selfie camera, crew of three (all called Kevin), film lamps | approved by Leo (29 Dec); scheduled for 30 Dec 9:00 (`story-2-camera`) |
| 3 | **I trained Arnold** | dumbbells, second scene as a "memory" relief | script |
| 4 | **I'm gonna carry the boats** | two boats, a lake, a duck, faceless hooded runner, marble road, real run and walk cycle | approved by Leo (29 Dec); scheduled for 31 Dec 9:00 (`story-4-boats`), version with "Good morning, David!" since 29 Dec |
| 5 | **Shopping for protein** | supermarket aisle, trolley, food | rendered, on hold: training first (Leo, 29 Dec); do not schedule without his OK |
| 6 | **What I take** (supplements) | shelf with jars | script, facts to be checked |
| 7 | **Street interview: best exercise?** | street with shops, microphone, Dave, Mia, Rosa (own voices), pigeon | approved by Leo (29 Dec); scheduled for 1 Jan 9:00 (`story-7-street`) |
| 8 | **Twenty push-ups on one finger for your number** | caryatids, one-finger push-up | script |
| 9 | **He breaks in for protein powder** (Leo, 29 Dec: "wo du in eine wohnung einbrichst, nach proteinpulver suchst, und dann sich dort eine familie aufregt und du sie dann ignorierst und ihnen zeigst wie sie endlich etwas entspannter durch atmungsübungen werden") | living room, family, tub of powder, breathing | rendered, on hold: training first (Leo, 29 Dec); do not schedule without his OK |
| 10 | **Last cigarette, New Year** (Leo, 29 Dec 01:24): his last cigarette, a beer and a nose of flour, then he says honestly how bad that is and stops together with us in 2027. Clearly flour from a bag marked FLOUR, ending in a huge sneeze; no line, no banknote. The turn has to be serious and warm | terrace at night, ashtray, beer mug, flour, sneeze cloud | approved by Leo (29 Dec); scheduled for 31 Dec 22:00 (`story-10-newyear`) |
| 11 | **Strong legs, ignore the glass** (Leo 29 Dec 10:44: glass only as a loop): squat, side lunge, calf raise; the glass falls beside him in slow motion and breaks after the last one | `glass`, `fling` + `slow` + `breaks`, pose `x_raise` | approved by Leo (29 Dec); scheduled for 3 Jan 9:00 (`story-11-glass`) |
| 12 | **Two seconds before impact** (cliffhanger): grandma's fist frozen in front of his face, he teaches the chin tuck, which is why the fist misses | poses `d_punch`, `x_chin`, `x_catch` | approved by Leo (29 Dec); scheduled for 4 Jan 9:00 (`story-12-fist`) |

## Scripts (first versions)
**3 Arnold.** "Arnold? Schwarzenegger? I trained him. He came to my temple and said: how do I get arms like you? I said: little one, stand still for two thousand years. He was impatient, so we did curls. Slow up, slower down, three sets. He still sends me postcards. Okay. I made up the postcards."
**4 Boats.** Runner in front. "Good morning! Who's gonna carry the boats? I AM gonna carry the boats! Both of them! And the lake! Your turn: grab two heavy bags, stand tall, walk forty steps, three times. Stay hard? I'm marble. I have no choice!"
**5 Shopping.** "Never go shopping hungry. I'm always hungry. Eggs, in. Greek yoghurt, obviously. Lentils, small, but warriors. Chicken, tuna, tofu, in. A cucumber? That is water in a costume. Some protein in every meal, mortal. Where do I pay with drachmas?"
**6 Supplements.** "People ask what I take. Creatine, three to five grams a day, it is well studied. Protein powder, only when food is not enough. Coffee, for my personality. And this one? Marble polish. Do not drink the marble polish. Food first, sleep first." Caption: not medical advice, ask a doctor with an illness, in pregnancy or with medication.
**7 Interview.** "Excuse me, mortal! Best exercise?" – "Uh, walking?" – "Walking! He walks! Respect." – "And you?" – "The plank." – "How long?" – "Ten seconds." – "I once planked for four hundred years." Ends with: "What is yours? Tell me in the comments."
**8 Number.** "If I do twenty push-ups on one finger, do I get your number?" – "You don't have a phone." – "… Eighteen, nineteen, twenty!" They swoon, golden hearts. – "Fine. It's seven." – "Seven what?" – "We are statues. There are only nine of us." A clear note on the picture: do not try this at home, normal push-ups shown first.

## What building episodes 1 and 2 taught
- New keys in `kit/figure3d.js`: `faces`, `tears`, `sob`, `root`, `run`, `hide`, `crew`, camera `fov` / `shake` / `local` / `roll`. The film crew is the character `jack`, three times the same: "This is Kevin. That is Kevin. And that is also Kevin."
- Running in the selfie view reads more like shaking; for episode 4 he has to be seen running from outside, full body.
- A frame with four bodies takes about 4.5 s per worker: a reel like episode 2 needs about 20 minutes on 4 cores. Render in the background, never in a call that can time out.
- `pip install playwright==1.63.0` if the container lacks the Python package (it must match the browser in /opt/pw-browsers).

## What building episodes 4 and 7 taught
- `run: {kind: "run"|"walk", arms: "keep"}` is the real stride (the old arm-only run stays for the selfie in episode 2). He runs on the spot; `road: {v: 430}` moves the marble road and the clouds. Seen from the side or from the front it reads at once.
- `carry` puts a prop on his hands or his head, `drop: "cue"` lets it fall from the sky and bounce. The duck and the pigeon are good running gags.
- Other people: `crew` with `look` "dave", "mia", "rosa" (clothes in `WEAR` in `scene.js`, heads in `human()` in `heads.js`, build in `person()` in `hero.js`). A new person = one line in each of the three. A guest speaks when the beat has `"voice": "kokoro:af_sarah"`, the crew member `talk: 1` and Flexus `talk: false`.
- Interview framing: two-shot az 4–14, guest az −34, Flexus az 44–54; the microphone below the chin, never in front of the mouth.
- Work on the next episode in the clone, render from a copy of `kit/` (render.js reads the code again after the 3D part).
