const { test, expect } = require('@playwright/test');
const { EMMA, login, blockWrites } = require('./helpers');

// Klassenarbeiten → Musik: Fächer-Auswahl, Geschichte (Station 1), Übungsraum
// mit Takt-Werkstatt, Spiele und die Probe-Klassenarbeit bis zur Note.
// Alle Schreibzugriffe werden abgefangen — Emmas echter Stand bleibt unberührt.

test.use({ viewport: { width: 390, height: 844 }, hasTouch: false });

function progress(extra) {
  return JSON.stringify(Object.assign({ v: 1, ts: Date.now() + 1e9, st: {}, q: {}, drills: {}, games: {}, cards: {}, test: { unlocked: false, attempts: [] }, bonus: {} }, extra));
}
async function withProgress(page, p) {
  await page.addInitScript((v) => {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k) { return String(k).startsWith('musik_progress_') ? v : get.call(this, k); };
  }, p);
}
async function openMusik(page, errors) {
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|presence/.test(m.text())) errors.push(m.text()); });
  await login(page, EMMA);
  await page.locator('[data-ka-tile]').click();
  await expect(page.locator('[data-ka="navi"]')).toBeVisible();
  await expect(page.locator('[data-ka="musik"]')).toContainText('Termin noch offen');
  await page.locator('[data-ka="musik"]').click();
  await expect(page.locator('[data-musik-app]')).toBeVisible({ timeout: 10000 });
}

// Beantwortet die gerade sichtbare Frage richtig (soweit erkennbar) und klickt „Weiter".
async function answer(page) {
  const card = page.locator('[data-q]').last();
  await expect(card).toBeVisible();
  if (await card.locator('[data-opt="right"]').count()) {
    await card.locator('[data-opt="right"]').first().click();
  } else if (await card.locator('[data-ord]').count()) {
    const n = await card.locator('[data-ord]').count();
    for (let i = 0; i < n; i++) await card.locator('[data-ord="' + i + '"]').click();
  } else if (await card.locator('[data-piano] [data-key]').count()) {
    await card.locator('[data-piano] [data-key]').first().click();
  } else if (await card.locator('[data-sym-btn]').count()) {
    await card.locator('[data-sym-btn="rq"]').click();
    for (let i = 0; i < 6 && !(await card.locator('text=Weiter ▶').count()); i++) await card.locator('[data-sym-btn="nq"]').click();
  } else if (await card.locator('input').count()) {
    await card.locator('button:has-text("Weiß nicht")').click();
  }
  await card.locator('button:has-text("Weiter ▶")').click();
}

test('Musik: Hub, Startseite, Station 1 komplett', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await openMusik(page, errors);
  await expect(page.locator('text=Musik-Arbeit: Termin folgt')).toBeVisible();
  await expect(page.locator('text=Probe-Klassenarbeit freigeschaltet')).toBeVisible();

  await page.locator('[data-tile="story"]').click();
  await page.locator('[data-station="1"]').click();
  await expect(page.locator('text=Station 1 von 9')).toBeVisible();
  for (let guard = 0; guard < 40 && !(await page.locator('[data-done]').count()); guard++) {
    if (await page.locator('[data-weiter]').count()) await page.locator('[data-weiter]').click();
    else await answer(page);
  }
  await expect(page.locator('text=Station geschafft!')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Musik: Übungsraum Bassschlüssel und Takt-Werkstatt', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await openMusik(page, errors);
  await page.locator('[data-tile="drills"]').click();
  await page.locator('[data-drill="bass"]').click();
  await expect(page.locator('[data-staff="bass"]').first()).toBeVisible();
  await page.screenshot({ path: '/tmp/musik-drill-bass.png' });
  for (let i = 0; i < 12 && !(await page.locator('[data-drill-done]').count()); i++) await answer(page);
  await expect(page.locator('text=10 von 10 richtig')).toBeVisible();

  await page.locator('button:has-text("Andere Übung")').click();
  await page.locator('[data-drill="takt"]').click();
  await page.screenshot({ path: '/tmp/musik-drill-takt.png' });
  for (let i = 0; i < 12 && !(await page.locator('[data-drill-done]').count()); i++) await answer(page);
  await expect(page.locator('[data-drill-done]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Musik: Spiele (Melodie, Notenwort, Memory, Bachweg)', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await openMusik(page, errors);
  await page.locator('[data-tile="games"]').click();

  await page.locator('[data-game="melody"]').click();
  await page.locator('[data-mel="bach"]').click();
  for (const m of [70, 69, 72, 71]) await page.locator('[data-key="' + m + '"]').first().click();
  await expect(page.locator('text=Geschafft — 0 Fehler')).toBeVisible();
  await page.locator('[data-back]').click();

  await page.locator('[data-game="words"]').click();
  await expect(page.locator('[data-staff="bass"] [data-note]').first()).toBeVisible();
  await page.screenshot({ path: '/tmp/musik-words.png' });
  await page.fill('[data-word-input]', 'xyz');
  await page.locator('button:has-text("Prüfen")').click();
  await expect(page.locator('text=Das Wort ist:')).toBeVisible();
  await page.locator('[data-back]').click();

  await page.locator('[data-game="bachweg"]').click();
  for (const c of ['Eisenach', 'Ohrdruf', 'Lüneburg', 'Arnstadt', 'Mühlhausen', 'Weimar', 'Köthen', 'Leipzig']) await page.locator('[data-city="' + c + '"]').click();
  await expect(page.locator('text=Geschafft mit 0 Fehlern')).toBeVisible();
  await page.locator('[data-back]').click();

  await page.locator('[data-game="memory"]').click();
  for (let k = 0; k < 6; k++) {
    const pair = page.locator('[data-mem="' + k + '"]');
    await pair.nth(0).click(); await pair.nth(1).click();
    await page.waitForTimeout(450);
  }
  await expect(page.locator('text=Alle Paare in 6 Zügen!')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Musik: Probe-Klassenarbeit freigeschaltet bis zur Note', async ({ page }) => {
  test.setTimeout(90000);
  const errors = [];
  const writes = await blockWrites(page);
  await withProgress(page, progress({ test: { unlocked: true, attempts: [] }, bonus: { unlock: 1 } }));
  await openMusik(page, errors);
  await expect(page.locator('text=Probe-Klassenarbeit freigeschaltet!')).toBeVisible();
  await page.locator('.musik-pulse').click({ force: true });
  await page.locator('[data-test-start]').click();

  for (let s = 0; s < 9; s++) {
    for (let g = 0; g < 12 && !(await page.locator('[data-test-next]').count()); g++) {
      if (await page.locator('[data-chroma]').count()) {
        const map = { u1: 'cis', u3: 'dis', u6: 'fis', u8: 'gis', u10: 'ais', d2: 'b', d4: 'as', d6: 'ges', d9: 'es', d11: 'des' };
        for (const [id, v] of Object.entries(map)) await page.fill('[data-chroma="' + id + '"]', v);
        await page.locator('button:has-text("Abgeben")').click();
      } else if (await page.locator('[data-bach]').count()) {
        const v = { born: '1685', died: '1750', bornAt: 'Eisenach', diedAt: 'Leipzig', epoch: 'Barock', job: 'Thomaskantor', w1: 'Weihnachtsoratorium', w2: 'Johannespassion' };
        for (const [id, x] of Object.entries(v)) await page.fill('[data-bach="' + id + '"]', x);
        await page.locator('button:has-text("Abgeben")').click();
      } else await answer(page);
      await page.waitForTimeout(200);
    }
    if (s === 3) await expect(page.locator('text=10 von 10 Punkten')).toBeVisible();
    if (s === 8) await expect(page.locator('text=8 von 8 Punkten')).toBeVisible();
    await page.locator('[data-test-next]').click();
  }
  await expect(page.locator('[data-test-result]')).toBeVisible();
  const grade = await page.locator('[data-test-result]').getAttribute('data-test-result');
  expect(+grade).toBeLessThanOrEqual(3); // Eintipp-Aufgaben überspringt der Test
  await page.screenshot({ path: '/tmp/musik-test-result.png', fullPage: true });
  expect(errors).toEqual([]);
  expect(writes.every((w) => /settings|players|score|word_events|learn_sessions/.test(w))).toBeTruthy();
});
