// R7.5: how often timed effects happen. One fall per interval and one point award per clear,
// also after pauses, a hidden and shown tab, and a new round.
const { test, expect } = require('@playwright/test');
const {
  openGame, advance, controlsFor, menuState, playingState, stackRows, boardWith, readScore, readPanelNumber,
  expectFallsPerInterval, setTabHidden, INTERVALS,
} = require('./support');

const menuAt = (level) => menuState({ speedStart: level, speedRun: level, next: 'O' });

const pauseCycle = async (page, press) => {
  await advance(page, 300);
  await press(page, 'pause');
  await advance(page, 5000);
  await press(page, 'pause');
};

const tabCycle = async (page) => {
  await advance(page, 300);
  await setTabHidden(page, true);
  await advance(page, 5000);
  await setTabHidden(page, false);
};

const cycles = {
  'one pause and resume': (page, press) => pauseCycle(page, press),
  'three pauses and resumes in a row': async (page, press) => {
    for (let i = 0; i < 3; i++) await pauseCycle(page, press);
  },
  'one hidden and shown tab': (page) => tabCycle(page),
  'two hidden and shown tabs in a row': async (page) => {
    await tabCycle(page);
    await tabCycle(page);
  },
};

test.describe('one fall per interval (R7.5)', () => {
  for (const [name, cycle] of Object.entries(cycles)) {
    test(`after ${name}`, async ({ page }, info) => {
      const { press } = controlsFor(info);
      await openGame(page, { lan: 'en', saved: menuAt(1) });
      await press(page, 'drop');
      await cycle(page, press);
      await expectFallsPerInterval(page, { interval: INTERVALS[0], count: 3 });
    });
  }

  test('after a pause and a tab change together', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en', saved: menuAt(4) });
    await press(page, 'drop');
    await pauseCycle(page, press);
    await tabCycle(page);
    await pauseCycle(page, press);
    await expectFallsPerInterval(page, { interval: INTERVALS[3], count: 3 });
  });

  test('on the next piece after a pause', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en', saved: menuAt(6) });
    await press(page, 'drop');
    await pauseCycle(page, press);
    await press(page, 'drop'); // the piece reaches the floor at once
    await advance(page, 100);
    // Only the new piece is on screen above the stack: it falls every 160 ms.
    const board = await page.locator('[data-testid="matrix"]').evaluate((root) => Array.from(root.children).map((row) => Array.from(row.children).map((c) => c.classList.contains('c') || c.classList.contains('d'))));
    const stack = board.map((row, r) => row.map((cell) => (r >= 18 && cell ? 1 : 0)));
    await expectFallsPerInterval(page, { interval: INTERVALS[5], count: 3, stack });
  });

  test('in a new round after R', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en', saved: menuAt(2) });
    await press(page, 'drop');
    await advance(page, 2000);
    await press(page, 'reset');
    await advance(page, 3000);
    await press(page, 'drop');
    await expectFallsPerInterval(page, { interval: INTERVALS[1], count: 3 });
  });

  test('in a new round after a stack reached the top', async ({ page }, info) => {
    const { press } = controlsFor(info);
    const matrix = boardWith([]);
    for (let r = 2; r < 20; r++) {
      matrix[r][4] = 1;
      matrix[r][5] = 1;
    }
    await openGame(page, {
      lan: 'en', settle: 0, saved: playingState({ type: 'O', xy: [0, 4], matrix, speedStart: 3, speedRun: 3 }),
    });
    await press(page, 'drop');
    await advance(page, 3000);
    await press(page, 'drop');
    expect(await readPanelNumber(page, 'level')).toBe(3);
    await expectFallsPerInterval(page, { interval: INTERVALS[2], count: 3 });
  });

  test('two rounds in a row do not add falls', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en', saved: menuAt(1) });
    for (let i = 0; i < 2; i++) {
      await press(page, 'drop');
      await advance(page, 1000);
      await press(page, 'reset');
      await advance(page, 3000);
    }
    await press(page, 'drop');
    await expectFallsPerInterval(page, { interval: INTERVALS[0], count: 3 });
  });
});

// A one line clear on a seeded board: the score is read before, right after the lock, after the
// flash and five seconds later. Only the lock award and a single clear award may appear.
const expectOneAward = async (page, press) => {
  expect(await readScore(page)).toBe(0);
  await press(page, 'drop');
  expect(await readScore(page)).toBe(10);
  await advance(page, 650);
  expect(await readScore(page)).toBe(10);
  await advance(page, 50);
  expect(await readScore(page)).toBe(110);
  expect(await readPanelNumber(page, 'cleans')).toBe(1);
  await advance(page, 5000);
  expect(await readScore(page)).toBe(110);
  expect(await readPanelNumber(page, 'cleans')).toBe(1);
};

const clearState = () => {
  const matrix = stackRows(19, [0, 1, 2, 3]);
  matrix[18][9] = 1;
  return playingState({
    type: 'I', xy: [5, 0], matrix, next: 'O',
  });
};

test.describe('one award per clear (R7.5)', () => {
  for (const [name, cycle] of Object.entries(cycles)) {
    test(`after ${name}`, async ({ page }, info) => {
      const { press } = controlsFor(info);
      await openGame(page, { lan: 'en', settle: 0, saved: clearState() });
      await cycle(page, press);
      await expectOneAward(page, press);
    });
  }

  test('with the tab hidden and shown during the flash', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en', settle: 0, saved: clearState() });
    await press(page, 'drop');
    await advance(page, 200);
    await setTabHidden(page, true);
    await advance(page, 200);
    await setTabHidden(page, false);
    await advance(page, 300);
    expect(await readScore(page)).toBe(110);
    await advance(page, 5000);
    expect(await readScore(page)).toBe(110);
    expect(await readPanelNumber(page, 'cleans')).toBe(1);
  });
});
