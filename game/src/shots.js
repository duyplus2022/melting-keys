// The screenshot scenes behind ?shot=start|play|end&seed=N. Each scene is
// staged by playing the real engine forward with a simple bot, so a shot is
// a frame a real game can reach, and the same seed always stages the same
// frame: start shows the rules, play shows a round in progress with a word
// half typed and its melt preview lit, end shows a finished game.

import { createGame, submitWord } from './engine.js';
import { playableWords } from './dictionary.js';
import { makeRandom } from './random.js';

// How ordinary a word looks, from its letters: the rough frequency order of
// English letters, commonest first. A word built from everyday letters is
// one a person might actually play; the bot prefers those, so the staged
// frames show a human-looking game rather than a scrabble dictionary dive.
const LETTER_RANK = 'etaoinsrhlducmfpgywbkvhxzqj';

function ordinariness(word) {
  let score = 0;
  for (const ch of word) score += 26 - LETTER_RANK.indexOf(ch);
  return score;
}

/**
 * The bot's word choice: among the playable words that fit the prompt, one
 * of middling length (5-7 letters when there is one) built from ordinary
 * letters — greedy enough to score, careless enough to melt a few keys,
 * like a hurried player.
 */
function botWord(state) {
  const fitting = playableWords(state.usesLeft).filter((w) => state.prompt.test(w));
  if (fitting.length === 0) return null;
  const middling = fitting.filter((w) => w.length >= 5 && w.length <= 7);
  const pool = middling.length > 0 ? middling : fitting;
  const ranked = [...pool].sort((a, b) => ordinariness(b) - ordinariness(a));
  return state.random.pick(ranked.slice(0, Math.min(6, ranked.length)));
}

function playRounds(state, rounds) {
  for (let i = 0; i < rounds && state.status === 'playing'; i += 1) {
    const word = botWord(state);
    if (word === null) break;
    submitWord(state, word);
  }
}

/** Stages the named scene and returns the view draw() should show. */
export function stageShot(name, seed) {
  if (name === 'play') {
    const state = createGame(makeRandom(seed));
    playRounds(state, 3);
    if (state.status !== 'playing') return { screen: 'over', state };
    const answer = botWord(state);
    const input = answer === null ? '' : answer.slice(0, Math.min(5, answer.length));
    return { screen: 'play', state, input };
  }
  if (name === 'end') {
    const state = createGame(makeRandom(seed));
    playRounds(state, 8);
    return { screen: 'over', state };
  }
  return { screen: 'start' };
}
