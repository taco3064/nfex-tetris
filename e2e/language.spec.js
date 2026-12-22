// R1.3: the interface language comes from the lan parameter (cn, en, fr, fa), Chinese otherwise.
const { test, expect } = require('@playwright/test');
const {
  LANGUAGES, DEFAULT_LANGUAGE, BUTTONS, text, buttonLabel, openGame,
} = require('./support');

const expectLanguage = async (page, lan) => {
  await expect(page.locator('h1')).toHaveText(text('title', lan));
  expect(await page.title()).toBe(text('title', lan));
  // The menu shows the start line, level, next and (without a round played) max labels.
  const labels = ['startLine', 'level', 'next', 'highestScore'];
  for (const key of labels) {
    await expect(page.locator('p', { hasText: new RegExp(`^${text(key, lan)}$`) })).toHaveCount(1);
  }
  for (const name of Object.keys(BUTTONS)) {
    await expect(page.getByText(buttonLabel(name, lan), { exact: true })).toBeVisible();
  }
};

for (const lan of LANGUAGES) {
  test(`lan=${lan} shows that language`, async ({ page }) => {
    await openGame(page, { lan });
    await expectLanguage(page, lan);
  });
}

for (const [name, query] of [['no parameter', ''], ['an empty lan', '?lan='], ['an unknown language', '?lan=xx']]) {
  test(`${name} shows Chinese`, async ({ page }) => {
    await openGame(page, { query });
    await expectLanguage(page, DEFAULT_LANGUAGE);
  });
}
