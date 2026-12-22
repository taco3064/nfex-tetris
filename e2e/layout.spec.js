// R4.3, R4.4: scaling to the window, and the key guide and QR code on desktop only.
const { test, expect } = require('@playwright/test');
const {
  BinaryBitmap, HybridBinarizer, QRCodeReader, RGBLuminanceSource,
} = require('@zxing/library');
const { openGame, gameBox, text } = require('./support');

const clientSize = (page) => page.evaluate(() => ({
  w: document.documentElement.clientWidth,
  h: document.documentElement.clientHeight,
}));

// The game is scaled to fill the window: its height in a wide window, its width in a tall one.
const expectFillsWindow = async (page) => {
  await expect.poll(async () => {
    const { w, h } = await clientSize(page);
    const box = await gameBox(page);
    return h / w < 1.5 ? Math.round(box.height - h) : Math.round(box.width - w);
  }).toBeLessThanOrEqual(1);
  const { w, h } = await clientSize(page);
  const box = await gameBox(page);
  if (h / w < 1.5) {
    expect(box.height).toBeCloseTo(h, 0);
    expect(box.width).toBeLessThanOrEqual(w + 1);
  } else {
    expect(box.width).toBeCloseTo(w, 0);
  }
};

test.describe('scaling (R4.3)', () => {
  test('the game fills the window it opens in', async ({ page }) => {
    await openGame(page, { lan: 'en' });
    await expectFillsWindow(page);
  });

  test('a wide window is filled by height and a tall one by width', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'the mobile page has a fixed 640 px layout width');
    await openGame(page, { lan: 'en' });
    await page.setViewportSize({ width: 1000, height: 500 });
    await expectFillsWindow(page);
    const wide = await gameBox(page);
    expect(Math.round(wide.height)).toBe(500);
    await page.setViewportSize({ width: 400, height: 1000 });
    await expectFillsWindow(page);
    const tall = await gameBox(page);
    expect(Math.round(tall.width)).toBe(400);
    await page.setViewportSize({ width: 1280, height: 720 });
    await expectFillsWindow(page);
    expect(Math.round((await gameBox(page)).height)).toBe(720);
  });

  test('the game keeps a 640 px layout width and fits the width on mobile', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'mobile only');
    await openGame(page, { lan: 'en' });
    const { w } = await clientSize(page);
    expect(w).toBe(640);
    expect(Math.round((await gameBox(page)).width)).toBe(640);
  });
});

const decodeQr = async (image) => {
  const { width, height, data } = await image.evaluate((img) => {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(img, 0, 0);
    const { data: pixels } = context.getImageData(0, 0, canvas.width, canvas.height);
    return { width: canvas.width, height: canvas.height, data: Array.from(pixels) };
  });
  const gray = new Uint8ClampedArray(width * height);
  for (let i = 0; i < gray.length; i++) {
    gray[i] = Math.round((data[i * 4] + data[(i * 4) + 1] + data[(i * 4) + 2]) / 3);
  }
  const bitmap = new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(gray, width, height)));
  return new QRCodeReader().decode(bitmap).getText();
};

test.describe('key guide and QR code (R4.4)', () => {
  for (const lan of ['en', 'cn']) {
    test(`desktop shows the key guide and a QR code of the page address (lan=${lan})`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'desktop only');
      await openGame(page, { lan });
      const space = page.getByText('SPACE', { exact: true });
      await expect(space).toBeVisible();
      // the four arrows of the guide sit beside the SPACE text
      await expect(space.locator('xpath=../../div[1]//em')).toHaveCount(4);
      const image = page.getByAltText(text('QRCode', lan), { exact: true });
      await expect(image).toBeVisible();
      expect(await decodeQr(image)).toBe(page.url());
    });
  }

  test('the QR code includes the whole address with its query', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'desktop only');
    await openGame(page, { query: '?lan=fr&x=1' });
    const image = page.getByAltText(text('QRCode', 'fr'), { exact: true });
    await expect(image).toBeVisible();
    const address = new URL(page.url());
    expect(address.search).toBe('?lan=fr&x=1');
    expect(await decodeQr(image)).toBe(address.href);
  });

  test('mobile shows neither the key guide nor a QR code', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'mobile only');
    await openGame(page, { lan: 'en' });
    await page.clock.runFor(1000);
    await expect(page.getByText('SPACE', { exact: true })).toHaveCount(0);
    await expect(page.getByAltText(text('QRCode', 'en'), { exact: true })).toHaveCount(0);
    await expect(page.locator('img')).toHaveCount(0);
  });
});
