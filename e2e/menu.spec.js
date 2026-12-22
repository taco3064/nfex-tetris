// R2.1-R2.6: the menu shown before a game starts.
const { test, expect } = require('@playwright/test');
const {
  openGame, advance, controlsFor, readPanelNumber, readScoreLabel, logoVisible, dragonPicture,
  filledCount, panelLabel, menuState, lanOf,
} = require('./support');

const level = (page) => readPanelNumber(page, 'level');
const startLine = (page) => readPanelNumber(page, 'startLine');

test.describe('level and start lines (R2.1, R2.2)', () => {
  test('level goes 1 to 6 with right and wraps back to 1', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en' });
    expect(await level(page)).toBe(1);
    for (const expected of [2, 3, 4, 5, 6, 1, 2]) {
      await press(page, 'right');
      expect(await level(page)).toBe(expected);
    }
  });

  test('level goes down with left and wraps from 1 to 6', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en' });
    for (const expected of [6, 5, 4, 3, 2, 1, 6]) {
      await press(page, 'left');
      expect(await level(page)).toBe(expected);
    }
  });

  test('start lines go 0 to 10 with up and wrap back to 0', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en' });
    expect(await startLine(page)).toBe(0);
    for (const expected of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0, 1]) {
      await press(page, 'rotate');
      expect(await startLine(page)).toBe(expected);
    }
  });

  test('start lines go down with down and wrap from 0 to 10', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en' });
    for (const expected of [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 10]) {
      await press(page, 'down');
      expect(await startLine(page)).toBe(expected);
    }
  });
});

test.describe('holding a direction repeats it (R2.3)', () => {
  test('a short hold moves one step, a long hold repeats after 200 ms every 100 ms', async ({ page }, info) => {
    const { hold } = controlsFor(info);
    await openGame(page, { lan: 'en' });
    await hold(page, 'right', 150); // released before the first repeat
    expect(await level(page)).toBe(2);
    await advance(page, 1000); // nothing repeats once released
    expect(await level(page)).toBe(2);
    await hold(page, 'right', 200); // one more step at 200 ms
    expect(await level(page)).toBe(4);
    await hold(page, 'right', 500); // steps at 0, 200, 300, 400, 500 ms: 4 -> 5,6,1,2,3
    expect(await level(page)).toBe(3);
  });

  test('left repeats downwards', async ({ page }, info) => {
    const { hold } = controlsFor(info);
    await openGame(page, { lan: 'en' });
    await hold(page, 'left', 300); // steps at 0, 200, 300 ms: 1 -> 6,5,4
    expect(await level(page)).toBe(4);
  });

  test('up and down repeat the start lines', async ({ page }, info) => {
    const { hold } = controlsFor(info);
    await openGame(page, { lan: 'en' });
    await hold(page, 'rotate', 500); // 5 steps
    expect(await startLine(page)).toBe(5);
    await hold(page, 'down', 700); // 0, 200, 300, 400, 500, 600, 700 ms: 7 steps back, wrapping
    expect(await startLine(page)).toBe(9);
  });
});

test.describe('logo (R2.4)', () => {
  test('the dragon logo is shown without a game and moves', async ({ page }) => {
    await openGame(page, { lan: 'en' });
    expect(await logoVisible(page)).toBe(true);
    const pictures = new Set();
    for (let i = 0; i < 80; i++) {
      pictures.add(await dragonPicture(page));
      await advance(page, 100);
    }
    expect(pictures.size).toBeGreaterThan(1);
  });
});

test.describe('score panel (R2.5)', () => {
  // Advance in 100 ms steps until the label in the score row changes; returns the new label and the
  // time that passed.
  const waitForChange = async (page) => {
    const before = await readScoreLabel(page);
    for (let i = 1; i <= 80; i++) {
      await advance(page, 100);
      const now = await readScoreLabel(page);
      if (now !== before) return { label: now, elapsed: i * 100 };
    }
    throw new Error('the score label never changed');
  };

  test('after a round with points the last score and the high score alternate every 3 seconds', async ({ page }) => {
    await openGame(page, { lan: 'en', saved: menuState({ points: 120, max: 800 }) });
    // Wait for a change so that the panel is at the start of a phase; then each phase lasts 3 s.
    let { label } = await waitForChange(page);
    const numbers = { lastRound: 120, highestScore: 800 };
    for (let i = 0; i < 4; i++) {
      expect(await readPanelNumber(page, label)).toBe(numbers[label]);
      const next = await waitForChange(page);
      expect(next.label).toBe(label === 'lastRound' ? 'highestScore' : 'lastRound');
      expect(next.elapsed).toBe(3000);
      label = next.label;
    }
  });

  test('a round played in the page leaves its score and the high score on the panel', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en' });
    expect(await readScoreLabel(page)).toBe('highestScore');
    expect(await readPanelNumber(page, 'highestScore')).toBe(0);
    await press(page, 'drop'); // start
    await advance(page, 100);
    await press(page, 'drop'); // drop the first piece: scores points
    await advance(page, 300);
    await press(page, 'reset'); // end the round
    await advance(page, 3000);
    const seen = new Set();
    for (let i = 0; i < 70; i++) {
      seen.add(await readScoreLabel(page));
      await advance(page, 100);
    }
    expect([...seen].sort()).toEqual(['highestScore', 'lastRound']);
    const points = await readPanelNumber(page, 'lastRound');
    expect(points).toBeGreaterThan(0);
  });

  test('without a round played only the high score shows', async ({ page }) => {
    await openGame(page, { lan: 'en', saved: menuState({ points: 0, max: 500 }) });
    for (let i = 0; i < 4; i++) {
      expect(await readScoreLabel(page)).toBe('highestScore');
      expect(await readPanelNumber(page, 'highestScore')).toBe(500);
      await advance(page, 3000);
    }
  });
});

test.describe('starting a game (R2.6)', () => {
  for (const name of ['drop', 'pause', 'reset']) {
    // On desktop these are the keys Space, P and R; on mobile the matching buttons.
    test(`${name} starts a game`, async ({ page }, info) => {
      const { press } = controlsFor(info);
      await openGame(page, { lan: 'en' });
      expect(await logoVisible(page)).toBe(true);
      expect(await filledCount(page)).toBe(0);
      await press(page, name);
      await advance(page, 100);
      expect(await logoVisible(page)).toBe(false);
      expect(await filledCount(page)).toBeGreaterThan(0);
      await expect(panelLabel(page, 'cleans')).toBeVisible();
      expect(lanOf(page)).toBe('en');
    });
  }
});
