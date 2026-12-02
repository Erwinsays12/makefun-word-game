// The match state machine: rounds, turns, scores and streaks.
// One match is first to ROUNDS_TO_WIN round wins (at most MAX_ROUNDS rounds).
// A round opens with a seed word; players alternate words, each starting with
// the last letter of the word before it. A round ends when a player cannot or
// does not answer in time, plays an illegal word, or Echo runs out of words.
import { KEY_LETTER_BONUS, MAX_ROUNDS, ROUNDS_TO_WIN, ROUND_SEEDS, turnSeconds, wordPoints } from './config.js';
import { hintWord, illegalReason, pickEchoWord } from './dictionary.js';

export const PLAYER_YOU = 'you';
export const PLAYER_ECHO = 'echo';

const KEY_LETTERS = 'aeiourstnl';

/** A fresh match. `random` seeds the key letters and Echo's picks. */
export function createMatch(random) {
  return {
    random,
    round: 1,
    wins: { you: 0, echo: 0 },
    score: { you: 0, echo: 0 },
    roundOver: false,
    matchOver: false,
    roundWinner: null,
    roundReason: '',
    chain: [],
    usedWords: new Set(),
    keyLetter: 'e',
    requiredLetter: 't',
    turn: PLAYER_YOU,
    streak: 0,
    bestStreak: 0,
    hintsLeft: 3,
    wordsPlayed: 0,
    longestWord: '',
    turnEndsAt: 0,
  };
}

/** Start `match.round` from its seed word and deal a fresh key letter. */
export function startRound(match) {
  const seed = ROUND_SEEDS[(match.round - 1) % ROUND_SEEDS.length];
  match.chain = [{ word: seed, by: 'seed' }];
  match.usedWords = new Set([seed]);
  match.keyLetter = match.random.pick([...KEY_LETTERS]);
  match.requiredLetter = seed[seed.length - 1];
  match.turn = match.round % 2 === 1 ? PLAYER_YOU : PLAYER_ECHO;
  match.streak = 0;
  match.roundOver = false;
  match.roundWinner = null;
  match.roundReason = '';
  match.turnEndsAt = Date.now() + turnSeconds(match.round) * 1000;
}

/** Seconds left on the current turn, never below zero. */
export function secondsLeft(match) {
  return Math.max(0, (match.turnEndsAt - Date.now()) / 1000);
}

/** The letter the next word must start with, from the chain's last word. */
export function requiredLetter(match) {
  const last = match.chain[match.chain.length - 1];
  return last.word[last.word.length - 1];
}

/**
 * Play `word` for `who`. Returns { ok, points, message }: ok is false with a
 * reason when the word breaks a rule, and a legal word scores, extends the
 * chain and passes the turn to the other side.
 */
export function playWord(match, who, rawWord) {
  const word = rawWord.trim().toLowerCase();
  const required = requiredLetter(match);
  const reason = illegalReason(word, required, match.usedWords);
  if (reason !== null) return { ok: false, points: 0, message: `“${word || '…'}” is ${reason}.` };
  const hasKey = word.includes(match.keyLetter);
  const streak = who === PLAYER_YOU ? match.streak + 1 : match.streak;
  const points = wordPoints(word, hasKey, who === PLAYER_YOU ? streak : 1);
  match.chain.push({ word, by: who, points });
  match.usedWords.add(word);
  match.wordsPlayed += 1;
  if (word.length > match.longestWord.length) match.longestWord = word;
  if (who === PLAYER_YOU) {
    match.streak = streak;
    match.bestStreak = Math.max(match.bestStreak, streak);
    match.score.you += points;
  } else {
    match.score.echo += points;
  }
  match.requiredLetter = word[word.length - 1];
  match.turn = who === PLAYER_YOU ? PLAYER_ECHO : PLAYER_YOU;
  match.turnEndsAt = Date.now() + turnSeconds(match.round) * 1000;
  const keyNote = hasKey ? ` +${KEY_LETTER_BONUS} key letter “${match.keyLetter.toUpperCase()}”` : '';
  const streakNote = who === PLAYER_YOU && streak > 1 ? ` ×${streak} streak` : '';
  return { ok: true, points, message: `“${word}” scores ${points}${keyNote}${streakNote}.` };
}

/** Echo takes its turn. Returns its result, or a round win for you when it is stuck. */
export function echoMove(match) {
  const word = pickEchoWord(requiredLetter(match), match.keyLetter, match.usedWords, match.random);
  if (word === null) {
    endRound(match, PLAYER_YOU, 'Echo ran out of words.');
    return { ok: false, points: 0, message: 'Echo ran out of words.' };
  }
  return playWord(match, PLAYER_ECHO, word);
}

/** The player runs out of time on their turn: the round goes to Echo. */
export function timeOut(match) {
  endRound(match, PLAYER_ECHO, 'Time ran out on your turn.');
}

/** The player plays an illegal word: the round goes to Echo. */
export function illegalPlay(match, message) {
  endRound(match, PLAYER_ECHO, message);
}

/** Close the round for `winner` and, when the match is decided, close the match. */
export function endRound(match, winner, reason) {
  match.roundOver = true;
  match.roundWinner = winner;
  match.roundReason = reason;
  match.wins[winner] += 1;
  if (match.wins[winner] >= ROUNDS_TO_WIN || match.round >= MAX_ROUNDS) {
    match.matchOver = true;
  }
}

/** Move on to the next round, or null when the match is over. */
export function nextRound(match) {
  if (match.matchOver) return null;
  match.round += 1;
  startRound(match);
  return match;
}

/** A hint word for the player, costing points; null when none is left or none exists. */
export function takeHint(match) {
  if (match.hintsLeft <= 0) return null;
  const word = hintWord(requiredLetter(match), match.usedWords, match.random);
  if (word === null) return null;
  match.hintsLeft -= 1;
  match.score.you = Math.max(0, match.score.you - 5);
  return word;
}
