[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Erwinsays12/makefun-word-game/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Erwinsays12/makefun-word-game/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Echo Chain — a word-chain duel

**You versus Echo. Last letter wins.**

Every word must start with the last letter of the word before it — and each round
hides a **key letter** worth +5 whenever you smuggle it into your word. Echo plays
back instantly, the clock shrinks every round, and the first to 3 rounds takes the
match. An illegal word or a timeout loses the round; if Echo runs out of words,
you take it.

## How to play

1. Each word must start with the **last letter** of the word before it.
2. Only **real words** from the built-in list count, 3–8 letters, never twice in a round.
3. Use the **key letter** inside your word for **+5 bonus** points.
4. Beat the **clock**: it shrinks every round (20s, then 18s, 16s, 14s, 12s…).
5. Echo answers every word. Chain valid words in a row to build a **streak multiplier**.
6. First to **3 rounds** wins the match.

Controls: type + **Enter** to play a word · **H** hint (−5 pts, 3 per match) ·
**P** pause · click Play it or Hint with the mouse.

## Play it

No install, no network. Serve `game/` with any static server and open `index.html`
in desktop Chrome — or run `node serve.ts` and open http://localhost:8080.

## Layout

- `game/index.html` — the page, its styles and its screens
- `game/src/main.js` — boot, the game loop, the clock and Echo's thinking
- `game/src/chain.js` — the match state machine: rounds, turns, scores, streaks
- `game/src/dictionary.js` — what makes a word legal, and how Echo picks one
- `game/src/words.js` — the dictionary: common English words, 3–8 letters
- `game/src/render.js` — paints the match onto the page
- `game/src/input.js` — keyboard and mouse input
- `game/src/shots.js` — the staged screenshot scenes (`?shot=start|play|end`)
- `game/src/config.js` — every tuning number in one place
- `game/src/random.js` — the seeded random generator
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library
- `screenshots/` — 3 screenshots of the game itself: the title screen, a round in
  progress, and the end of a match

## Entry

Competition: [Build a Word Game People Want to Play](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) on make.fun.
