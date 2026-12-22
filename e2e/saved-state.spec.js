// R5.1, R5.2: the game keeps its state in local storage (key REACT_TETRIS) and continues after a reload.
//
// The two files in e2e/fixtures/ hold raw stored strings captured once from the build of release 1.0.1
// (the current release): the game was opened at ?lan=en with Math.random seeded, level 3 and 4 start
// lines were chosen, pieces were dropped with Space and the REACT_TETRIS value was copied from local
// storage, once in the middle of a round ("playing") and once at the menu after two rounds ("menu").
// This spec only reads them and never regenerates them, so they keep standing for what that release
// saved, however the game is built later.
const { test, expect } = require('@playwright/test');
const menuFixture = require('./fixtures/release-1.0.1-menu.json');
const playingFixture = require('./fixtures/release-1.0.1-playing.json');
const {
  openGame, advance, reload, controlsFor, readSaved, decodeSaved, readPanelNumber, readScoreLabel, boardCells,
  filledCount, logoVisible, STORAGE_KEY,
} = require('./support');

test.describe('saved state (R5.1)', () => {
  test('menu settings are kept and restored after a reload', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en' });
    const first = await readSaved(page); // the menu is stored from the start
    expect(first.speedStart).toBe(1);
    expect(first.startLines).toBe(0);
    for (const name of ['right', 'right', 'rotate', 'rotate', 'rotate']) await press(page, name);
    const saved = await readSaved(page);
    expect(saved.speedStart).toBe(3);
    expect(saved.startLines).toBe(3);
    await reload(page);
    expect(await readPanelNumber(page, 'level')).toBe(3);
    expect(await readPanelNumber(page, 'startLine')).toBe(3);
    expect(await logoVisible(page)).toBe(true);
  });

  test('the score and the high score of a round are kept and shown after a reload', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en' });
    await press(page, 'drop'); // start
    await advance(page, 100);
    await press(page, 'drop'); // drop a piece
    await advance(page, 300);
    await press(page, 'reset');
    await advance(page, 3000);
    const saved = await readSaved(page);
    expect(saved.cur).toBeNull();
    expect(saved.points).toBeGreaterThan(0);
    expect(saved.max).toBe(saved.points);
    await reload(page);
    const labels = {};
    for (let i = 0; i < 70; i++) {
      const label = await readScoreLabel(page);
      labels[label] = await readPanelNumber(page, label);
      await advance(page, 100);
    }
    expect(labels).toEqual({ lastRound: saved.points, highestScore: saved.max });
  });

  test('a running game is kept and continues where it was after a reload', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en', seed: 5 });
    for (const name of ['right', 'rotate', 'rotate']) await press(page, name);
    await press(page, 'drop'); // start with level 2 and 2 start lines
    await advance(page, 100);
    await press(page, 'left');
    await advance(page, 900); // the piece has fallen a little
    const before = await boardCells(page);
    expect(await filledCount(page)).toBeGreaterThan(0);
    const saved = await readSaved(page);
    expect(saved.cur).not.toBeNull();
    expect(saved.speedRun).toBe(2);
    await reload(page, { settle: 0 });
    expect(await logoVisible(page)).toBe(false);
    expect(await boardCells(page)).toEqual(before); // same stack and same piece in the same place
    expect(await readPanelNumber(page, 'level')).toBe(2);
    expect(await readPanelNumber(page, 'cleans')).toBe(0);
    await advance(page, 3000); // and it keeps falling
    expect(await boardCells(page)).not.toEqual(before);
    expect(await filledCount(page)).toBeGreaterThanOrEqual(before.flat().filter((c) => c === 1).length - 1);
  });

  test('a paused game stays paused after a reload', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en', seed: 5 });
    await press(page, 'drop');
    await advance(page, 100);
    await press(page, 'pause');
    expect((await readSaved(page)).pause).toBe(true);
    const before = await boardCells(page);
    await reload(page, { settle: 0 });
    await advance(page, 5000);
    expect(await boardCells(page)).toEqual(before);
    expect((await readSaved(page)).pause).toBe(true);
  });
});

// The board the player sees for a saved game: the stack plus the falling piece.
const boardOf = (state) => {
  const board = state.matrix.map((row) => row.slice());
  state.cur.shape.forEach((row, y) => row.forEach((cell, x) => {
    if (cell && state.cur.xy[0] + y >= 0) {
      board[state.cur.xy[0] + y][state.cur.xy[1] + x] = 1;
    }
  }));
  return board;
};

test.describe('state saved by release 1.0.1 still loads (R5.2)', () => {
  test('a menu state shows its settings and scores', async ({ page }) => {
    const saved = decodeSaved(menuFixture.stored);
    expect(saved.cur).toBeNull();
    expect(saved.points).toBeGreaterThan(0);
    expect(saved.max).toBeGreaterThan(saved.points);
    await openGame(page, { lan: 'en', saved: menuFixture.stored });
    expect(await readPanelNumber(page, 'level')).toBe(saved.speedStart);
    expect(await readPanelNumber(page, 'startLine')).toBe(saved.startLines);
    expect(await logoVisible(page)).toBe(true);
    const labels = {};
    for (let i = 0; i < 70; i++) {
      const label = await readScoreLabel(page);
      labels[label] = await readPanelNumber(page, label);
      await advance(page, 100);
    }
    expect(labels).toEqual({ lastRound: saved.points, highestScore: saved.max });
    // the stored value is left in the current format once the game saves again
    expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBeTruthy();
  });

  test('a running game continues with its board, score and level', async ({ page }) => {
    const saved = decodeSaved(playingFixture.stored);
    expect(saved.cur).not.toBeNull();
    await openGame(page, { lan: 'en', saved: playingFixture.stored, settle: 0 });
    // the game continues at once (no menu start-up animation) with the saved board and piece
    expect(await logoVisible(page)).toBe(false);
    expect(await boardCells(page)).toEqual(boardOf(saved));
    expect(await readPanelNumber(page, 'level')).toBe(saved.speedRun);
    expect(await readPanelNumber(page, 'cleans')).toBe(saved.clearLines);
    const scoreLabel = saved.points >= saved.max ? 'highestScore' : 'point';
    expect(await readScoreLabel(page)).toBe(scoreLabel);
    expect(await readPanelNumber(page, scoreLabel)).toBe(saved.points);
    await advance(page, 3000);
    expect(await boardCells(page)).not.toEqual(boardOf(saved)); // the piece falls on
  });
});
