// Melting Keys, wired up: owns the game state and the player's input, and
// asks render.js to draw whatever the state says. Physical keyboard and the
// on-screen keys both feed the same input. With ?shot=start|play|end&seed=N
// in the address, it stages that screenshot scene instead of a live game.

import { createGame, giveUp, previewWord, submitWord } from './engine.js';
import { makeRandom } from './random.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let state = null;
let input = '';
let screen = 'start';

function currentPreview() {
  if (screen !== 'play' || state === null || input.length === 0) return null;
  return previewWord(state, input.toLowerCase());
}

function redraw() {
  if (screen === 'start') draw(app, { screen: 'start' });
  else if (screen === 'over') draw(app, { screen: 'over', state });
  else draw(app, { screen: 'play', state, input, preview: currentPreview() });
}

function startGame() {
  state = createGame(makeRandom((Date.now() % 2147483646) + 1));
  input = '';
  screen = state.status === 'playing' ? 'play' : 'over';
  redraw();
}

function pressLetter(letter) {
  if (screen !== 'play' || state === null || state.status !== 'playing') return;
  if (input.length >= 9) return;
  input += letter.toLowerCase();
  redraw();
}

function pressBackspace() {
  if (screen !== 'play' || input.length === 0) return;
  input = input.slice(0, -1);
  redraw();
}

function pressEnter() {
  if (screen !== 'play' || state === null) return;
  const before = state.history.length;
  submitWord(state, input);
  if (state.history.length > before) input = '';
  if (state.status === 'over') screen = 'over';
  redraw();
}

function handleAction(action, letter) {
  if (action === 'start' || action === 'restart') startGame();
  else if (action === 'letter' && letter) pressLetter(letter);
  else if (action === 'backspace') pressBackspace();
  else if (action === 'enter') pressEnter();
  else if (action === 'giveup' && state !== null) {
    giveUp(state);
    screen = 'over';
    redraw();
  }
}

app.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (button === null) return;
  handleAction(button.dataset.action, button.dataset.letter);
});

document.addEventListener('keydown', (event) => {
  if (shot !== null) return;
  if (event.key === 'Enter') {
    if (screen === 'start' || screen === 'over') startGame();
    else pressEnter();
  } else if (event.key === 'Backspace') {
    pressBackspace();
  } else if (/^[a-zA-Z]$/.test(event.key)) {
    if (screen === 'play') pressLetter(event.key);
  }
});

if (shot !== null) {
  const seed = Number(params.get('seed') ?? '1') || 1;
  const view = stageShot(shot, seed);
  if (view.screen === 'play') {
    draw(app, { screen: 'play', state: view.state, input: view.input, preview: previewWord(view.state, view.input) });
  } else {
    draw(app, view);
  }
} else {
  redraw();
}
