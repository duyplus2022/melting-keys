// The Melting Keys engine: the whole game as a state machine with no DOM in
// it, so it can be playtested headlessly and the page only draws what it says.
//
// The one rule everything hangs on: every letter key works exactly twice in
// a whole game. Playing a word spends one use of each letter in it (a word
// with two E's spends both of E's uses). A word that cannot be afforded, is
// not in the dictionary, or does not fit the round's prompt is refused with
// the reason, and spends nothing.

import { isWord, letterNeeds, playableWords } from './dictionary.js';
import { choosePrompt } from './prompts.js';

export const TOTAL_ROUNDS = 8;
export const USES_PER_KEY = 2;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** A fresh game: full keyboard, round 1, and the first prompt dealt. */
export function createGame(random) {
  const state = {
    random,
    usesLeft: Array(26).fill(USES_PER_KEY),
    round: 1,
    score: 0,
    status: 'playing', // 'playing' | 'over'
    endKind: null, // 'cleared' | 'frozen' | 'gaveup'
    prompt: null,
    promptSolutions: 0,
    usedPromptTexts: new Set(),
    history: [], // { round, prompt, word, gained }
    feedback: null, // { kind: 'good' | 'bad', text }
  };
  dealPrompt(state);
  return state;
}

/** Deals the next prompt, or freezes the game when no prompt can be met. */
function dealPrompt(state) {
  const playable = playableWords(state.usesLeft);
  const choice = playable.length > 0 ? choosePrompt(state.random, playable, state.usedPromptTexts, state.usesLeft) : null;
  if (choice === null) {
    state.status = 'over';
    state.endKind = 'frozen';
    state.prompt = null;
    return;
  }
  state.prompt = choice.prompt;
  state.promptSolutions = choice.solutions;
  state.usedPromptTexts.add(choice.prompt.text);
}

/**
 * What playing `word` (lowercase) would do to the keyboard: for every letter
 * it uses, how many uses it needs, how many are left, and how many would
 * remain. The page draws the melt preview from this.
 */
export function previewWord(state, word) {
  const needs = letterNeeds(word);
  const letters = [];
  let affordable = true;
  for (const [index, times] of needs) {
    const left = state.usesLeft[index];
    if (times > left) affordable = false;
    letters.push({
      letter: LETTERS[index],
      index,
      needs: times,
      left,
      after: left - times,
    });
  }
  letters.sort((a, b) => a.index - b.index);
  return { letters, affordable };
}

/** The first reason `word` cannot be played, or null when it can. */
export function refusalReason(state, word) {
  if (word.length === 0) return 'Type a word first.';
  const preview = previewWord(state, word);
  for (const entry of preview.letters) {
    if (entry.needs > entry.left) {
      if (entry.left === 0) return `${entry.letter} has melted — that key is dead.`;
      return `"${word.toUpperCase()}" needs ${entry.needs} × ${entry.letter}, but only ${entry.left} use is left.`;
    }
  }
  if (state.prompt !== null && !state.prompt.test(word)) {
    return `That does not fit the prompt: ${state.prompt.text}.`;
  }
  if (!isWord(word)) return `"${word.toUpperCase()}" is not in the dictionary.`;
  return null;
}

/**
 * Tries to play `word`. On success the keys melt, the score grows by the
 * word's length, and the next prompt is dealt (or the game ends). On refusal
 * nothing is spent and the reason is in the feedback.
 */
export function submitWord(state, rawWord) {
  if (state.status !== 'playing') return state;
  const word = rawWord.toLowerCase();
  const reason = refusalReason(state, word);
  if (reason !== null) {
    state.feedback = { kind: 'bad', text: reason };
    return state;
  }
  for (const [index, times] of letterNeeds(word)) state.usesLeft[index] -= times;
  state.score += word.length;
  state.history.push({ round: state.round, prompt: state.prompt.text, word, gained: word.length });
  state.feedback = {
    kind: 'good',
    text: `"${word.toUpperCase()}" melts ${word.length} key${word.length === 1 ? '' : 's'} — +${word.length} points.`,
  };
  if (state.round >= TOTAL_ROUNDS) {
    state.status = 'over';
    state.endKind = 'cleared';
    state.prompt = null;
  } else {
    state.round += 1;
    dealPrompt(state);
  }
  return state;
}

/** The player gives up: the game ends with the score as it stands. */
export function giveUp(state) {
  if (state.status !== 'playing') return state;
  state.status = 'over';
  state.endKind = 'gaveup';
  return state;
}

/** The letters whose keys are fully melted, in alphabet order. */
export function deadLetters(state) {
  const dead = [];
  for (let index = 0; index < 26; index += 1) {
    if (state.usesLeft[index] === 0) dead.push(LETTERS[index]);
  }
  return dead;
}
