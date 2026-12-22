const { text } = require('./labels');
const { STORAGE_KEY, encodeSaved } = require('./saved');

const START_TIME = new Date('2024-01-15T10:00:00');

// Replace Math.random with a small seeded generator so the pieces and start lines repeat.
const seedRandom = (seed) => {
  let a = seed >>> 0; // eslint-disable-line no-bitwise
  Math.random = () => {
    a = (a + 0x6D2B79F5) >>> 0; // eslint-disable-line no-bitwise
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); // eslint-disable-line no-bitwise
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); // eslint-disable-line no-bitwise
    return (((t ^ (t >>> 14)) >>> 0) / 4294967296); // eslint-disable-line no-bitwise
  };
};

// Move the fake clock forward, running every timer that falls due.
const advance = (page, ms) => page.clock.runFor(ms);

const languageOf = (page) => new URL(page.url()).searchParams.get('lan');

/**
 * Open the built game with a controlled clock, a seeded Math.random and no third-party requests.
 * Options: query (full query string, e.g. '?lan=en'), lan, saved (object or raw stored string,
 * written before the page loads when nothing is stored yet), seed, time, settle (game time to run
 * after loading, 3000 ms by default; a saved running game that must be looked at as loaded uses 0).
 */
const openGame = async (page, {
  lan, query, saved, seed = 1, time = START_TIME, settle = 3000,
} = {}) => {
  // Only the local server is reachable; the GitHub buttons in the guide are not loaded.
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  await page.addInitScript(seedRandom, seed);
  if (saved) {
    const raw = typeof saved === 'string' ? saved : encodeSaved(saved);
    await page.addInitScript(([key, value]) => {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, value);
      }
    }, [STORAGE_KEY, raw]);
  }
  await page.clock.install({ time });
  await page.clock.pauseAt(new Date(time.getTime() + 1000));
  await page.goto(query !== undefined ? `/${query}` : `/${lan ? `?lan=${lan}` : ''}`);
  await page.locator('[data-testid="matrix"]').waitFor();
  if (settle) {
    await advance(page, settle); // the start-up reset animation runs 41 steps of 40 ms
  }
  return page;
};

// Reload the page (the fake clock and the stored state stay). A game that was running continues at
// once; a menu needs the start-up animation time, so settle defaults to 3000 ms.
const reload = async (page, { settle = 3000 } = {}) => {
  await page.reload();
  await page.locator('[data-testid="matrix"]').waitFor();
  if (settle) {
    await advance(page, settle);
  }
};

module.exports = { START_TIME, advance, openGame, reload, languageOf, text };
