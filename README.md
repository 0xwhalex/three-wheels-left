# THREE WHEELS LEFT — every hit knocks a wheel off

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/0xwhalex/three-wheels-left/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/0xwhalex/three-wheels-left/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

**24 circuits · 16 karts · 144 corners · 12 items · 8 cups · 60 feats**

The Wheelwright Fair races wooden karts at dawn on a cracked salt
pan, and its one rule is painted on the start arch: every hit
knocks a wheel off. A pepper pot to the flank, an oil slick under
the tyres, a brass bell rung beside you — each one takes a wheel,
and the kart drives like it. On three wheels it leans and pulls
toward the missing corner. On two it drags sparks. On one it
crawls, steering with what is left, until a spare wheel from an
item crate bolts it back together. The HUD keeps the count in
plain sight — 3 WHEELS LEFT, one icon crossed out — and the field
tower shows every rival's count beside their name, so you always
know who is one hit from crawling. Finish on what is left of you.

## The counted world

- **24 circuits** — twelve fairgrounds (Kala Pan, Anvil Yard, Mirror
  Pan, Lastlight Ring…) each raced forwards and backwards, with
  their own dawn palette, hills and corner boards.
- **144 named corners** — six per ground per direction, painted on
  boards at the roadside: First Crack, Hammerfall, Second Sun,
  Final Knot…
- **16 karts** — Mira Kala's First Light to Ember Lastlight's Long
  Dusk, each with real top speed, grip and heft, and a temperament
  that decides whether its driver fires items early or holds a
  spare wheel for the bad moment.
- **12 items** — Spare Wheel, Spring Boost, Pepper Pot, Oil Slick,
  Soap Bubble, Brass Bell, Kite Sail, Magnet Shoe, Fair Anchor,
  Mirror Charm, Rubber Band, Confetti Cannon. Every offensive item
  sheds a wheel; the spare is the only way back.
- **8 cups, 60 feats** — Dawn to Wheelwright, and feats from First
  Dawn Win to Finish On One Wheel.

## Systems (all real, all tested)

Pseudo-3D segment road with eased curves and hills · wheel-loss
state machine (lean, steering pull, top speed and grip all change
per missing corner, loose wheels bounce away) · 12-kart fields with
AI that lines up shots, holds spares and rubber-bands · item crates
with place-weighted draws · projectiles, slicks, shields, mirror
reflection, leader anchor · drift, off-pan ruts, collisions that
shed wheels on a hard enough shunt · lap and position counting,
countdown, results, cup progression and career in localStorage ·
keyboard and mouse · WebAudio-synthesised boiler engine, clangs and
bells, no audio files · deterministic seeded fair ·
`?shot=cover|grid|garage|finish` screenshot scenes.

## Run it

Serve `game/` with any static server and open `index.html` —
offline, no network, no build step. ENTER races, G is the garage,
C the cups. Arrows/WASD drive, SPACE uses the item, SHIFT drifts,
the mouse steers too. Tests: `node tests/logic.test.mjs` (269
checks, including a whole 12-kart race run headlessly to a finish
and a determinism replay). Hand-in: `MAKEFUN_OUTPUT_DIR=out node
main.ts` writes the dossier.
