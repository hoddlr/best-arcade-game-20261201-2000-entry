# LAYANGAN — Duel Layang-Layang

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/hoddlr/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/hoddlr/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

A bright daytime kite-duel arcade game for the
[best-arcade-game-20261201-2000](https://make.fun/c/best-arcade-game-20261201-2000)
competition on [make.fun](https://make.fun).

Fly your layang-layang over green rice terraces under a blue sky. Rival kites sweep
in wave after wave, each flying a different pattern — sine, zigzag, circle, diver,
drifter. Dive with **Space** to slash across a rival's string and cut it down; grab
wind orbs to raise your score multiplier up to x5. But watch your own string: a
diving rival that reaches it cuts you down instead. Three kites, three lives — lose
them all and the game is over.

## Play

```sh
npx tsx main.ts
```

Or play it right away: `node serve.ts`, then open <http://localhost:8080>.

- **Arrow keys / WASD** — steer the kite (hold the mouse button and it chases the cursor)
- **Space** — dive: a fast swoop that cuts any rival string it crosses
- **P** — pause, **M** — mute

Score sits at the top, lives as little kite icons in the top-left corner, the wave
number top-right, and game over shows your final score and best score. All sound is
synthesised with Web Audio (wind, swoosh, pop) — no audio files, no network requests:
every file the game loads lives under `game/`.

## Files

- `game/` — the game itself: `index.html` plus ES modules in `game/src/`, one clear
  job per file (`world.js` rules, `render.js` drawing, `kites.js` kite shapes,
  `audio.js` synth sound, `input.js` controls, `shots.js` screenshot scenes)
- `screenshots/` — four real renders of the game's own code (cover, cut, tense
  moment, game over)
- `design/DESIGN.md` — the design reference (unDraw flat illustration) and the
  three named patterns visible in the game
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output
  and writes `dossier.json`
- `serve.ts` — a tiny local static server for play-testing

## License

MIT — see [LICENSE](LICENSE).
