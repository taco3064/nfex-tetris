// R3.8, R3.9: R ends the round; the board fills from the bottom, empties from the top, then the menu shows.
const { test, expect } = require('@playwright/test');
const {
  openGame, advance, controlsFor, menuState, playingState, boardWith, stackRows, boardCells, logoVisible,
  readPanelNumber, readSaved, readScoreLabel, filledCount,
} = require('./support');

const full = (row) => row.every((c) => c === 1);
const empty = (row) => row.every((c) => c === 0);

// Sample the board every 40 ms from the moment the round ends: the rows fill one by one from the
// bottom (20 steps), then empty one by one from the top (20 steps), then the menu is back.
const expectEndAnimation = async (page) => {
  for (let step = 1; step <= 40; step++) {
    await advance(page, 40);
    const board = await boardCells(page);
    if (step <= 20) {
      board.slice(20 - step).forEach((row, i) => expect(full(row), `step ${step}: row ${20 - step + i} is full`).toBe(true));
      if (step < 20) expect(full(board[19 - step]), `step ${step}: the row above the filled ones is not full`).toBe(false);
      expect(await logoVisible(page)).toBe(false);
    } else {
      const gone = step - 20;
      board.slice(0, gone).forEach((row, i) => expect(empty(row), `step ${step}: row ${i} is empty`).toBe(true));
      board.slice(gone).forEach((row, i) => expect(full(row), `step ${step}: row ${gone + i} is still full`).toBe(true));
    }
  }
  await advance(page, 40);
  expect(await filledCount(page)).toBe(0);
  expect((await boardCells(page)).flat().every((c) => c === 0)).toBe(true);
  await advance(page, 3000); // the dragon logo comes back with the menu
  expect(await logoVisible(page)).toBe(true);
};

const expectMenu = async (page, startLines = 0) => {
  expect(await readScoreLabel(page)).not.toBeNull();
  expect(await readPanelNumber(page, 'startLine')).toBe(startLines);
  expect((await readSaved(page)).cur).toBeNull();
};

test.describe('R ends the round (R3.8)', () => {
  test('R ends a running round', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en' });
    await press(page, 'drop');
    await advance(page, 1000);
    expect(await logoVisible(page)).toBe(false);
    await press(page, 'reset');
    await expectEndAnimation(page);
    await expectMenu(page);
  });

  test('R ends a paused round', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en' });
    await press(page, 'drop');
    await advance(page, 1000);
    await press(page, 'pause');
    expect((await readSaved(page)).pause).toBe(true);
    await press(page, 'reset');
    await expectEndAnimation(page);
    await expectMenu(page);
    expect((await readSaved(page)).pause).toBe(false);
  });

  test('R ends a round in progress with cleared lines and keeps the score for the menu', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, {
      lan: 'en', settle: 0, saved: playingState({ clearLines: 12, points: 340, max: 340 }),
    });
    await press(page, 'reset');
    await expectEndAnimation(page);
    // Lines go back to the start lines of the menu.
    await expectMenu(page);
    expect((await readSaved(page)).clearLines).toBe(0);
  });
});

test.describe('end of round (R3.9)', () => {
  test('a stack that reaches the top ends the round the same way', async ({ page }, info) => {
    const { press } = controlsFor(info);
    const matrix = boardWith([]);
    for (let r = 2; r < 20; r++) {
      matrix[r][4] = 1;
      matrix[r][5] = 1;
    }
    await openGame(page, {
      lan: 'en', settle: 0, saved: playingState({ type: 'O', xy: [0, 4], matrix }),
    });
    await press(page, 'drop');
    expect((await boardCells(page))[0].some((c) => c !== 0)).toBe(true);
    await expectEndAnimation(page);
    await expectMenu(page);
    expect((await readSaved(page)).points).toBeGreaterThan(0);
  });

  test('the menu shows the chosen start lines again after the round', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en', saved: menuState({ startLines: 4 }) });
    await press(page, 'drop');
    expect(await filledCount(page)).toBeGreaterThan(8);
    await press(page, 'reset');
    await expectEndAnimation(page);
    await expectMenu(page, 4);
  });

  test('a full board does not leave the stack behind', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, {
      lan: 'en', settle: 0, saved: playingState({ type: 'O', xy: [5, 4], matrix: stackRows(12, [4, 5]) }),
    });
    await press(page, 'reset');
    await expectEndAnimation(page);
  });
});
