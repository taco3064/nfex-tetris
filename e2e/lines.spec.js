// R3.3, R3.4, R3.5: completed lines flash and disappear, each clear counts once, the level grows with lines.
const { test, expect } = require('@playwright/test');
const {
  openGame, advance, controlsFor, playingState, boardWith, stackRows, readScore, readPanelNumber, boardCells,
  expectFallsPerInterval, INTERVALS,
} = require('./support');

const open = (page, state) => openGame(page, { lan: 'en', settle: 0, saved: playingState(state) });

// A horizontal I above a floor whose row 19 has a four cell gap on the left; a leftover cell sits above.
const oneLine = (extra = {}) => ({
  type: 'I',
  xy: [5, 0],
  matrix: (() => {
    const board = stackRows(19, [0, 1, 2, 3]);
    board[18][9] = 1;
    return board;
  })(),
  ...extra,
});

const row = (board, r) => board[r];

test.describe('clearing lines (R3.3)', () => {
  test('a completed row flashes three times, then disappears and the rows above move down', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await open(page, oneLine());
    await press(page, 'drop');
    // Lit, empty, lit, empty, lit, empty, lit: 100 ms each.
    const seen = [];
    for (let i = 0; i < 7; i++) {
      await advance(page, i === 0 ? 50 : 100);
      const cells = row(await boardCells(page), 19);
      expect(new Set(cells).size, `row 19 is all alike at ${50 + (i * 100)} ms`).toBe(1);
      seen.push(cells[0]);
    }
    expect(seen).toEqual([2, 0, 2, 0, 2, 0, 2]);
    await advance(page, 50); // 700 ms
    const board = await boardCells(page);
    expect(row(board, 19).filter((c) => c === 1)).toEqual([1]);
    expect(row(board, 19)[9]).toBe(1);
    expect(row(board, 18).filter((c) => c === 1)).toHaveLength(0);
  });
});

test.describe('lines and points count once (R3.4)', () => {
  test('one cleared line adds 1 line and the points of a lock and of a clear', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await open(page, oneLine());
    expect(await readScore(page)).toBe(0);
    expect(await readPanelNumber(page, 'cleans')).toBe(0);
    await press(page, 'drop');
    expect(await readScore(page)).toBe(10);
    await advance(page, 650);
    expect(await readScore(page)).toBe(10);
    expect(await readPanelNumber(page, 'cleans')).toBe(0);
    await advance(page, 50);
    expect(await readScore(page)).toBe(110);
    expect(await readPanelNumber(page, 'cleans')).toBe(1);
    await advance(page, 5000);
    expect(await readScore(page)).toBe(110);
    expect(await readPanelNumber(page, 'cleans')).toBe(1);
  });

  test('the lock points grow with the level', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await open(page, {
      type: 'T', xy: [5, 4], speedStart: 4, speedRun: 4,
    });
    await press(page, 'drop');
    expect(await readScore(page)).toBe(16); // 10 + (4 - 1) * 2
  });

  test('four lines at once add 4 lines and 1500 points once', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await open(page, {
      type: 'I',
      rotateIndex: 1,
      shape: [[1], [1], [1], [1]],
      xy: [4, 9],
      matrix: stackRows(16, [9]),
      points: 20,
    });
    await press(page, 'drop');
    expect(await readScore(page)).toBe(30);
    await advance(page, 700);
    expect(await readScore(page)).toBe(1530);
    expect(await readPanelNumber(page, 'cleans')).toBe(4);
    await advance(page, 5000);
    expect(await readScore(page)).toBe(1530);
    expect(await readPanelNumber(page, 'cleans')).toBe(4);
  });

  for (const [lines, award] of [[2, 300], [3, 700]]) {
    test(`${lines} lines at once add ${award} points once`, async ({ page }, info) => {
      const { press } = controlsFor(info);
      await open(page, {
        type: 'I',
        rotateIndex: 1,
        shape: [[1], [1], [1], [1]],
        xy: [4, 9],
        matrix: stackRows(20 - lines, [9]),
      });
      await press(page, 'drop');
      await advance(page, 700);
      expect(await readScore(page)).toBe(10 + award);
      expect(await readPanelNumber(page, 'cleans')).toBe(lines);
      await advance(page, 5000);
      expect(await readScore(page)).toBe(10 + award);
    });
  }
});

test.describe('level (R3.5)', () => {
  test('the 20th cleared line makes level 2 and the next falls take 650 ms', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await open(page, oneLine({ clearLines: 19 }));
    expect(await readPanelNumber(page, 'level')).toBe(1);
    await press(page, 'drop');
    await advance(page, 700);
    expect(await readPanelNumber(page, 'cleans')).toBe(20);
    expect(await readPanelNumber(page, 'level')).toBe(2);
    // The first fall of the piece that came with the clear still follows the level before it.
    await advance(page, INTERVALS[0]);
    await expectFallsPerInterval(page, { interval: INTERVALS[1], count: 3, stack: boardWith([[19, 9]]) });
  });

  test('19 lines are still level 1 and every further 20 lines add one level', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await open(page, oneLine({ clearLines: 38, speedRun: 2 }));
    await press(page, 'drop');
    await advance(page, 700);
    expect(await readPanelNumber(page, 'cleans')).toBe(39);
    expect(await readPanelNumber(page, 'level')).toBe(2);
  });

  test('the level stops at 6', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await open(page, oneLine({ clearLines: 59, speedStart: 4, speedRun: 6 }));
    await press(page, 'drop');
    await advance(page, 700);
    expect(await readPanelNumber(page, 'cleans')).toBe(60);
    expect(await readPanelNumber(page, 'level')).toBe(6);
  });

  test('the level counts from the start level', async ({ page }, info) => {
    const { press } = controlsFor(info);
    await open(page, oneLine({ clearLines: 19, speedStart: 3, speedRun: 3 }));
    await press(page, 'drop');
    await advance(page, 700);
    expect(await readPanelNumber(page, 'level')).toBe(4);
  });
});
