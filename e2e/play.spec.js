// R3.1, R3.2: the piece falls one row per interval of the level; arrows move, up rotates, space drops.
const { test, expect } = require('@playwright/test');
const {
  openGame, advance, controlsFor, menuState, INTERVALS, PIECES, playingState, boardWith, stackRows, currentPiece,
  shifted, trimmedShape, trimmed, readScore, readPanelNumber, nextType, expectFallsPerInterval,
  boardCells, readSaved,
} = require('./support');

const menuAt = (speed, extra = {}) => menuState({ speedStart: speed, speedRun: speed, next: 'O', ...extra });

// Start a round from the menu with the drop button; the first piece starts falling at once.
const startRound = async (page, press) => {
  await press(page, 'drop');
};

// Pause and resume: the fall timer starts again with a full interval.
const restartFall = async (page, press) => {
  await press(page, 'pause');
  await press(page, 'pause');
};

test.describe('falling (R3.1)', () => {
  for (let level = 1; level <= 6; level++) {
    test(`level ${level}: one row per ${INTERVALS[level - 1]} ms`, async ({ page }, info) => {
      const { press } = controlsFor(info);
      await openGame(page, { lan: 'en', saved: menuAt(level) });
      await startRound(page, press);
      expect(await readPanelNumber(page, 'level')).toBe(level);
      await expectFallsPerInterval(page, { interval: INTERVALS[level - 1], count: 4 });
    });
  }

  test('level 3 chosen in the menu falls every 500 ms', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en', saved: menuAt(3) });
    await startRound(page, press);
    await expectFallsPerInterval(page, { interval: 500, count: 3 });
  });

  test('level 3 reached by clearing lines from level 1 falls every 500 ms', async ({ page }, info) => {
    const { press } = controlsFor(info);
    // 39 lines at start level 1 is level 2; one more line makes 40 lines: level 3.
    const matrix = stackRows(19, [0, 1, 2, 3]);
    await openGame(page, {
      lan: 'en',
      settle: 0,
      saved: playingState({
        type: 'I', xy: [5, 0], matrix, speedStart: 1, speedRun: 2, clearLines: 39, next: 'O',
      }),
    });
    await press(page, 'drop');
    await advance(page, 700); // the flash, then the next piece appears
    expect(await readPanelNumber(page, 'level')).toBe(3);
    // The first fall of the piece that appears with the clear still follows the level before it.
    await advance(page, 650);
    await expectFallsPerInterval(page, { interval: 500, count: 3 });
  });

  test('level 3 with 10 start lines falls every 500 ms', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, { lan: 'en', saved: menuAt(3, { startLines: 10 }) });
    await startRound(page, press);
    const board = await boardCells(page);
    const stack = board.map((row, r) => row.map((cell) => (r >= 10 && cell ? 1 : 0)));
    expect(stack.flat().filter(Boolean).length).toBeGreaterThan(30);
    await expectFallsPerInterval(page, { interval: 500, count: 3, stack });
  });

  test('points and cleared lines do not change the interval', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await openGame(page, {
      lan: 'en',
      settle: 0,
      saved: playingState({
        type: 'O', speedStart: 3, speedRun: 3, points: 54321, clearLines: 7, next: 'O',
      }),
    });
    await restartFall(page, press);
    await expectFallsPerInterval(page, { interval: 500, count: 3 });
  });
});

test.describe('moving (R3.2)', () => {
  const open = (page, state) => openGame(page, { lan: 'en', settle: 0, saved: playingState(state) });

  test('left and right move one column per press, down one row', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await open(page, { type: 'T', xy: [5, 4] });
    const start = await currentPiece(page);
    expect(start).toEqual([[5, 5], [6, 4], [6, 5], [6, 6]]);
    await press(page, 'left');
    expect(await currentPiece(page)).toEqual(shifted(start, 0, -1));
    await press(page, 'left');
    expect(await currentPiece(page)).toEqual(shifted(start, 0, -2));
    await press(page, 'right');
    expect(await currentPiece(page)).toEqual(shifted(start, 0, -1));
    await press(page, 'right');
    await press(page, 'right');
    expect(await currentPiece(page)).toEqual(shifted(start, 0, 1));
    await press(page, 'down');
    expect(await currentPiece(page)).toEqual(shifted(start, 1, 1));
    await press(page, 'down');
    expect(await currentPiece(page)).toEqual(shifted(start, 2, 1));
  });

  test('up rotates the piece', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await open(page, { type: 'T', xy: [5, 4] });
    await press(page, 'rotate');
    expect(await currentPiece(page)).toEqual([[5, 5], [6, 4], [6, 5], [7, 5]]);
    await press(page, 'rotate');
    expect(await currentPiece(page)).toEqual([[6, 4], [6, 5], [6, 6], [7, 5]]);
    await press(page, 'rotate');
    await press(page, 'rotate');
    expect(await currentPiece(page)).toEqual([[5, 5], [6, 4], [6, 5], [6, 6]]);
  });

  test('every piece keeps its shape when it rotates and has four cells', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await open(page, { type: 'L', xy: [5, 4] });
    expect(trimmed(await currentPiece(page))).toEqual(trimmedShape(PIECES.L));
    await press(page, 'rotate');
    const turned = await currentPiece(page);
    expect(turned).toHaveLength(4);
    expect(trimmed(turned)).not.toEqual(trimmedShape(PIECES.L));
  });

  test('the piece stops at the left wall', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await open(page, { type: 'T', xy: [5, 0] });
    const start = await currentPiece(page);
    await press(page, 'left');
    expect(await currentPiece(page)).toEqual(start);
    await press(page, 'right');
    expect(await currentPiece(page)).toEqual(shifted(start, 0, 1));
  });

  test('the piece stops at the right wall', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await open(page, { type: 'T', xy: [5, 7] });
    const start = await currentPiece(page);
    await press(page, 'right');
    expect(await currentPiece(page)).toEqual(start);
    await press(page, 'left');
    expect(await currentPiece(page)).toEqual(shifted(start, 0, -1));
  });

  // Cells of a board that show anything: a piece resting on the stack is drawn as flashing cells.
  const lit = (board) => board.flatMap((row, r) => row.map((cell, c) => (cell ? [r, c] : null)).filter(Boolean));

  test('space puts the piece at the lowest free place and the next piece comes 100 ms later', async ({ page }, info) => {
    const { press } = controlsFor(info);
    const stack = boardWith([[19, 3], [19, 4], [19, 5], [19, 6], [19, 7], [18, 4]]);
    await open(page, {
      type: 'T', xy: [5, 4], matrix: stack, next: 'L',
    });
    expect(await nextType(page)).toBe('L');
    await press(page, 'drop');
    const landed = lit(await boardCells(page));
    expect(landed).toHaveLength(10);
    expect(landed).toEqual(expect.arrayContaining([[16, 5], [17, 4], [17, 5], [17, 6]]));
    await advance(page, 99);
    expect(lit(await boardCells(page))).toEqual(landed);
    await advance(page, 1);
    // The next piece is the one the panel showed; only its lower row is on the board at first.
    const board = await boardCells(page);
    expect(board[0].filter((c) => c === 1)).toHaveLength(3);
    expect(board[0].indexOf(1)).toBe(4);
    expect(await readScore(page)).toBe(10);
    expect((await readSaved(page)).cur.type).toBe('L');
  });

  test('space on an empty board puts the piece on the floor', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await open(page, { type: 'I', xy: [5, 3] });
    await press(page, 'drop');
    expect(lit(await boardCells(page))).toEqual([[19, 3], [19, 4], [19, 5], [19, 6]]);
  });
});
