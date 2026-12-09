const { test, expect } = require('@playwright/test');
const { EMMA, login, blockWrites } = require('./helpers');

// Klassenarbeiten → Geschichte: Hub, Zeitreise (Station 1), Spiele und die
// Probe-Lernkontrolle bis zur Note. Schreibzugriffe werden abgefangen.

test.use({ viewport: { width: 390, height: 844 }, hasTouch: false });

function progress(extra) {
  return JSON.stringify(Object.assign({ v: 1, ts: Date.now() + 1e9, st: {}, q: {}, games: {}, cards: {}, test: { unlocked: false, attempts: [] }, bonus: {} }, extra));
}
async function withProgress(page, p) {
  await page.addInitScript((v) => {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k) { return String(k).startsWith('geschichte_progress_') ? v : get.call(this, k); };
  }, p);
}
async function openGeschichte(page, errors) {
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|presence/.test(m.text())) errors.push(m.text()); });
  await login(page, EMMA);
  await page.locator('[data-ka-tile]').click();
  await expect(page.locator('[data-ka="geschichte"]')).toContainText('Termin noch offen');
  await page.locator('[data-ka="geschichte"]').click();
  await expect(page.locator('[data-geschichte-app]')).toBeVisible({ timeout: 10000 });
}
// Legt n Karten in den richtigen Korb und wartet jedes Mal, bis die nächste Karte da ist.
async function sortRight(page, n) {
  for (let i = 0; i < n; i++) {
    await page.locator('[data-bucket="right"]').click();
    if (i < n - 1) await expect(page.locator('[data-bucket]').first()).toBeEnabled();
  }
}
async function answer(page) {
  const card = page.locator('[data-q]').last();
  await expect(card).toBeVisible();
  if (await card.locator('[data-opt="right"]').count()) {
    await card.locator('[data-opt="right"]').first().click();
  } else if (await card.locator('[data-ord]').count()) {
    const n = await card.locator('[data-ord]').count();
    for (let i = 0; i < n; i++) await card.locator('[data-ord="' + i + '"]').click();
  } else if (await card.locator('input').count()) {
    await card.locator('button:has-text("Weiß nicht")').click();
  }
  await card.locator('button:has-text("Weiter ▶")').click();
}

test('Geschichte: Hub, Startseite, Station 1 komplett', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await openGeschichte(page, errors);
  await expect(page.locator('text=1. Lernkontrolle Geschichte: Termin folgt')).toBeVisible();
  await expect(page.locator('text=Probe-Klassenarbeit freigeschaltet')).toBeVisible();
  await page.screenshot({ path: '/tmp/geschichte-home.png' });
  await page.locator('[data-tile="story"]').click();
  await page.locator('[data-station="1"]').click();
  await expect(page.locator('text=Station 1 von 7')).toBeVisible();
  for (let guard = 0; guard < 40 && !(await page.locator('[data-done]').count()); guard++) {
    if (await page.locator('[data-weiter]').count()) await page.locator('[data-weiter]').click();
    else await answer(page);
  }
  await expect(page.locator('text=Station geschafft!')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Geschichte: alle Stationen enthalten nur bekannte Fragen', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await withProgress(page, progress({ st: { 1: { done: true }, 2: { done: true }, 3: { done: true }, 4: { done: true }, 5: { done: true }, 6: { done: true } } }));
  await openGeschichte(page, errors);
  await page.locator('[data-tile="story"]').click();
  await page.locator('[data-station="7"]').click();
  for (let guard = 0; guard < 60 && !(await page.locator('[data-done]').count()); guard++) {
    if (await page.locator('[data-weiter]').count()) await page.locator('[data-weiter]').click();
    else await answer(page);
  }
  await expect(page.locator('text=Die Zeitreise ist komplett!')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Geschichte: Spiele (Sortieren, Lückentext, Memory, Blitz, Zeitstrahl)', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await openGeschichte(page, errors);
  await page.locator('[data-tile="games"]').click();

  await page.locator('[data-game="qd"]').click();
  await sortRight(page, 10);
  await expect(page.locator('text=10 von 10 richtig')).toBeVisible();
  await page.locator('[data-back]').click();

  await page.locator('[data-game="era"]').click();
  await sortRight(page, 10);
  await expect(page.locator('text=10 von 10 richtig')).toBeVisible();
  await page.locator('[data-back]').click();

  await page.locator('[data-game="cloze"]').click();
  await expect(page.locator('[data-cloze]')).toBeVisible();
  const gaps = await page.locator('[data-gap]').count();
  expect(gaps).toBeGreaterThan(3);
  // Falsche Reihenfolge reicht für den Test: alle Chips antippen bis alle Lücken voll sind
  const chips = page.locator('[data-chip]');
  for (let i = 0; i < gaps; i++) await chips.nth(i).click();
  await page.locator('[data-cloze-check]').click();
  await expect(page.locator('[data-game-done]')).toBeVisible();
  await page.screenshot({ path: '/tmp/geschichte-cloze.png' });
  await page.locator('[data-back]').click();

  await page.locator('[data-game="memory"]').click();
  for (let k = 0; k < 6; k++) {
    const pair = page.locator('[data-mem="' + k + '"]');
    await pair.nth(0).click(); await pair.nth(1).click();
    await page.waitForTimeout(450);
  }
  await expect(page.locator('text=Alle Paare in 6 Zügen!')).toBeVisible();
  await page.locator('[data-back]').click();

  await page.locator('[data-game="zeit"]').click();
  for (let i = 0; i < 3; i++) await answer(page);
  await expect(page.locator('text=3 von 3 richtig')).toBeVisible();
  await page.locator('[data-back]').click();

  await page.locator('[data-game="blitz"]').click();
  await page.locator('[data-blitz-start]').click();
  await page.locator('[data-blitz="true"]').click();
  await expect(page.locator('text=⏱')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Geschichte: Lernkarten und Wissens-Check', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await openGeschichte(page, errors);
  await page.locator('[data-tile="cards"]').click();
  await page.locator('text=Alles gemischt').click();
  await page.locator('button:has-text("Umdrehen")').click();
  await page.locator('button:has-text("Wusste ich")').click();
  await expect(page.locator('text=Karte 2 von 12')).toBeVisible();
  await page.locator('[data-back]').click();
  await page.locator('[data-tile="quiz"]').click();
  await page.locator('[data-quiz="all"]').click();
  for (let i = 0; i < 10; i++) await answer(page);
  await expect(page.locator('text=von 10 richtig')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Geschichte: Probe-Lernkontrolle freigeschaltet bis zur Note', async ({ page }) => {
  test.setTimeout(90000);
  const errors = [];
  const writes = await blockWrites(page);
  await withProgress(page, progress({ test: { unlocked: true, attempts: [] }, bonus: { unlock: 1 } }));
  await openGeschichte(page, errors);
  await expect(page.locator('text=Probe-Klassenarbeit freigeschaltet!')).toBeVisible();
  await page.locator('.ge-pulse').click({ force: true });
  await page.locator('[data-test-start]').click();

  for (let s = 0; s < 10; s++) {
    for (let g = 0; g < 12 && !(await page.locator('[data-test-next]').count()); g++) {
      if (await page.locator('[data-auftrag-task]').count()) {
        // Arbeitsauftrag: schreiben, vergleichen, alle Punkte abhaken, werten
        await page.locator('[data-auf-text]').fill('Meine Antwort');
        await page.locator('[data-auf-compare]').click();
        const pts = page.locator('[data-auf-point][data-on="0"]');
        while (await pts.count()) await pts.first().click();
        await page.locator('[data-auf-finish]').click();
      } else if (await page.locator('[data-sort-round]').count()) {
        await page.locator('[data-bucket="right"]').click();
        await page.waitForTimeout(300);
        await expect(page.locator('[data-sort-round] [data-bucket]').first().or(page.locator('[data-test-next]'))).toBeEnabled();
      } else await answer(page);
      await page.waitForTimeout(150);
    }
    await page.locator('[data-test-next]').click();
  }
  await expect(page.locator('[data-test-result]')).toBeVisible();
  const grade = await page.locator('[data-test-result]').getAttribute('data-test-result');
  expect(+grade).toBeLessThanOrEqual(2); // nur die 3 Eintipp-Fragen werden übersprungen
  await page.screenshot({ path: '/tmp/geschichte-test-result.png', fullPage: true });
  expect(errors).toEqual([]);
  expect(writes.every((w) => /settings|players|score|word_events|learn_sessions/.test(w))).toBeTruthy();
});

test('Geschichte: Arbeitsaufträge – Operator, eigene Antwort, Stichwörter erkannt, Punkte, Fortschritt', async ({ page }) => {
  const errors = [];
  const writes = [];
  await blockWrites(page);
  page.on('request', (r) => { if (r.method() === 'POST' && /settings/.test(r.url()) && /geschichte_progress_/.test(r.postData() || '')) writes.push(JSON.parse(r.postData())); });
  await openGeschichte(page, errors);
  await expect(page.locator('[data-tile="auftraege"]')).toContainText('0/15 geübt');
  await page.locator('[data-tile="auftraege"]').click();
  await expect(page.locator('[data-auftrag]')).toHaveCount(15);
  await page.locator('[data-ops-toggle]').click();
  await expect(page.locator('text=Erläutere:')).toBeVisible();
  await page.screenshot({ path: '/tmp/geschichte-auftraege.png', fullPage: true });
  // Kelten-Auftrag 1: Eigenschaften der Metalle
  await page.locator('[data-auftrag="a-m1"]').click();
  await expect(page.locator('[data-op="herausarbeiten"]')).toContainText('Arbeite heraus');
  await page.locator('[data-auf-text]').fill('Metall aus Erz, man kann es gießen und schmieden. Bronze ist Kupfer und Zinn.');
  await page.locator('[data-auf-compare]').click();
  await expect(page.locator('[data-auf-model]')).toContainText('Halsring');
  await expect(page.locator('[data-auf-warn]')).toContainText('gegossen');
  // erkannt: Erz, gießen/schmieden, Kupfer, Bronze → 4 von 6 vorab angehakt
  await expect(page.locator('[data-auf-point][data-on="1"]')).toHaveCount(4);
  await expect(page.locator('[data-auf-point="4"]')).toHaveAttribute('data-on', '0');
  await page.locator('[data-auf-point="4"]').click();
  await expect(page.locator('[data-auf-finish]')).toContainText('5 von 6');
  await page.screenshot({ path: '/tmp/geschichte-auftrag-check.png', fullPage: true });
  await page.locator('[data-auf-finish]').click();
  await expect(page.locator('[data-auf-result]')).toContainText('5 von 6');
  await expect(page.locator('[data-auf-result]')).toContainText('+5');
  await expect(page.locator('[data-auftrag="a-m1"]')).toContainText('beste Runde 5/6');
  await expect.poll(() => writes.some((w) => { const v = JSON.parse(w.value); return v.auf && v.auf['a-m1'] && v.auf['a-m1'].best === 5; }), { timeout: 5000 }).toBeTruthy();
  // Zweiter Durchlauf am selben Tag: keine neuen Punkte
  await page.locator('[data-auftrag="a-m1"]').click();
  await expect(page.locator('[data-auf-text]')).toHaveValue(/Erz/);
  await page.locator('[data-auf-compare]').click();
  await page.locator('[data-auf-finish]').click();
  await expect(page.locator('[data-auf-result]')).toContainText('einmal am Tag');
  await page.locator('[data-back]').click();
  await expect(page.locator('[data-tile="auftraege"]')).toContainText('1/15 geübt');
  expect(errors).toEqual([]);
});

test('Geschichte: Drei Zeiten im Vergleich – Film, Übersicht, Zuordnen per Ziehen und Antippen', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  const sessions = [];
  page.on('request', (r) => { if (r.method() === 'POST' && /learn_sessions/.test(r.url())) sessions.push(JSON.parse(r.postData() || '{}')); });
  await openGeschichte(page, errors);
  // Vorbereitung zählt als Lernzeit: Sitzung „geschichte“ ohne Sprache
  await expect.poll(() => sessions.some((x) => x.game === 'geschichte' && x.language === null && x.grade === null)).toBeTruthy();
  await expect(page.locator('[data-geschichte-app]')).not.toContainText('Goethe');
  await page.locator('[data-tile="vergleich"]').click();
  // Film: abspielen, Szene wechselt über „weiter“, Fortschrittspunkte für alle 6 Szenen
  await expect(page.locator('[data-film-dot]')).toHaveCount(6);
  const t0 = await page.locator('[data-film-title]').innerText();
  await page.locator('[data-film-play]').click();
  await expect(page.locator('[data-film-toggle]')).toContainText('Pause');
  await page.locator('[data-film-next]').click();
  await expect(page.locator('[data-film-title]')).not.toHaveText(t0);
  await page.screenshot({ path: '/tmp/geschichte-film.png' });
  await page.locator('[data-film-dot="4"]').click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: '/tmp/geschichte-film-schmied.png' });
  await page.locator('[data-film-toggle]').click();
  // Übersicht: nach Thema (10 Themen × 3 Zeiten) und nach Zeit
  await expect(page.locator('[data-compare="topic"] > div')).toHaveCount(10);
  await page.screenshot({ path: '/tmp/geschichte-vergleich.png', fullPage: true });
  await page.locator('[data-compare-tab="m"]').click();
  await expect(page.locator('[data-compare="era"]')).toContainText('Metallzeit');
  // Zuordnen-Spiel
  await page.locator('[data-vergleich-game]').click();
  await expect(page.locator('[data-zone]')).toHaveCount(3);
  await expect(page.locator('[data-chip-id]')).toHaveCount(12);
  // 1 Fehler: eine Altsteinzeit-Karte per Antippen in die Metallzeit
  await page.locator('[data-chip-era="a"]').first().click();
  await page.locator('[data-zone="m"]').click();
  await expect(page.locator('text=gehört nicht in die Metallzeit')).toBeVisible();
  await expect(page.locator('[data-chip-id]')).toHaveCount(12);
  // 3 Karten richtig per echtem Ziehen
  for (const era of ['a', 'j', 'm']) {
    const chip = page.locator('[data-chip-era="' + era + '"]').first();
    const cb = await chip.boundingBox(), zb = await page.locator('[data-zone="' + era + '"]').boundingBox();
    await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2);
    await page.mouse.down();
    await page.mouse.move(cb.x + 30, cb.y - 30, { steps: 4 });
    await page.mouse.move(zb.x + zb.width / 2, zb.y + zb.height / 2, { steps: 8 });
    if (era === 'j') await page.screenshot({ path: '/tmp/geschichte-drag.png' });
    await page.mouse.up();
    await expect(page.locator('[data-placed="' + era + '"]')).toHaveCount(1);
  }
  await expect(page.locator('[data-chip-id]')).toHaveCount(9);
  // Rest per Antippen
  for (let guard = 0; guard < 12 && await page.locator('[data-chip-id]').count(); guard++) {
    const chip = page.locator('[data-chip-id]').first();
    const era = await chip.getAttribute('data-chip-era');
    await chip.click();
    await page.locator('[data-zone="' + era + '"]').click();
  }
  await expect(page.locator('[data-game-done]')).toContainText('11 von 12');
  await page.screenshot({ path: '/tmp/geschichte-drei-done.png' });
  expect(errors).toEqual([]);
});
