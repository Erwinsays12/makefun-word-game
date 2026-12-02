// Boot and the one loop: Echo's thinking is a short timeout, the clock is checked
// every animation frame, and the renderer paints what is there. The game moves
// between four screens: title, play, round end and match end.
//
// ?seed=N fixes the key letters and Echo's picks. ?shot=start|play|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY, ECHO_THINK_MAX_MS, ECHO_THINK_MIN_MS, HINT_COST } from './config.js';
import { createRandom } from './random.js';
import {
  createMatch, echoMove, illegalPlay, nextRound, playWord,
  PLAYER_YOU, secondsLeft, startRound, takeHint, timeOut,
} from './chain.js';
import { ACTION_HINT, ACTION_PAUSE, ACTION_SUBMIT, createInput } from './input.js';
import { createRenderer, roundTurnSeconds, SCREEN_MATCH, SCREEN_PLAY, SCREEN_ROUND, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const renderer = createRenderer();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const staged = stageShot(name, createRandom(seed));
  if (staged.screen === SCREEN_MATCH) renderer.showMatch(staged.match);
  if (staged.screen === SCREEN_ROUND) renderer.showRound(staged.match);
  if (staged.screen === SCREEN_PLAY) {
    // Show the last scored word as feedback, as a real game would.
    const last = staged.match.chain[staged.match.chain.length - 1];
    if (last.by !== 'seed') renderer.say(`“${last.word}” scores ${last.points}.`, true);
  }
  let painted = 0;
  function paint() {
    renderer.draw(staged.match, staged.screen);
    if (staged.screen === SCREEN_PLAY) renderer.drawTimer(staged.match, roundTurnSeconds(staged.match));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  const random = createRandom(seed);
  let match = createMatch(random);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let echoTimer = null;
  let paused = false;
  let pausedLeft = 0;

  /** Freeze the clock; resume it from exactly where it stopped. */
  function pauseGame() {
    if (paused) return;
    paused = true;
    pausedLeft = secondsLeft(match);
    clearEchoTimer();
    announce('Paused.');
  }
  function resumeGame() {
    if (!paused) return;
    paused = false;
    match.turnEndsAt = Date.now() + pausedLeft * 1000;
    announce('Playing.');
    maybeEchoTurn();
  }

  renderer.showBest(best);
  renderer.draw(match, screen);

  function announce(message) {
    renderer.announce(message);
  }

  function clearEchoTimer() {
    if (echoTimer !== null) {
      clearTimeout(echoTimer);
      echoTimer = null;
    }
  }

  function startMatch() {
    clearEchoTimer();
    match = createMatch(random);
    startRound(match);
    screen = SCREEN_PLAY;
    renderer.clearFeedback();
    renderer.draw(match, screen);
    renderer.focusInput();
    announce(`Round 1. Your word must start with ${match.requiredLetter.toUpperCase()}. Key letter ${match.keyLetter.toUpperCase()} is worth 5 bonus points.`);
    maybeEchoTurn();
  }

  function endMatch() {
    screen = SCREEN_MATCH;
    if (match.score.you > best) {
      best = match.score.you;
      saveBest(best);
    }
    renderer.showMatch(match);
    renderer.draw(match, screen);
    renderer.showBest(best);
  }

  function closeRound() {
    screen = SCREEN_ROUND;
    renderer.showRound(match);
    renderer.draw(match, screen);
    announce(match.roundReason);
  }

  /** After a move, let Echo answer on its own turn after a short think. */
  function maybeEchoTurn() {
    clearEchoTimer();
    if (screen !== SCREEN_PLAY || match.roundOver || match.turn !== PLAYER_ECHO) return;
    const delay = ECHO_THINK_MIN_MS + random.next() * (ECHO_THINK_MAX_MS - ECHO_THINK_MIN_MS);
    echoTimer = setTimeout(() => {
      echoTimer = null;
      if (screen !== SCREEN_PLAY || match.roundOver) return;
      const result = echoMove(match);
      if (match.roundOver) {
        renderer.say(result.message, true);
        closeRound();
        return;
      }
      renderer.say(`Echo plays “${match.chain[match.chain.length - 1].word}” (+${result.points}).`, true);
      renderer.draw(match, screen);
      renderer.focusInput();
    }, delay);
  }

  function checkClock() {
    if (screen !== SCREEN_PLAY || match.roundOver || paused) return;
    if (match.turn === PLAYER_YOU && secondsLeft(match) <= 0) {
      timeOut(match);
      renderer.say('Time ran out on your turn — Echo takes the round.', false);
      closeRound();
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      if (paused) resumeGame();
      else pauseGame();
      return;
    }
    if (screen !== SCREEN_PLAY || match.turn !== PLAYER_YOU || match.roundOver || paused) return;
    if (actions & ACTION_SUBMIT) {
      const word = renderer.takeInput();
      if (word.trim() === '') {
        renderer.say('Type a word first.', false);
        return;
      }
      const result = playWord(match, PLAYER_YOU, word);
      if (!result.ok) {
        illegalPlay(match, result.message);
        renderer.say(`${result.message} Echo takes the round.`, false);
        closeRound();
        return;
      }
      renderer.say(result.message, true);
      renderer.draw(match, screen);
      maybeEchoTurn();
    } else if (actions & ACTION_HINT) {
      const word = takeHint(match);
      if (word === null) {
        renderer.say('No hints left, or no word to hint at.', false);
        return;
      }
      renderer.say(`Hint: a word starting with “${word[0].toUpperCase()}” is “${word}” (−${HINT_COST} pts).`, true);
      renderer.draw(match, screen);
      renderer.focusInput();
    }
  }

  document.getElementById('start-btn').addEventListener('click', startMatch);
  document.getElementById('again-btn').addEventListener('click', startMatch);
  document.getElementById('next-round-btn').addEventListener('click', () => {
    if (match.matchOver) {
      endMatch();
      return;
    }
    nextRound(match);
    screen = SCREEN_PLAY;
    renderer.clearFeedback();
    renderer.draw(match, screen);
    renderer.focusInput();
    maybeEchoTurn();
  });

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY && !paused) pauseGame();
  });

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    checkClock();
    if (screen === SCREEN_PLAY) {
      renderer.draw(match, screen);
      renderer.drawTimer(match, roundTurnSeconds(match));
    }
  }

  announce('Echo Chain. Press Start to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
