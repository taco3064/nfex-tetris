// Reading what the player sees. No selector uses a hashed class name.
const { text, buttonLabel, BUTTONS } = require('./labels');
const { languageOf } = require('./page');

const lanOf = (page) => {
  const lan = languageOf(page);
  return ['en', 'fr', 'fa'].includes(lan) ? lan : 'cn';
};

// The sprite digit shown by a panel number is given by its background position.
const digitOf = (position) => {
  const x = parseInt(position, 10);
  if (x === -215) return '';
  return String((-x - 75) / 14);
};

// Panel label (translation key) -> the label paragraph.
const panelLabel = (page, key) => page.getByText(text(key, lanOf(page)), { exact: true });

// Number shown below a panel label (point, highestScore, lastRound, cleans, startLine, level).
const readPanelNumber = async (page, key) => {
  const spans = panelLabel(page, key).locator('xpath=following-sibling::*[1]/span');
  const positions = await spans.evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundPosition));
  const digits = positions.map(digitOf).join('');
  return digits === '' ? 0 : Number(digits);
};

// Which of the labels of the score row is showing: point, highestScore or lastRound.
const readScoreLabel = async (page) => {
  const lan = lanOf(page);
  const keys = ['point', 'highestScore', 'lastRound'];
  const shown = await Promise.all(keys.map((key) => page.locator('p', { hasText: text(key, lan) }).filter({ hasText: new RegExp(`^${text(key, lan)}$`) }).count()));
  return keys.filter((key, i) => shown[i] > 0)[0] || null;
};

// The board as 20 rows of 10 cells: 0 empty, 1 filled (piece or stack), 2 flashing.
const boardCells = (page) => page.locator('[data-testid="matrix"]').evaluate((root) => (
  Array.from(root.children).map((row) => Array.from(row.children).map((cell) => (
    cell.classList.contains('c') ? 1 : (cell.classList.contains('d') ? 2 : 0)
  )))
));

const filledCount = async (page) => (await boardCells(page)).flat().filter((c) => c === 1).length;

// The logo's title paragraph (its text comes from titleCenter, which contains a <br />).
const logoTitle = (page) => page
  .locator('[data-testid="matrix"] ~ div > p')
  .filter({ hasText: text('titleCenter', lanOf(page)).replace(/<br \/>/g, '') });

// Picture of the dragon (its sprite position), or null when the logo is not there.
const dragonPicture = async (page) => {
  const dragon = logoTitle(page).locator('xpath=preceding-sibling::div[1]');
  if (!(await dragon.count())) return null;
  return dragon.evaluate((el) => getComputedStyle(el).backgroundPosition + getComputedStyle(el).transform);
};

const logoVisible = (page) => logoTitle(page).isVisible();

const buttonDot = (page, name) => page
  .getByText(buttonLabel(name, lanOf(page)), { exact: true })
  .locator('xpath=preceding-sibling::i');

const shadowOf = (dot) => dot.evaluate((el) => getComputedStyle(el, '::before').boxShadow);

// A button looks pressed when its highlight differs from the one of a button nobody holds.
const isPressed = async (page, name) => {
  const rest = Object.keys(BUTTONS).filter((n) => n !== name);
  const [own, ...others] = await Promise.all([name, ...rest].map((n) => shadowOf(buttonDot(page, n))));
  const counts = {};
  [own, ...others].forEach((s) => { counts[s] = (counts[s] || 0) + 1; });
  const unpressed = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  return own !== unpressed;
};

const gameBox = (page) => page.locator('#root > div').boundingBox();

module.exports = {
  lanOf,
  panelLabel,
  readPanelNumber,
  readScoreLabel,
  boardCells,
  filledCount,
  logoVisible,
  logoTitle,
  dragonPicture,
  buttonDot,
  isPressed,
  gameBox,
};
