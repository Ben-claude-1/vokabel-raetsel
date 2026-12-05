const { test, expect } = require('@playwright/test');
const { EMMA, login, blockWrites } = require('./helpers');

// Henrys Adventskalender: Kachel, gesperrtes Türchen, heutiges Türchen öffnen
// (Bild + Punkte), zweites Öffnen gibt keine Punkte mehr. Datum fest auf den
// 6.12.2026, Schreibzugriffe abgefangen, Emmas echter Kalenderstand ausgeblendet.

test.use({ viewport: { width: 390, height: 844 }, hasTouch: false });

test('Adventskalender: Türchen 6 öffnen, Punkte nur einmal', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const writes = await blockWrites(page);
  await page.route(/\/rest\/v1\/settings\?key=eq\.advent_/, (route) =>
    route.request().method() === 'GET' ? route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : route.fallback());
  await page.clock.setFixedTime(new Date('2026-12-06T16:00:00'));

  await login(page, EMMA);
  const tile = page.locator('[data-advent-tile]');
  await expect(tile).toContainText('Türchen 6 wartet');
  const before = Number((await page.locator('text=/\\d+ Pkt/').first().innerText()).match(/(\d+) Pkt/)[1]);
  await tile.click();

  // Zukunft: bleibt zu, nur Hinweis
  await page.locator('[data-door="10"]').click();
  await expect(page.locator('text=Noch 4 Mal schlafen bis Türchen 10')).toBeVisible();
  await expect(page.locator('[data-door="10"] img')).toHaveCount(0);

  // Heute: aufmachen
  await page.locator('[data-door="6"]').click();
  await expect(page.locator('[data-advent-pts]')).toHaveText(/\+50 Punkte/, { timeout: 5000 });
  const big = page.locator('img[alt="Henry Tag 6"]').last();
  await expect.poll(() => big.evaluate((i) => i.complete && i.naturalWidth)).toBeGreaterThan(100);
  await expect(page.locator('text=' + (before + 50) + ' Pkt')).toBeVisible();
  await page.screenshot({ path: '/tmp/advent-open.png' });
  await page.locator('button:has-text("Schließen")').click();

  // Erneut antippen: Bild ja, Punkte nein
  await expect(page.locator('[data-door="6"] img')).toBeVisible();
  await page.locator('[data-door="6"]').click();
  await expect(page.locator('[data-advent-pts]')).toHaveText('50 Punkte gab es dafür');
  await expect(page.locator('text=' + (before + 50) + ' Pkt')).toBeVisible();
  await page.locator('button:has-text("Schließen")').click();
  await page.screenshot({ path: '/tmp/advent-grid.png' });

  expect(writes.some((w) => /settings/.test(w))).toBe(true);
  expect(errors).toEqual([]);
});
