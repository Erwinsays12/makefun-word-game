// The rules of a legal play, and Echo's way of picking one.
// A word is legal when it is in the dictionary, long enough, starts with the
// letter the chain demands, and has not been played before in this round.
import { MIN_WORD_LENGTH, MAX_WORD_LENGTH } from './config.js';
import { isKnownWord, wordsStartingWith } from './words.js';

/** Why a word is not a legal play, or null when it is legal. */
export function illegalReason(word, requiredLetter, usedWords) {
  if (word.length < MIN_WORD_LENGTH) return `too short — words need at least ${MIN_WORD_LENGTH} letters`;
  if (word.length > MAX_WORD_LENGTH) return `too long — words hold at most ${MAX_WORD_LENGTH} letters`;
  if (word[0] !== requiredLetter) return `must start with “${requiredLetter.toUpperCase()}”`;
  if (usedWords.has(word)) return 'already played this round';
  if (!isKnownWord(word)) return 'not in the word list';
  return null;
}

export function isLegal(word, requiredLetter, usedWords) {
  return illegalReason(word, requiredLetter, usedWords) === null;
}

/**
 * Echo's move: a legal word for `requiredLetter` it has not played yet. It
 * prefers a word holding the key letter, then a longer word, so its replies
 * feel considered rather than random; the seeded random breaks ties.
 */
export function pickEchoWord(requiredLetter, keyLetter, usedWords, random) {
  const options = wordsStartingWith(requiredLetter).filter((word) => !usedWords.has(word));
  if (options.length === 0) return null;
  const withKey = options.filter((word) => word.includes(keyLetter));
  const pool = withKey.length > 0 ? withKey : options;
  const longest = Math.max(...pool.map((word) => word.length));
  const best = pool.filter((word) => word.length >= longest - 1);
  return random.pick(best);
}

/** A hint for the player: any legal word for the required letter. */
export function hintWord(requiredLetter, usedWords, random) {
  const options = wordsStartingWith(requiredLetter).filter((word) => !usedWords.has(word));
  if (options.length === 0) return null;
  return random.pick(options);
}
