// R3.6, R3.7: P pauses and resumes, a hidden tab stops the fall and showing it resumes at the same speed.
const { test, expect } = require('@playwright/test');
const {
  openGame, advance, controlsFor, menuState, pieceBottom, expectFallsPerInterval, pauseIcon, setTabHidden,
  readSaved, INTERVALS,
} = require('./support');

const startAt = async (page, press, level = 1) => {
  await openGame(page, { lan: 'en', saved: menuState({ speedStart: level, speedRun: level, next: 'O' }) });
  await press(page, 'drop');
};

test.describe('pause (R3.6)', () => {
  test('P stops the fall, the pause icon blinks, P again resumes with a full interval', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await startAt(page, press);
    await advance(page, 800); // one fall
    await advance(page, 300);
    const bottom = await pieceBottom(page);
    expect(bottom).toBe(1);
    expect(await pauseIcon(page)).toBe('unlit');

    await press(page, 'pause');
    expect((await readSaved(page)).pause).toBe(true);
    // The icon changes every 250 ms.
    const icon = [];
    for (let i = 0; i < 8; i++) {
      await advance(page, 249);
      icon.push(await pauseIcon(page));
      await advance(page, 1);
      icon.push(await pauseIcon(page));
    }
    expect(icon).toEqual(['unlit', 'lit', 'lit', 'unlit', 'unlit', 'lit', 'lit', 'unlit', 'unlit', 'lit', 'lit', 'unlit', 'unlit', 'lit', 'lit', 'unlit']);
    await advance(page, 10000);
    expect(await pieceBottom(page)).toBe(bottom);

    await press(page, 'pause');
    expect((await readSaved(page)).pause).toBe(false);
    expect(await pauseIcon(page)).toBe('unlit');
    await advance(page, 2000);
    expect(await pauseIcon(page)).toBe('unlit');
    expect(await pieceBottom(page)).toBe(bottom + 2); // 800 ms each: two falls in 2000 ms
  });

  test('nothing falls while paused, at any level', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await startAt(page, press, 6);
    await advance(page, 400);
    const bottom = await pieceBottom(page);
    await press(page, 'pause');
    await advance(page, 10000);
    expect(await pieceBottom(page)).toBe(bottom);
    await press(page, 'pause');
    await expectFallsPerInterval(page, { interval: INTERVALS[5], count: 3 });
  });
});

test.describe('hidden tab (R3.7)', () => {
  test('a hidden tab stops the fall and showing it resumes at the same speed', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await startAt(page, press, 3);
    await advance(page, 600); // one fall at 500 ms
    const bottom = await pieceBottom(page);
    expect(bottom).toBe(1);

    await setTabHidden(page, true);
    await advance(page, 10000);
    expect(await pieceBottom(page)).toBe(bottom);

    await setTabHidden(page, false);
    await expectFallsPerInterval(page, { interval: INTERVALS[2], count: 4 });
  });

  test('a hidden tab does not resume a paused game when shown', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await startAt(page, press);
    await press(page, 'pause');
    const bottom = await pieceBottom(page);
    await setTabHidden(page, true);
    await setTabHidden(page, false);
    await advance(page, 5000);
    expect(await pieceBottom(page)).toBe(bottom);
  });
});
