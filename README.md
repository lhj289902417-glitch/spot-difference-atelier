# Spotlight Atelier

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/lhj289902417-glitch/spot-difference-atelier/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/lhj289902417-glitch/spot-difference-atelier/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

A spot-the-difference game set in a quiet art gallery. Six paintings hang in
pairs — an **Original** and a quietly **Altered** copy — and your job is to
ring every difference before the par time runs out. Every scene is painted
procedurally with Canvas 2D at load time: no image files, no fonts, no
network requests, just code.

![Gallery of six paintings](screenshots/01-gallery.jpg)

## The paintings

| # | Painting | Differences | Par |
|---|----------|-------------|-----|
| 1 | Cozy Café | 5 | 1:30 |
| 2 | Harbor at Dusk | 6 | 1:50 |
| 3 | Botanical Greenhouse | 6 | 2:00 |
| 4 | Night Market | 6 | 2:10 |
| 5 | Mountain Cabin | 6 | 2:20 |
| 6 | The Aquarium | 7 | 2:40 |

Differences include missing objects (a cat leaves the windowsill, a turtle
swims away), colour swaps (lighthouse stripes, a snowman's scarf), changed
details (clock hands, a shop sign, a full moon becoming a crescent) and
things that were never there before (an extra gull, a pink balloon, a crate
on the dock). Each scene is drawn once as the original; the altered panel
re-renders the same painting with each difference applied, so the two panels
are pixel-identical everywhere except the intended spots.

![Café gameplay](screenshots/02-cafe.jpg)

## How to play

- **Click / tap either painting** to ring a difference. Found differences get
  a gold ring on both panels.
- **Wrong clicks** cost 30 points and add 5 seconds to the clock, and break
  your streak.
- **Streaks** pay: consecutive finds are worth 100, 120, 140 … up to 200.
- **Hints** (3 per painting) pulse a ring around one remaining difference
  for −50 points.
- Finish under par with at most one mistake and no hints for **three stars**.
  Stars, best scores and gallery unlocks are saved in `localStorage`.
- Paintings unlock in order; the finale, *The Aquarium*, hides seven
  differences.

### Controls

| Input | Action |
|-------|--------|
| Mouse / touch | Ring a difference |
| `H` | Hint |
| `P` or `Esc` | Pause / resume |
| `M` | Mute |
| Arrow keys | Move the keyboard crosshair |
| `Tab` | Switch crosshair between panels |
| `Enter` / `Space` | Ring at the crosshair |
| `1`–`6` (gallery) | Open a painting |

Sound is fully synthesized with WebAudio — find chimes that rise with your
streak, an error buzz, a hint shimmer, a win fanfare and a very quiet gallery
pad under each scene. No audio files.

![The Aquarium](screenshots/03-aquarium.jpg)

## Running it

The game is static. Either open `game/index.html` directly in a browser, or
serve the folder:

```sh
cd game
python3 -m http.server 8000
# then visit http://localhost:8000
```

For the make.fun bundle, `main.ts` copies `game/` and `screenshots/`
into the output directory (`$MAKEFUN_OUTPUT_DIR`, else `/output`) and
writes `dossier.json` there with `buildDossier` from the vendored
make.fun library, with normalised permissions and timestamps:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

### Demo / screenshot staging

URL parameters stage deterministic states (used for the screenshots above;
the game is fully playable without them):

- `?demo=1` — unlock every painting
- `?scene=N&found=K` — open painting N with K differences already ringed
- `?scene=N&screen=win` — show the completion card
- `?hint=1`, `?stars=3,2,0,0,0,0`, `?freeze=1` — hint pulse, gallery stars,
  pinned animation phase

## Project layout

```
main.ts                  make.fun program/v1 bundler (Node standard library)
vendor/makefun-game.ts   make.fun kit library, unchanged (builds dossier.json)
game/index.html          entry page
game/src/util.js         drawing helpers (gradients, shapes, seeded RNG)
game/src/scenes.js       the six procedural paintings + difference maps
game/src/audio.js        synthesized WebAudio sound
game/src/game.js         gallery, gameplay, scoring, overlays, input
screenshots/             1280x720 renders of the real game
```

![Painting complete](screenshots/04-complete.jpg)

## License

MIT — see [LICENSE](LICENSE).
