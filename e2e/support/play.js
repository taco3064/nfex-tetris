// Helpers for the play, scoring and timing specs: positions, panel reading, tab visibility, sound.
const { expect } = require('@playwright/test');
const { menuState, blankBoard } = require('./saved');
const { advance } = require('./page');
const { panelLabel, boardCells, readScoreLabel, readPanelNumber } = require('./screen');

// Speed (ms between falls) of each level 1..6.
const INTERVALS = [800, 650, 500, 370, 250, 160];

// Piece shapes as the player sees them: 1 is a lit cell.
const PIECES = {
  I: [[1, 1, 1, 1]],
  L: [[0, 0, 1], [1, 1, 1]],
  J: [[1, 0, 0], [1, 1, 1]],
  Z: [[1, 1, 0], [0, 1, 1]],
  S: [[0, 1, 1], [1, 1, 0]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1]],
};

// Where a new piece appears: [row, column] of the top left of its box (row -1 is above the board).
const SPAWN = { I: [0, 3], L: [-1, 4], J: [-1, 4], Z: [-1, 4], S: [-1, 4], O: [-1, 4], T: [-1, 4] };

/**
 * A stored state of a running game. Options: type, rotateIndex, shape, xy (the falling piece),
 * matrix (20x10 of 0/1), next, points, max (a high max keeps the label "score"), clearLines,
 * speedStart, speedRun (the level shown), and any other stored entry.
 */
const playingState = ({
  type = 'T', rotateIndex = 0, shape, xy, matrix = blankBoard(), points = 0, max = 99999,
  speedStart = 1, speedRun = speedStart, next = 'O', ...rest
} = {}) => menuState({
  cur: {
    type, rotateIndex, shape: shape || PIECES[type], xy: xy || SPAWN[type],
  },
  matrix,
  points,
  max,
  speedStart,
  speedRun,
  next,
  ...rest,
});

// A board with the given [row, column] cells lit.
const boardWith = (cells) => {
  const board = blankBoard();
  cells.forEach(([r, c]) => { board[r][c] = 1; });
  return board;
};

// Rows from..19 lit except the given columns.
const stackRows = (from, gaps = []) => {
  const board = blankBoard();
  for (let r = from; r < 20; r++) {
    for (let c = 0; c < 10; c++) {
      board[r][c] = gaps.includes(c) ? 0 : 1;
    }
  }
  return board;
};

// Lit cells of the board that are not part of the stack, as sorted [row, column] pairs.
const pieceCells = (board, stack = blankBoard()) => {
  const cells = [];
  board.forEach((row, r) => row.forEach((cell, c) => {
    if (cell === 1 && !stack[r][c]) cells.push([r, c]);
  }));
  return cells;
};

const currentPiece = async (page, stack) => pieceCells(await boardCells(page), stack);

// Lowest row of the falling piece (-1 when nothing falls).
const pieceBottom = async (page, stack) => Math.max(-1, ...(await currentPiece(page, stack)).map(([r]) => r));

// Cells moved by rows and columns.
const shifted = (cells, dr, dc) => cells.map(([r, c]) => [r + dr, c + dc]);

// The shape of some cells with the empty space around them removed.
const trimmed = (cells) => {
  if (!cells.length) return [];
  const top = Math.min(...cells.map(([r]) => r));
  const left = Math.min(...cells.map(([, c]) => c));
  return cells.map(([r, c]) => [r - top, c - left]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};

const trimmedShape = (shape) => trimmed(shape.flatMap((row, r) => row.map((v, c) => (v ? [r, c] : null)).filter(Boolean)));

// The number shown under whichever score label is on screen.
const readScore = async (page) => readPanelNumber(page, await readScoreLabel(page));

// The 2x4 next piece grid as rows of 0/1.
const nextPiece = (page) => panelLabel(page, 'next').locator('xpath=following-sibling::*[1]').evaluate((grid) => (
  Array.from(grid.children).map((row) => Array.from(row.children).map((b) => (b.classList.contains('c') ? 1 : 0)))
));

const nextType = async (page) => {
  const shown = trimmed((await nextPiece(page)).flatMap((row, r) => row.map((v, c) => (v ? [r, c] : null)).filter(Boolean)));
  return Object.keys(PIECES).find((t) => JSON.stringify(trimmedShape(PIECES[t])) === JSON.stringify(shown));
};

// The row under the next piece: sound icon, pause icon and the clock.
const bottomRow = (page) => panelLabel(page, 'next').locator('xpath=following-sibling::*[2]');

const iconPosition = (page, index) => bottomRow(page).locator(`xpath=*[${index}]`)
  .evaluate((el) => getComputedStyle(el).backgroundPosition);

const soundIcon = async (page) => ({ '-175px -75px': 'on', '-150px -75px': 'off' }[await iconPosition(page, 1)]);

const pauseIcon = async (page) => ({ '-100px -75px': 'unlit', '-75px -75px': 'lit' }[await iconPosition(page, 2)]);

// The clock as shown: hour and minute digits and the colon state (lit on odd seconds).
const readClock = async (page) => {
  const positions = await bottomRow(page).locator('xpath=*[3]/span')
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundPosition));
  const digit = (p) => String((-parseInt(p, 10) - 75) / 14);
  return {
    hour: digit(positions[0]) + digit(positions[1]),
    colon: { '-243px': 'lit', '-229px': 'dim' }[positions[2].split(' ')[0]],
    minute: digit(positions[3]) + digit(positions[4]),
  };
};

// The page's own idea of now, in the same shape as readClock (the colon is lit on odd seconds).
const pageClock = (page) => page.evaluate(() => {
  const now = new Date();
  const two = (n) => String(n).padStart(2, '0');
  return { hour: two(now.getHours()), colon: now.getSeconds() % 2 ? 'lit' : 'dim', minute: two(now.getMinutes()) };
});

// Playwright has no page visibility API: do what the browser does when the tab is hidden or shown.
const setTabHidden = (page, hidden) => page.evaluate((value) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (value ? 'hidden' : 'visible') });
  document.dispatchEvent(new Event('visibilitychange'));
}, hidden);

/**
 * The falling piece drops one row exactly each interval: nothing moves one millisecond before the
 * interval ends and the piece is exactly one row lower when it ends. Call it right after the fall
 * timer was started (new piece, game start, resume, tab shown).
 */
const expectFallsPerInterval = async (page, { interval, count = 3, stack } = {}) => {
  let bottom = await pieceBottom(page, stack);
  for (let i = 0; i < count; i++) {
    await advance(page, interval - 1);
    expect(await pieceBottom(page, stack), `no fall before ${interval} ms (fall ${i + 1})`).toBe(bottom);
    await advance(page, 1);
    expect(await pieceBottom(page, stack), `one fall after ${interval} ms (fall ${i + 1})`).toBe(bottom + 1);
    bottom += 1;
  }
};

// Count what the game plays: wrap the Web Audio source start and note when the sound file decoded.
const installSoundCounter = (page) => page.addInitScript(() => {
  window.__played = 0;
  window.__decoded = false;
  const start = window.AudioBufferSourceNode.prototype.start;
  window.AudioBufferSourceNode.prototype.start = function counted(...args) {
    window.__played += 1;
    return start.apply(this, args);
  };
  const decode = window.BaseAudioContext.prototype.decodeAudioData;
  window.BaseAudioContext.prototype.decodeAudioData = function watched(data, ok, fail) {
    return decode.call(this, data, (buffer) => {
      window.__decoded = true;
      if (ok) ok(buffer);
    }, fail);
  };
});

const soundsPlayed = (page) => page.evaluate(() => window.__played);

const soundReady = (page) => page.evaluate(() => window.__decoded);

module.exports = {
  INTERVALS,
  PIECES,
  SPAWN,
  playingState,
  boardWith,
  stackRows,
  pieceCells,
  currentPiece,
  pieceBottom,
  shifted,
  trimmed,
  trimmedShape,
  readScore,
  nextPiece,
  nextType,
  soundIcon,
  pauseIcon,
  readClock,
  pageClock,
  setTabHidden,
  expectFallsPerInterval,
  installSoundCounter,
  soundsPlayed,
  soundReady,
};
