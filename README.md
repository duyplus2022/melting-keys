[![make.fun · Build a Word Game People Want to Play](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/duyplus2022/melting-keys/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/duyplus2022/melting-keys/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Melting Keys

**The word game where your keyboard melts away.**

Every letter key on the keyboard works exactly **twice** in a whole game.
Each round the game deals you one simple prompt — *Starts with T, 4+
letters*, *Ends with E*, *Contains A*, *No E, 5+ letters* — and you play a
word that fits it. The word scores its length in points, and every letter in
it burns one of that key's two uses. Long words score more, but they melt
the letters you will need later. Survive all **8 rounds**; when no word you
can still play fits a prompt, the keyboard freezes and the game is over.

The twist in one line: it is not a guessing game and there is no hidden
word — *you* choose every word, and the board you are destroying is your own
keyboard. Two uses per key, and the free choice of how long a word to burn,
is the whole strategy: greed early melts the keys that would have saved you
late.

## How to play

- The start screen shows the rules; press **Start melting**.
- Type with your physical keyboard, or click / tap the on-screen keys.
- As you type, the keyboard previews the melt: a ringed key will drop to one
  use, a red key will melt away completely, and the line under your word
  says exactly what will burn.
- **Enter** (or the ENTER key on screen) plays the word. **⌫** deletes.
- A word that cannot be played is refused with the reason — a melted key, a
  word the prompt does not fit, or a word that is not in the dictionary —
  and a refused word melts nothing.
- The game only ever deals a prompt that at least one word you can still
  play satisfies. If no prompt can be dealt, the keyboard freezes.
- The end screen shows your score, every round you played, and the keys you
  melted. **Play again** starts a fresh keyboard.

## Running it locally

The game is plain static files under `game/` — no build step, no network.
Serve that folder with any static host, or use the bundled dev server
(Node 22.18 or later):

```
node serve.ts            # serves game/ on http://localhost:8090
node serve.ts --port 9000
```

Screenshot scenes are built into the game for the entry's screenshots:
`?shot=start`, `?shot=play` and `?shot=end`, each with `&seed=N`, stage a
real game in that state (the scenes in `shots.json`).

## How the entry is handed in

`main.ts` is the program make.fun runs (Node 22, standard library only). It
copies `game/` and `screenshots/` into the output directory and writes
`dossier.json` there with `buildDossier` from `vendor/makefun-game.ts`,
the make.fun dossier library, copied unchanged from the bounty kit.

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## The dictionary

The game accepts 96,894 English words of 3–9 letters in which no letter
appears more than twice (a word needing the same key three times could
never be played). The list is built from the **ENABLE word list**, which is
in the public domain (ENABLE — the Enhanced North American Benchmark
LEexicon, released to the public domain by its authors; fetched from the
mirror at github.com/dolph/dictionary), plus a short supplement of common
modern words (blog, emoji, podcast, wifi...) written for this game. The
packed data lives in `game/src/words-data.js`; `game/src/dictionary.js`
unpacks it.

## Layout

- `game/index.html` — the page; `game/style.css` — its look.
- `game/src/engine.js` — the game itself as a state machine (no DOM).
- `game/src/prompts.js` — the prompt pool and the solvable-prompt guarantee.
- `game/src/dictionary.js` + `game/src/words-data.js` — the words.
- `game/src/render.js` — draws the start, play and end screens.
- `game/src/main.js` — input wiring; `game/src/shots.js` — screenshot scenes.
- `game/src/random.js` — the seeded RNG that makes scenes reproducible.
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts` — the hand-in and tooling.

## License

MIT — see `LICENSE`. The dictionary data is public domain material, as
described above; the vendored `vendor/makefun-game.ts` is make.fun's
dossier library from the bounty kit.
