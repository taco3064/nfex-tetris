// R3.10, R3.11: S toggles the sound and its icon; the panel shows score, lines, level, next piece and clock.
const { test, expect } = require('@playwright/test');
const {
  openGame, advance, controlsFor, playingState, PIECES, readScore, readPanelNumber, nextPiece, nextType,
  currentPiece, trimmed, trimmedShape, soundIcon, readClock, pageClock, installSoundCounter, soundsPlayed,
  soundReady, readSaved, text,
} = require('./support');

test.describe('sound (R3.10)', () => {
  test('S switches the sound icon off and on in the menu', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en' });
    expect(await soundIcon(page)).toBe('on');
    await press(page, 'sound');
    expect(await soundIcon(page)).toBe('off');
    expect((await readSaved(page)).music).toBe(false);
    await press(page, 'sound');
    expect(await soundIcon(page)).toBe('on');
    expect((await readSaved(page)).music).toBe(true);
  });

  test('S switches the sound icon off and on during a game', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en' });
    await press(page, 'drop');
    await advance(page, 300);
    await press(page, 'sound');
    expect(await soundIcon(page)).toBe('off');
    await advance(page, 1000);
    await press(page, 'sound');
    expect(await soundIcon(page)).toBe('on');
  });

  test('sounds play only while the sound is on', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await installSoundCounter(page);
    await openGame(page, { lan: 'en', settle: 0, saved: playingState({ type: 'T', xy: [5, 4] }) });
    // The game fetches and decodes its sound file in real time.
    await expect.poll(() => soundReady(page), { timeout: 15000 }).toBe(true);

    const before = await soundsPlayed(page);
    await press(page, 'rotate');
    expect(await soundsPlayed(page)).toBe(before + 1);
    await press(page, 'left');
    expect(await soundsPlayed(page)).toBe(before + 2);
    await press(page, 'drop');
    expect(await soundsPlayed(page)).toBe(before + 3);
    await advance(page, 100);

    await press(page, 'sound');
    expect(await soundIcon(page)).toBe('off');
    const quiet = await soundsPlayed(page);
    await press(page, 'rotate');
    await press(page, 'left');
    await press(page, 'down');
    await press(page, 'drop');
    expect(await soundsPlayed(page)).toBe(quiet);
    await advance(page, 100);

    await press(page, 'sound');
    expect(await soundIcon(page)).toBe('on');
    await press(page, 'rotate');
    expect(await soundsPlayed(page)).toBe(quiet + 1);
  });
});

test.describe('panel (R3.11)', () => {
  test('score, lines, level and the next piece match the game', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, {
      lan: 'en',
      settle: 0,
      saved: playingState({
        type: 'T', xy: [5, 4], points: 1234, clearLines: 25, speedStart: 1, speedRun: 2, next: 'L',
      }),
    });
    expect(await readScore(page)).toBe(1234);
    expect(await readPanelNumber(page, 'cleans')).toBe(25);
    expect(await readPanelNumber(page, 'level')).toBe(2);
    expect(await nextPiece(page)).toEqual([[0, 0, 1, 0], [1, 1, 1, 0]]);

    await press(page, 'drop');
    expect(await readScore(page)).toBe(1234 + 12); // 10 + (2 - 1) * 2
    await advance(page, 100 + 650); // the next piece appears and has fallen once
    const falling = (await currentPiece(page)).filter(([r]) => r < 4);
    expect(trimmed(falling)).toEqual(trimmedShape(PIECES.L));
    expect(await readPanelNumber(page, 'cleans')).toBe(25);
  });

  test('the score label shows the high score while the score is the best one', async ({ page }) => {
    await openGame(page, {
      lan: 'en', settle: 0, saved: playingState({ points: 500, max: 500 }),
    });
    expect(await page.getByText(text('highestScore', 'en'), { exact: true }).count()).toBe(1);
    expect(await readPanelNumber(page, 'highestScore')).toBe(500);
  });

  for (const type of Object.keys(PIECES)) {
    test(`the next piece grid shows the ${type} shape`, async ({ page }) => {
      await openGame(page, { lan: 'en', settle: 0, saved: playingState({ next: type }) });
      expect(await nextType(page)).toBe(type);
      const grid = await nextPiece(page);
      expect(grid).toHaveLength(2);
      expect(grid.every((row) => row.length === 4)).toBe(true);
    });
  }

  test('the clock shows the hour and minute with a colon that changes every second', async ({ page }) => {
    await openGame(page, { lan: 'en', settle: 0 });
    expect(await readClock(page)).toEqual(await pageClock(page));
    const colons = [];
    for (let i = 0; i < 6; i++) {
      await advance(page, 1000);
      const shown = await readClock(page);
      expect(shown).toEqual(await pageClock(page));
      colons.push(shown.colon);
    }
    expect(colons.every((c, i) => i === 0 || c !== colons[i - 1])).toBe(true);
    expect(new Set(colons)).toEqual(new Set(['lit', 'dim']));
  });

  test('the minute advances after 60 seconds', async ({ page }) => {
    await openGame(page, { lan: 'en', settle: 0 });
    const first = await readClock(page);
    await advance(page, 60000);
    const later = await readClock(page);
    expect(later).toEqual(await pageClock(page));
    expect(Number(later.minute)).toBe((Number(first.minute) + 1) % 60);
  });
});
