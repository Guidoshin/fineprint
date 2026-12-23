// Takes the screens for the README: node scripts/shots.mjs <folder>
import { chromium } from '@playwright/test';
const out = process.argv[2] ?? 'shots';
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const shoot = async (name, query, size, act) => {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: size.width < 600 ? 2 : 1, reducedMotion: 'reduce' });
  page.on('pageerror', (error) => console.log(name, 'error', error.message));
  await page.goto(`http://localhost:4173/?${query}`);
  await act?.(page);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${name}.png` });
  await page.close();
};
const wide = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };
const read = async (page) => {
  await page.locator('.reading > .small').waitFor({ timeout: 20000 });
  await page.locator('.composer').waitFor();
  await page.waitForTimeout(900);
  await page.locator('.statement').nth(3).click();
};
const write = async (page) => {
  await read(page);
  await page.locator('.next .main').click();
  await page.locator('.details .link').nth(1).click();
  await page.locator('.details .link').nth(3).click();
};
const results = async (page) => {
  await read(page);
  await page.locator('.record-tools .link').click();
};
const map = async (page) => {
  await page.locator('.ways button').last().click();
  await page.locator('.places .kinds button').nth(3).click();
  await page.locator('.map-total .mark').waitFor({ state: 'detached', timeout: 30000 });
  await page.locator('.countries button', { hasText: 'Italy' }).click();
};
const wanted = process.argv[3];
const all = [
  ['home', 'lang=en&theme=light', wide], ['reading', 'example&lang=en&theme=light', wide, read],
  ['message', 'example&lang=en&theme=light', wide, write], ['results', 'example&lang=en&theme=light', wide, results],
  ['map', 'lang=en&theme=light', wide, map],
  ['home-dark', 'lang=en&theme=dark', wide], ['reading-dark-ar', 'example&lang=ar&theme=dark', wide, read],
  ['home-phone', 'lang=en&theme=light', phone], ['reading-phone', 'example&lang=en&theme=light', phone, read],
  ['message-phone', 'example&lang=en&theme=light', phone, write], ['home-phone-he', 'lang=he&theme=dark', phone],
];
for (const shot of all) {
  if (!wanted || shot[0].match(wanted)) await shoot(...shot);
}
await browser.close();
