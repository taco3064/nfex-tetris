const { BUTTON_KEYS } = require('./labels');
const { advance } = require('./page');
const { buttonDot } = require('./screen');

// Keyboard: a short press, or a key held for ms of game time.
const pressKey = (page, key) => page.keyboard.press(BUTTON_KEYS[key] || key);

const holdKey = async (page, key, ms) => {
  const code = BUTTON_KEYS[key] || key;
  await page.keyboard.down(code);
  await advance(page, ms);
  await page.keyboard.up(code);
};

const centerOf = async (page, name) => {
  const box = await buttonDot(page, name).boundingBox();
  return { x: box.x + (box.width / 2), y: box.y + (box.height / 2) };
};

const touchEvent = (page, name, type) => buttonDot(page, name).dispatchEvent(type, {
  touches: type === 'touchend' ? [] : [{ identifier: 1, clientX: 0, clientY: 0 }],
});

// On-screen buttons. via: 'mouse' or 'touch'.
const pressButton = async (page, name, { via = 'mouse' } = {}) => {
  const { x, y } = await centerOf(page, name);
  if (via === 'touch') {
    await page.touchscreen.tap(x, y);
    return;
  }
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.up();
};

const holdButton = async (page, name, ms, { via = 'mouse' } = {}) => {
  const { x, y } = await centerOf(page, name);
  if (via === 'touch') {
    await touchEvent(page, name, 'touchstart');
    await advance(page, ms);
    await touchEvent(page, name, 'touchend');
    return;
  }
  await page.mouse.move(x, y);
  await page.mouse.down();
  await advance(page, ms);
  await page.mouse.up();
};

// Press a button with the mouse and keep it down; release with releaseButton.
const downButton = async (page, name) => {
  const { x, y } = await centerOf(page, name);
  await page.mouse.move(x, y);
  await page.mouse.down();
};

const releaseButton = (page) => page.mouse.up();

// Move the pointer away from the pressed button.
const leaveButton = (page) => page.mouse.move(2, 2);

module.exports = {
  pressKey, holdKey, pressButton, holdButton, downButton, releaseButton, leaveButton,
};

// How a player of this project operates the game: keyboard on desktop, touch on mobile.
const controlsFor = (testInfo) => {
  const touch = testInfo.project.name === 'mobile';
  return {
    touch,
    press: (page, name) => (touch ? pressButton(page, name, { via: 'touch' }) : pressKey(page, name)),
    hold: (page, name, ms) => (touch ? holdButton(page, name, ms, { via: 'touch' }) : holdKey(page, name, ms)),
  };
};

module.exports.controlsFor = controlsFor;
