// The dictionary: unpacks the packed word data, answers "is this a word?",
// and works out which words can still be played with the keys that are left.
//
// Every word is stored with the letters it needs, as [letterIndex, times]
// pairs (a letter never appears more than twice in a dictionary word, which
// matches the game's two uses per key).

import { WORDS_TEXT } from './words-data.js';

const entries = [];
const wordSet = new Set();

for (const word of WORDS_TEXT.split(' ')) {
  if (word.length === 0) continue;
  const needs = [];
  const seen = new Map();
  for (const ch of word) {
    const index = ch.charCodeAt(0) - 97;
    seen.set(index, (seen.get(index) ?? 0) + 1);
  }
  for (const [index, times] of seen) needs.push([index, times]);
  entries.push({ word, needs });
  wordSet.add(word);
}

/** True when `word` (lowercase) is in the dictionary. */
export function isWord(word) {
  return wordSet.has(word);
}

/** How many words the dictionary holds. */
export function dictionarySize() {
  return entries.length;
}

/**
 * The letter needs of any typed word, as a Map of letterIndex -> times used.
 * Works for words that are not in the dictionary too.
 */
export function letterNeeds(word) {
  const seen = new Map();
  for (const ch of word) {
    const index = ch.charCodeAt(0) - 97;
    if (index >= 0 && index < 26) seen.set(index, (seen.get(index) ?? 0) + 1);
  }
  return seen;
}

/**
 * Every dictionary word that can still be played: for each letter it needs,
 * the keys left (usesLeft, 26 counts) must cover it.
 */
export function playableWords(usesLeft) {
  const playable = [];
  for (const entry of entries) {
    let fits = true;
    for (const [index, times] of entry.needs) {
      if (usesLeft[index] < times) {
        fits = false;
        break;
      }
    }
    if (fits) playable.push(entry.word);
  }
  return playable;
}
