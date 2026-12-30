const { test, expect } = require('@playwright/test');
const { EMMA, login, blockWrites } = require('./helpers');

// Wiederholung & Geschichten: Vokabelrunde (falsch, richtig, Wiederholung) und
// alle acht Geschichten durchklicken. Schreibzugriffe werden abgefangen.
test.use({ viewport: { width: 390, height: 844 }, hasTouch: false });
test.setTimeout(90000);

test('Vokabelrunde und Geschichten', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const writes = await blockWrites(page);
  // Inhalte aus der App selbst lesen (Modul ohne Importe, als .mjs kopiert).
  const fs = require('fs'), os = require('os'), path = require('path');
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wdh-')), 'wdh.mjs');
  fs.copyFileSync(path.join(__dirname, '../src/core/wdh.js'), tmp);
  const { WORDS, STORIES, shown } = await import(require('url').pathToFileURL(tmp).href);
  await page.addInitScript(() => {
    const get = Storage.prototype.getItem;
    const v = JSON.stringify({ v: 1, ts: Date.now() + 1e9, w: {}, st: {}, day: { d: '', pts: 0 } });
    Storage.prototype.getItem = function (k) { return String(k).startsWith('wdh_progress_') ? v : get.call(this, k); };
  });
  await login(page, EMMA);
  await page.locator('[data-wdh-tile]').click();
  await expect(page.locator('[data-wdh-app]')).toBeVisible();
  await page.screenshot({ path: '/tmp/wdh-home.png' });

  for (const lang of ['en', 'es']) {
    await page.locator(`[data-wdh-lang="${lang}"]`).click();
    await page.locator('[data-wdh-go="vocab"]').click();
    await page.locator('[data-wdh-skip]').click();
    await expect(page.locator('[data-wdh-result="bad"]')).toBeVisible();
    await page.locator('[data-wdh-next]').click();
    let n = 0;
    while (!(await page.locator('[data-wdh-done]').count())) {
      const clue = await page.locator('[data-wdh-clue]').innerText();
      const w = WORDS[lang].find((x) => x[1] === clue);
      await page.locator('[data-wdh-a]').fill(shown(w[0]));
      if (w[2]) await page.locator('[data-wdh-b]').fill(shown(w[2]));
      await page.locator('[data-wdh-check]').click();
      await expect(page.locator('[data-wdh-result="ok"]')).toBeVisible();
      if (n === 0) await page.screenshot({ path: `/tmp/wdh-vocab-${lang}.png` });
      await page.locator('[data-wdh-next]').click();
      expect(++n).toBeLessThan(20);
    }
    expect(n).toBe(12); // 11 weitere + das übersprungene noch einmal
    await page.locator('[data-back]').click();

    for (const s of STORIES[lang]) {
      await page.locator(`[data-wdh-story="${s.id}"]`).click();
      await page.locator('[data-wdh-sentence="0"]').click();
      await expect(page.getByText(s.s[0][1])).toBeVisible();
      for (let i = 0; i < s.q.length; i++) {
        const box = page.locator(`[data-wdh-q="${i + 1}"]`);
        if (s.q[i].o) await box.locator(`[data-opt="${s.q[i].a}"]`).click();
        else {
          await box.locator('[data-q-input]').fill(shown(s.q[i].t));
          await box.locator('[data-q-check]').click();
        }
        await expect(box).toHaveAttribute('data-state', 'ok');
      }
      await expect(page.locator('[data-wdh-score]')).toContainText(`${s.q.length} von ${s.q.length}`);
      if (s.id.endsWith('1')) await page.screenshot({ path: `/tmp/wdh-story-${lang}.png`, fullPage: true });
      await page.locator('[data-back]').click();
    }
  }
  expect(writes.some((w) => w.includes('word_events'))).toBeTruthy();
  expect(errors).toEqual([]);
});
