// Player-visible texts, taken from the game's own translation table.
const i18n = require('../../i18n.json');

const LANGUAGES = i18n.lan; // cn, en, fr, fa
const DEFAULT_LANGUAGE = i18n.default;

// Button name used by the specs -> translation key and label suffix as shown on screen.
const BUTTONS = {
  rotate: { key: 'rotation', suffix: '' },
  down: { key: 'down', suffix: '' },
  left: { key: 'left', suffix: '' },
  right: { key: 'right', suffix: '' },
  drop: { key: 'drop', suffix: ' (SPACE)' },
  reset: { key: 'reset', suffix: '(R)' },
  sound: { key: 'sound', suffix: '(S)' },
  pause: { key: 'pause', suffix: '(P)' },
};

// Keyboard key that does the same as each button.
const BUTTON_KEYS = {
  rotate: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  drop: 'Space',
  reset: 'KeyR',
  sound: 'KeyS',
  pause: 'KeyP',
};

const text = (key, lan) => i18n.data[key][lan];

const buttonLabel = (name, lan) => `${text(BUTTONS[name].key, lan)}${BUTTONS[name].suffix}`;

module.exports = { LANGUAGES, DEFAULT_LANGUAGE, BUTTONS, BUTTON_KEYS, text, buttonLabel };
