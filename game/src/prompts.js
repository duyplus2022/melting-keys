// The prompts: one simple demand per round ("Starts with T, 4+ letters",
// "Ends with E", "No A, 5+ letters"...). A prompt is only ever dealt when at
// least one word that can still be played satisfies it — that guarantee is
// what choosePrompt checks, by counting solutions among the playable words.

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Builds the full pool of prompt instances the game can deal. */
export function promptPool() {
  const pool = [];
  const add = (text, test) => pool.push({ text, test });
  for (const letter of LETTERS) {
    const lower = letter.toLowerCase();
    add(`Starts with ${letter}`, (w) => w.startsWith(lower));
    add(`Starts with ${letter}, 4+ letters`, (w) => w.startsWith(lower) && w.length >= 4);
    add(`Ends with ${letter}`, (w) => w.endsWith(lower));
    add(`Ends with ${letter}, 4+ letters`, (w) => w.endsWith(lower) && w.length >= 4);
    add(`Contains ${letter}`, (w) => w.includes(lower));
    add(`Contains ${letter}, 5+ letters`, (w) => w.includes(lower) && w.length >= 5);
    add(`No ${letter}, 4+ letters`, (w) => !w.includes(lower) && w.length >= 4);
    add(`No ${letter}, 5+ letters`, (w) => !w.includes(lower) && w.length >= 5);
  }
  add('5+ letters, any word', (w) => w.length >= 5);
  add('6+ letters, any word', (w) => w.length >= 6);
  add('7+ letters — a long one', (w) => w.length >= 7);
  add('A double letter (LL, OO, EE...)', (w) => /([a-z])\1/.test(w));
  return pool;
}

/** Would playing `word` leave every key it touches with a use to spare? */
function isGentle(word, usesLeft) {
  const seen = new Map();
  for (const ch of word) {
    const index = ch.charCodeAt(0) - 97;
    seen.set(index, (seen.get(index) ?? 0) + 1);
  }
  for (const [index, times] of seen) {
    if (usesLeft[index] <= times) return false;
  }
  return true;
}

/**
 * How many of the playable words satisfy the prompt (counting stops at
 * cap), and whether any of them is gentle — playable without melting any
 * key away completely.
 */
export function countSolutions(prompt, playable, usesLeft, cap = 30) {
  let count = 0;
  let gentle = false;
  for (const word of playable) {
    if (prompt.test(word)) {
      count += 1;
      if (!gentle && isGentle(word, usesLeft)) gentle = true;
      if (count >= cap && gentle) break;
    }
  }
  return { count, gentle };
}

/**
 * Picks the round's prompt: among the prompts that at least `minSolutions`
 * playable words satisfy, prefers the richer ones (the top band by solution
 * count) and avoids repeating a prompt text already used this game. When
 * three or more prompts in the band have a gentle answer — one that melts
 * no key away — the pick stays among those, so a fragile keyboard is dealt
 * prompts it can answer without dying. That mercy is the only tuning the
 * dealer has; the rules never change.
 * Returns { prompt, solutions } or null when nothing can be dealt.
 */
export function choosePrompt(random, playable, usedTexts, usesLeft, minSolutions = 1) {
  const options = [];
  for (const prompt of promptPool()) {
    const { count, gentle } = countSolutions(prompt, playable, usesLeft);
    if (count >= minSolutions) options.push({ prompt, solutions: count, gentle });
  }
  if (options.length === 0) return null;
  options.sort((a, b) => b.solutions - a.solutions);
  let band = options.slice(0, Math.max(3, Math.ceil(options.length / 3)));
  const gentleBand = band.filter((o) => o.gentle);
  if (gentleBand.length >= 3) band = gentleBand;
  const fresh = band.filter((o) => !usedTexts.has(o.prompt.text));
  return random.pick(fresh.length > 0 ? fresh : band);
}
