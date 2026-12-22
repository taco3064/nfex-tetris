// The game keeps its state under one local storage key as btoa(encodeURIComponent(JSON)).
const STORAGE_KEY = 'REACT_TETRIS';

const encodeSaved = (state) => Buffer.from(encodeURIComponent(JSON.stringify(state))).toString('base64');

const decodeSaved = (raw) => JSON.parse(decodeURIComponent(Buffer.from(raw, 'base64').toString()));

const readRaw = (page) => page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);

const readSaved = async (page) => {
  const raw = await readRaw(page);
  return raw ? decodeSaved(raw) : null;
};

// Overwrite the stored state in the current page (it takes effect after a reload).
const writeSaved = (page, saved) => page.evaluate(
  ([key, raw]) => localStorage.setItem(key, raw),
  [STORAGE_KEY, typeof saved === 'string' ? saved : encodeSaved(saved)],
);

const blankBoard = () => Array.from({ length: 20 }, () => Array(10).fill(0));

// A stored state of a freshly opened game at the menu; overrides replace single entries.
const menuState = (overrides = {}) => ({
  cur: null,
  matrix: blankBoard(),
  points: 0,
  speedRun: 1,
  max: 0,
  music: true,
  keyboard: {
    drop: false, down: false, left: false, right: false, rotate: false, reset: false, music: false, pause: false,
  },
  lock: false,
  reset: false,
  drop: false,
  clearLines: 0,
  next: 'O',
  pause: false,
  focus: true,
  speedStart: 1,
  startLines: 0,
  ...overrides,
});

module.exports = { STORAGE_KEY, encodeSaved, decodeSaved, readRaw, readSaved, writeSaved, menuState, blankBoard };
