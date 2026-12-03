// Rendering: draws the three screens (start, play, over) as plain DOM.
// The page is rebuilt from the game state on every change; main.js owns the
// state and the input, this file only turns state into HTML.

import { TOTAL_ROUNDS, deadLetters } from './engine.js';

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

function pips(left) {
  if (left >= 2) return '<span class="pip on"></span><span class="pip on"></span>';
  if (left === 1) return '<span class="pip on"></span><span class="pip off"></span>';
  return '<span class="pip dead">✕</span>';
}

function keyButton(state, letter, previewByLetter) {
  const index = letter.charCodeAt(0) - 65;
  const left = state.usesLeft[index];
  const classes = ['key'];
  if (left === 1) classes.push('warm');
  if (left === 0) classes.push('dead');
  const preview = previewByLetter?.get(letter);
  if (preview) {
    if (preview.needs > preview.left) classes.push('will-fail');
    else if (preview.after === 0) classes.push('will-die');
    else classes.push('will-melt');
  }
  return `<button type="button" class="${classes.join(' ')}" data-action="letter" data-letter="${letter}" aria-label="${letter}, ${left} uses left">
    <span class="key-letter">${letter}</span><span class="pips">${pips(left)}</span>
  </button>`;
}

function keyboard(state, previewByLetter) {
  const rows = KEY_ROWS.map(
    (row) => `<div class="key-row">${[...row].map((letter) => keyButton(state, letter, previewByLetter)).join('')}</div>`,
  );
  rows.push(
    `<div class="key-row">
       <button type="button" class="key wide" data-action="enter" aria-label="Play the word">ENTER ↵</button>
       <button type="button" class="key wide" data-action="backspace" aria-label="Delete a letter">⌫ DELETE</button>
     </div>`,
  );
  return `<div class="keyboard">${rows.join('')}</div>`;
}

function wordTiles(input, previewByLetter) {
  if (input.length === 0) {
    return '<div class="word-row empty"><span class="word-hint">type a word…</span></div>';
  }
  const tiles = [...input.toUpperCase()].map((letter) => {
    const preview = previewByLetter?.get(letter);
    let cls = 'tile';
    if (preview) {
      if (preview.needs > preview.left) cls += ' bad';
      else if (preview.after === 0) cls += ' dies';
      else cls += ' melts';
    }
    return `<span class="${cls}">${letter}</span>`;
  });
  return `<div class="word-row">${tiles.join('')}</div>`;
}

function meltLine(preview) {
  if (preview === null || preview.letters.length === 0) {
    return '<div class="melt-line">&nbsp;</div>';
  }
  const parts = preview.letters.map((entry) => {
    if (entry.needs > entry.left) return `<b class="fail">${entry.letter} cannot burn</b>`;
    if (entry.after === 0) return `<b class="dies">${entry.letter} melts away</b>`;
    return `<b>${entry.letter} → 1 left</b>`;
  });
  return `<div class="melt-line">This word melts: ${parts.join(' · ')}</div>`;
}

export function startScreen() {
  return `<div class="panel start-panel">
    <h1>MELTING <span class="hot">KEYS</span></h1>
    <p class="tagline">The word game where your keyboard melts away.</p>
    <div class="rules">
      <p><b>1.</b> Every key works only <b>twice</b> — then it melts for good.</p>
      <p><b>2.</b> Each round, play a word that fits the prompt. Longer words score more — and burn letters you will need later.</p>
      <p><b>3.</b> Survive all 8 rounds. When no word can fit, the keyboard freezes.</p>
    </div>
    <p class="controls">Type with your keyboard or tap the keys · <b>Enter</b> plays the word · <b>⌫</b> deletes a letter</p>
    <button type="button" class="big-btn" data-action="start">Start melting</button>
  </div>`;
}

export function playScreen(state, input, preview) {
  const previewByLetter = new Map();
  if (preview !== null) for (const entry of preview.letters) previewByLetter.set(entry.letter, entry);
  const feedback = state.feedback
    ? `<div class="feedback ${state.feedback.kind}">${state.feedback.text}</div>`
    : '<div class="feedback">&nbsp;</div>';
  return `<div class="panel play-panel">
    <div class="topbar">
      <span class="brand">MELTING KEYS</span>
      <span class="round">ROUND ${state.round} OF ${TOTAL_ROUNDS}</span>
      <span class="score">SCORE ${state.score}</span>
    </div>
    <div class="prompt-card">
      <div class="prompt-label">Play a word:</div>
      <div class="prompt-text">${state.prompt ? state.prompt.text : ''}</div>
    </div>
    ${wordTiles(input, previewByLetter)}
    ${meltLine(preview)}
    ${feedback}
    ${keyboard(state, previewByLetter)}
    <div class="play-actions">
      <span class="hint">Enter ↵ plays the word</span>
      <button type="button" class="ghost-btn" data-action="giveup">Give up</button>
    </div>
  </div>`;
}

const END_HEADLINES = {
  cleared: 'YOU OUTLASTED THE KEYBOARD!',
  frozen: 'THE KEYBOARD FROZE OVER',
  gaveup: 'YOU STEPPED AWAY FROM THE HEAT',
};

const END_SUBLINES = {
  cleared: 'All 8 prompts answered — and the keyboard is still smouldering.',
  frozen: 'No word that was left could fit the prompt. The melt wins this time.',
  gaveup: 'A tactical retreat. The letters you saved score nothing, though.',
};

export function overScreen(state) {
  const dead = deadLetters(state);
  const recap = state.history
    .map(
      (h) => `<li><span class="recap-round">Round ${h.round}</span> <span class="recap-prompt">${h.prompt}</span> <b class="recap-word">${h.word.toUpperCase()}</b> <span class="recap-gain">+${h.gained}</span></li>`,
    )
    .join('');
  const deadRow =
    dead.length > 0
      ? `<div class="dead-row">${dead.map((letter) => `<span class="dead-chip">${letter} ✕</span>`).join('')}</div>`
      : '<p class="dead-none">No key fully melted — impressive restraint.</p>';
  return `<div class="panel over-panel">
    <h2 class="end-headline">${END_HEADLINES[state.endKind] ?? 'GAME OVER'}</h2>
    <p class="tagline">${END_SUBLINES[state.endKind] ?? ''}</p>
    <div class="final-score">${state.score}</div>
    <div class="final-score-label">POINTS · ${state.history.length} OF ${TOTAL_ROUNDS} ROUNDS SURVIVED</div>
    <ul class="recap">${recap}</ul>
    <div class="dead-title">Melted keys (${dead.length})</div>
    ${deadRow}
    <button type="button" class="big-btn" data-action="restart">Play again</button>
  </div>`;
}

/** Draws the current screen into the app root. */
export function draw(app, view) {
  if (view.screen === 'start') app.innerHTML = startScreen();
  else if (view.screen === 'play') app.innerHTML = playScreen(view.state, view.input, view.preview);
  else app.innerHTML = overScreen(view.state);
}
