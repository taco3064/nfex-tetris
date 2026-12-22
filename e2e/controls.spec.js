// R4.1, R4.2: the eight on-screen buttons act like their keys, once per press, and show when pressed.
const { test, expect } = require('@playwright/test');
const {
  BUTTONS, openGame, advance, pressKey, pressButton, holdKey, holdButton, downButton, releaseButton,
  leaveButton, isPressed, readPanelNumber, filledCount, logoVisible, readSaved, buttonDot,
} = require('./support');

const level = (page) => readPanelNumber(page, 'level');
const startLine = (page) => readPanelNumber(page, 'startLine');

// What each control does from a fresh menu (or, for pause and reset, from a running game).
const effects = {
  left: { check: async (page) => expect(await level(page)).toBe(6) },
  right: { check: async (page) => expect(await level(page)).toBe(2) },
  rotate: { check: async (page) => expect(await startLine(page)).toBe(1) },
  down: { check: async (page) => expect(await startLine(page)).toBe(10) },
  drop: {
    check: async (page) => {
      expect(await logoVisible(page)).toBe(false);
      expect(await filledCount(page)).toBeGreaterThan(0);
    },
  },
  sound: { check: async (page) => expect((await readSaved(page)).music).toBe(false) },
  pause: {
    running: true,
    check: async (page) => expect((await readSaved(page)).pause).toBe(true),
  },
  reset: {
    running: true,
    check: async (page) => {
      await advance(page, 3000);
      expect(await logoVisible(page)).toBe(true);
      expect(await filledCount(page)).toBe(0);
    },
  },
};

// Keyboard and mouse are used on desktop, touch on mobile.
const waysOf = { desktop: ['key', 'mouse'], mobile: ['touch'] };

const act = (page, name, way) => (way === 'key' ? pressKey(page, name) : pressButton(page, name, { via: way }));

test.describe('every button does what its key does (R4.1)', () => {
  test('the eight buttons are all listed', () => {
    expect(Object.keys(effects).sort()).toEqual(Object.keys(BUTTONS).sort());
  });

  for (const name of Object.keys(effects)) {
    for (const way of ['key', 'mouse', 'touch']) {
      test(`${name} by ${way}`, async ({ page }, info) => {
        test.skip(!waysOf[info.project.name].includes(way), `${way} is not used in ${info.project.name}`);
        await openGame(page, { lan: 'en' });
        if (effects[name].running) {
          await act(page, 'drop', way); // start a game first
          await advance(page, 100);
        }
        await act(page, name, way);
        await advance(page, 100);
        await effects[name].check(page);
      });
    }
  }
});

test.describe('a press acts once (R4.1)', () => {
  for (const way of ['mouse', 'touch']) {
    test(`one press by ${way} moves one step and does not repeat`, async ({ page }, info) => {
      test.skip(!waysOf[info.project.name].includes(way), `${way} is not used in ${info.project.name}`);
      await openGame(page, { lan: 'en' });
      await pressButton(page, 'right', { via: way });
      expect(await level(page)).toBe(2);
      await advance(page, 2000);
      expect(await level(page)).toBe(2);
      await pressButton(page, 'rotate', { via: way });
      expect(await startLine(page)).toBe(1);
    });

    test(`holding by ${way} repeats like the key`, async ({ page }, info) => {
      test.skip(!waysOf[info.project.name].includes(way), `${way} is not used in ${info.project.name}`);
      await openGame(page, { lan: 'en' });
      await holdButton(page, 'right', 500, { via: way }); // steps at 0, 200, 300, 400, 500 ms
      expect(await level(page)).toBe(6);
      await advance(page, 1000);
      expect(await level(page)).toBe(6);
    });
  }

  test('the key does the same as the buttons', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'keyboard is used on desktop');
    await openGame(page, { lan: 'en' });
    await holdKey(page, 'right', 500);
    expect(await level(page)).toBe(6);
  });
});

test.describe('pressed state (R4.2)', () => {
  test('a key shows its button pressed until the key is released', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'keyboard is used on desktop');
    await openGame(page, { lan: 'en' });
    expect(await isPressed(page, 'left')).toBe(false);
    await page.keyboard.down('ArrowLeft');
    expect(await isPressed(page, 'left')).toBe(true);
    expect(await isPressed(page, 'right')).toBe(false);
    await advance(page, 500);
    expect(await isPressed(page, 'left')).toBe(true);
    await page.keyboard.up('ArrowLeft');
    expect(await isPressed(page, 'left')).toBe(false);
  });

  test('a mouse press shows the button pressed until the mouse is released', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'mouse is used on desktop');
    await openGame(page, { lan: 'en' });
    await downButton(page, 'right');
    expect(await isPressed(page, 'right')).toBe(true);
    await advance(page, 500);
    expect(await isPressed(page, 'right')).toBe(true);
    await releaseButton(page);
    expect(await isPressed(page, 'right')).toBe(false);
  });

  test('the button is released when the pointer leaves it while held', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'mouse is used on desktop');
    await openGame(page, { lan: 'en' });
    await downButton(page, 'right');
    expect(await isPressed(page, 'right')).toBe(true);
    await leaveButton(page);
    expect(await isPressed(page, 'right')).toBe(false);
    const stepped = await level(page);
    await advance(page, 1000); // no more repeats
    expect(await level(page)).toBe(stepped);
    await releaseButton(page);
    expect(await isPressed(page, 'right')).toBe(false);
  });

  test('a touch shows the button pressed until the finger lifts', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'touch is used on mobile');
    await openGame(page, { lan: 'en' });
    const dot = buttonDot(page, 'right');
    await dot.dispatchEvent('touchstart', { touches: [{ identifier: 1, clientX: 0, clientY: 0 }] });
    expect(await isPressed(page, 'right')).toBe(true);
    await advance(page, 500);
    expect(await isPressed(page, 'right')).toBe(true);
    await dot.dispatchEvent('touchend', { touches: [] });
    expect(await isPressed(page, 'right')).toBe(false);
  });
});
