// The numbers that tune Echo Chain: rounds, timers, scoring and limits.
// One place for every magic number so the rules on the title screen match the code.
export const ROUNDS_TO_WIN = 3;
export const MAX_ROUNDS = 5;
export const MIN_WORD_LENGTH = 3;
export const MAX_WORD_LENGTH = 8;
export const KEY_LETTER_BONUS = 5;
export const HINT_COST = 5;
export const HINTS_PER_MATCH = 3;
export const ECHO_THINK_MIN_MS = 900;
export const ECHO_THINK_MAX_MS = 1700;
/** The localStorage key for the best score on this machine. */
export const BEST_KEY = 'echo-chain-best';

/** Seconds a player gets for one turn in round `round` (1-based): it shrinks as the match goes on. */
export function turnSeconds(round) {
  return Math.max(10, 20 - (round - 1) * 2);
}

/** Points a word earns: its length, plus the key-letter bonus, times the streak multiplier. */
export function wordPoints(word, hasKeyLetter, streak) {
  const base = word.length + (hasKeyLetter ? KEY_LETTER_BONUS : 0);
  return base * Math.max(1, streak);
}

/** The seed word each round opens with, by round number (1-based). */
export const ROUND_SEEDS = ['planet', 'guitar', 'meadow', 'rocket', 'silver'];
