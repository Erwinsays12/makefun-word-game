// Paints the match onto the page: the chain, the letters, the clock, the scores
// and the three screens (title, round end, match end). Nothing here owns rules;
// it only shows what chain.js decided.
import { MAX_ROUNDS, turnSeconds } from './config.js';
import { PLAYER_ECHO, PLAYER_YOU, requiredLetter, secondsLeft } from './chain.js';

const $ = (id) => document.getElementById(id);

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND = 'round';
export const SCREEN_MATCH = 'match';

export function createRenderer() {
  const chainList = $('chain-list');
  const requiredEl = $('required-letter');
  const keyEl = $('key-letter');
  const timerFill = $('timer-fill');
  const timerText = $('timer-text');
  const turnLine = $('turn-line');
  const feedback = $('feedback');
  const streakLine = $('streak-line');
  const input = $('word-input');
  const status = $('status');

  function announce(message) {
    status.textContent = message;
  }

  /** The whole board, from the match state. */
  function draw(match, screen) {
    $('round-label').textContent = `Round ${match.round} of ${MAX_ROUNDS}`;
    $('score-you').textContent = String(match.wins.you);
    $('score-echo').textContent = String(match.wins.echo);

    chainList.innerHTML = '';
    for (const entry of match.chain) {
      const item = document.createElement('li');
      item.className = entry.by;
      const word = document.createElement('span');
      word.textContent = entry.word;
      const who = document.createElement('span');
      who.className = 'who';
      who.textContent = entry.by === 'seed' ? 'seed word' : entry.by === PLAYER_YOU ? 'you' : 'echo';
      const pts = document.createElement('span');
      pts.className = 'pts';
      pts.textContent = entry.by === 'seed' ? '' : `+${entry.points ?? ''}`;
      item.append(word, who, pts);
      chainList.append(item);
    }
    chainList.scrollTop = chainList.scrollHeight;

    requiredEl.textContent = requiredLetter(match).toUpperCase();
    keyEl.textContent = match.keyLetter.toUpperCase();
    $('hint-btn').textContent = `Hint (−5 pts, ${match.hintsLeft} left)`;
    $('hint-btn').disabled = match.hintsLeft <= 0 || screen !== SCREEN_PLAY || match.turn !== PLAYER_YOU;
    input.disabled = screen !== SCREEN_PLAY || match.turn !== PLAYER_YOU;
    $('submit-btn').disabled = input.disabled;

    if (match.streak > 1) {
      streakLine.innerHTML = `Streak <b>×${match.streak}</b> — your words score double and more. Best streak <b>×${match.bestStreak}</b>.`;
    } else if (match.bestStreak > 1) {
      streakLine.innerHTML = `Best streak <b>×${match.bestStreak}</b>. Chain valid words to build it back.`;
    } else {
      streakLine.textContent = 'Chain valid words in a row to build a streak multiplier.';
    }
    $('points-line').innerHTML =
      `Your points <span class="you">${match.score.you}</span> · Echo's points <span class="echo">${match.score.echo}</span>`;

    if (match.turn === PLAYER_YOU) {
      turnLine.textContent = 'Your turn — type a word.';
      turnLine.className = 'your-turn';
    } else {
      turnLine.textContent = 'Echo is thinking…';
      turnLine.className = 'echo-turn';
    }

    $('title-screen').classList.toggle('hidden', screen !== SCREEN_TITLE);
    $('round-screen').classList.toggle('hidden', screen !== SCREEN_ROUND);
    $('match-screen').classList.toggle('hidden', screen !== SCREEN_MATCH);
  }

  /** The clock, refreshed every animation frame while playing. */
  function drawTimer(match, totalSeconds) {
    const left = secondsLeft(match);
    const fraction = Math.max(0, left / totalSeconds);
    timerFill.style.width = `${fraction * 100}%`;
    timerFill.classList.toggle('low', left <= 5);
    timerText.textContent = `${Math.ceil(left)}s left · ${totalSeconds}s a turn this round`;
  }

  /** A one-line verdict under the input: green for a scored word, red for a miss. */
  function say(message, good) {
    feedback.textContent = message;
    feedback.className = good ? 'good' : 'bad';
    announce(message);
  }

  function clearFeedback() {
    feedback.textContent = '';
    feedback.className = '';
  }

  /** The round-end sheet: who took it, why, and the running score. */
  function showRound(match) {
    $('round-title').textContent = match.roundWinner === PLAYER_YOU
      ? `Round ${match.round} goes to you`
      : `Round ${match.round} goes to Echo`;
    $('round-reason').textContent = match.roundReason;
    $('round-score-you').textContent = String(match.wins.you);
    $('round-score-echo').textContent = String(match.wins.echo);
    $('next-round-btn').textContent = match.matchOver ? 'See the final score' : 'Next round';
  }

  /** The match-end sheet: the final score and the match's best numbers. */
  function showMatch(match) {
    const youWon = match.wins.you > match.wins.echo;
    $('match-title').textContent = youWon ? 'You beat Echo!' : 'Echo takes the match';
    $('match-score-you').textContent = String(match.wins.you);
    $('match-score-echo').textContent = String(match.wins.echo);
    $('match-stats').innerHTML =
      `Your score <b>${match.score.you}</b> · Echo's score <b>${match.score.echo}</b><br>` +
      `Words played <b>${match.wordsPlayed}</b> · Longest word <b>${match.longestWord || '—'}</b><br>` +
      `Best streak <b>×${match.bestStreak}</b> · Hints left <b>${match.hintsLeft}</b>`;
    announce($('match-title').textContent);
  }

  function showBest(best) {
    $('best-score').textContent = String(best);
  }

  function focusInput() {
    input.focus();
  }

  function takeInput() {
    const value = input.value;
    input.value = '';
    return value;
  }

  return { draw, drawTimer, say, clearFeedback, showRound, showMatch, showBest, focusInput, takeInput, announce };
}

/** Seconds a turn lasts in this round, for the timer bar. */
export function roundTurnSeconds(match) {
  return turnSeconds(match.round);
}
