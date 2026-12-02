// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh match with a scripted pilot (the first legal word
// it can find, preferring the key letter), so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { MAX_ROUNDS } from './config.js';
import { createMatch, echoMove, endRound, nextRound, playWord, PLAYER_YOU, startRound, timeOut } from './chain.js';
import { hintWord } from './dictionary.js';
import { SCREEN_MATCH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The pilot's move: a legal word for the turn, or null when it has none. */
function pilotWord(match) {
  const letter = match.chain[match.chain.length - 1].word.slice(-1);
  return hintWord(letter, match.usedWords, match.random);
}

function playPilotTurn(match) {
  const word = pilotWord(match);
  if (word === null) {
    timeOut(match);
    return false;
  }
  playWord(match, PLAYER_YOU, word);
  return true;
}

/** One full round, both sides piloted, until the round ends or the chain gets long. */
function playRound(match) {
  let turns = 0;
  while (!match.roundOver && turns < 24) {
    turns += 1;
    if (match.turn === PLAYER_YOU) {
      if (!playPilotTurn(match)) break;
    } else {
      echoMove(match);
    }
    // A long chain is a real game state; the pilot "times out" to close the round.
    if (!match.roundOver && match.chain.length >= 12) {
      if (match.turn === PLAYER_YOU) timeOut(match);
      else endRound(match, PLAYER_YOU, 'Echo ran out of time.');
    }
  }
  if (!match.roundOver) endRound(match, PLAYER_YOU, 'Echo ran out of words.');
}

/**
 * Set `match` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, random) {
  const match = createMatch(random);
  if (name !== 'play' && name !== 'end') {
    startRound(match);
    return { screen: SCREEN_TITLE, match };
  }
  startRound(match);
  if (name === 'play') {
    // Seven words into round one: a chain, a score, a streak and a live clock.
    let turns = 0;
    while (!match.roundOver && turns < 7) {
      turns += 1;
      if (match.turn === PLAYER_YOU) playPilotTurn(match);
      else echoMove(match);
    }
    match.turnEndsAt = Date.now() + 14000;
    return { screen: SCREEN_PLAY, match };
  }
  // The end scene: whole match, first to ROUNDS_TO_WIN, then the final sheet.
  while (!match.matchOver && match.round <= MAX_ROUNDS) {
    playRound(match);
    if (!match.matchOver) nextRound(match);
  }
  return { screen: SCREEN_MATCH, match };
}
