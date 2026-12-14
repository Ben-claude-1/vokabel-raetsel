const { test, expect } = require('@playwright/test');
const { EMMA, login, blockWrites } = require('./helpers');

// Klassenarbeiten → Deutsch → Kommaregeln: Regeln, Arbeitsblatt (falsch, dann
// richtig), freiwilliges Komma, gemischte Runde, Welche Regel?, eigene Sätze.
// Schreibzugriffe werden abgefangen.

test.use({ viewport: { width: 390, height: 844 }, hasTouch: false });

async function openDeutsch(page, errors) {
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|presence/.test(m.text())) errors.push(m.text()); });
  // Leerer Stand, damit der Test immer bei Satz 1 beginnt.
  await page.addInitScript(() => {
    const get = Storage.prototype.getItem;
    const v = JSON.stringify({ v: 1, ts: Date.now() + 1e9, it: {}, sheets: {}, own: [], day: { d: '', pts: 0 }, rq: { n: 0, ok: 0 } });
    Storage.prototype.getItem = function (k) { return String(k).startsWith('deutsch_progress_') ? v : get.call(this, k); };
  });
  await login(page, EMMA);
  await page.locator('[data-ka-tile]').click();
  await expect(page.locator('[data-ka="deutsch"]')).toContainText('Üben ohne Termin');
  await page.locator('[data-ka="deutsch"]').click();
  await expect(page.locator('[data-deutsch-app]')).toBeVisible({ timeout: 10000 });
  await page.locator('[data-d-go="komma"]').click();
}

test('Deutsch: Kommaregeln – Regeln und Arbeitsblatt S. 13', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await openDeutsch(page, errors);
  await page.locator('[data-d-go="rules"]').click();
  await expect(page.locator('[data-rule]')).toHaveCount(5);
  await page.screenshot({ path: '/tmp/deutsch-rules.png', fullPage: true });
  await page.locator('[data-back]').click();

  await page.locator('[data-d-go="sheets"]').click();
  await expect(page.locator('[data-sheet]')).toHaveCount(9);
  await page.locator('[data-sheet="s13"]').click();
  // Satz 1: „Mortimer, komm doch zu meinem Geburtstag.“ – erst ohne Komma prüfen → falsch
  const s = page.locator('[data-sentence="s13-1"]');
  await expect(s).toContainText('Mortimer');
  await page.locator('[data-d-check]').click();
  await expect(page.locator('[data-result="bad"]')).toContainText('1 Komma fehlt');
  await expect(s.locator('[data-gap="0"]')).toHaveAttribute('data-mark', 'miss');
  // falsches Komma dazu → zu viel; dann richtig
  await page.locator('[data-d-retry]').click();
  await s.locator('[data-gap="2"]').click();
  await page.locator('[data-d-check]').click();
  await expect(page.locator('[data-result="bad"]')).toContainText('1 Komma zu viel');
  await page.locator('[data-d-retry]').click();
  await s.locator('[data-gap="2"]').click();
  await s.locator('[data-gap="0"]').click();
  await page.locator('[data-d-check]').click();
  await expect(page.locator('[data-result="ok"]')).toBeVisible();
  await page.screenshot({ path: '/tmp/deutsch-sheet.png' });
  await page.locator('[data-d-next]').click();

  // Satz 2: eingeschobene Anrede – „Ich wünsche Ihnen, Herr Schneider, alles …“
  const s2 = page.locator('[data-sentence="s13-2"]');
  await s2.locator('[data-gap="2"]').click();
  await s2.locator('[data-gap="4"]').click();
  await page.locator('[data-d-check]').click();
  await expect(page.locator('[data-result="ok"]')).toBeVisible();
  // Satz 9 (Hallo(,) Martin): nur das Pflichtkomma reicht
  await page.locator('[data-nr="9"]').click();
  const s9 = page.locator('[data-sentence="s13-9"]');
  await s9.locator('[data-gap="1"]').click();
  await page.locator('[data-d-check]').click();
  await expect(page.locator('[data-result="ok"]')).toBeVisible();
  await expect(s9.locator('[data-gap="0"]')).toHaveAttribute('data-mark', 'opt');
  expect(errors).toEqual([]);
});

test('Deutsch: Satz ohne Komma, Lösung zeigen, Mix, Welche Regel, eigene Sätze', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await openDeutsch(page, errors);
  await page.locator('[data-d-go="sheets"]').click();
  await page.locator('[data-sheet="s15"]').click();
  // Satz 4: „Wir trafen uns gestern um 15 Uhr.“ – kein Komma → gleich prüfen ist richtig
  await page.locator('[data-nr="4"]').click();
  await page.locator('[data-d-check]').click();
  await expect(page.locator('[data-result="ok"]')).toContainText('kein Komma');
  // Satz 1 mit kursivem Titel: Lösung zeigen
  await page.locator('[data-nr="1"]').click();
  await page.locator('[data-d-check]').click();
  await page.locator('[data-d-solution]').click();
  await expect(page.locator('[data-result="ok"]')).toContainText('So ist es richtig');
  await expect(page.locator('[data-sentence="s15-1"] [data-on="1"]')).toHaveCount(1);
  await page.locator('[data-back]').click();
  await page.locator('[data-back]').click();

  await page.locator('[data-d-go="mix"]').click();
  for (let i = 0; i < 10; i++) {
    await page.locator('[data-d-check]').click();
    if (await page.locator('[data-result="bad"]').count()) await page.locator('[data-d-solution]').click();
    if (await page.locator('[data-d-next]').count()) await page.locator('[data-d-next]').click();
    else await page.locator('button:has-text("Überspringen")').click();
  }
  await expect(page.locator('[data-mix-done]')).toBeVisible();
  await page.locator('[data-back]').click();

  await page.locator('[data-d-go="which"]').click();
  await page.locator('[data-which-opt="teil"]').click();
  await expect(page.locator('text=/Genau!|Das war:/')).toBeVisible();
  await page.locator('[data-back]').click();

  await page.locator('[data-d-go="own"]').click();
  await page.locator('[data-own-input]').fill('Lisa, kommst du heute mit ins Kino?');
  await page.locator('[data-own-save]').click();
  await expect(page.locator('text=Lisa, kommst du heute mit ins Kino?')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Deutsch: Zusatzübung „Komma oder nicht?“', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await openDeutsch(page, errors);
  await page.locator('[data-d-go="sheets"]').click();
  await expect(page.locator('text=Zusatzübungen')).toBeVisible();
  await page.locator('[data-sheet="xkein"]').click();
  // Satz 1: „Wegen der Hitze haben wir hitzefrei.“ – kein Komma
  await expect(page.locator('[data-sentence="xkein-1"]')).toContainText('Hitze');
  await page.locator('[data-d-check]').click();
  await expect(page.locator('[data-result="ok"]')).toContainText('kein eigenes Verb');
  await page.locator('[data-d-next]').click();
  // Satz 2: „Weil es so heiß ist, haben wir hitzefrei.“ – Komma nach „ist“
  const s2 = page.locator('[data-sentence="xkein-2"]');
  await page.locator('[data-d-check]').click();
  await expect(page.locator('[data-result="bad"]')).toContainText('1 Komma fehlt');
  await page.locator('[data-d-retry]').click();
  await s2.locator('[data-gap="4"]').click();
  await page.locator('[data-d-check]').click();
  await expect(page.locator('[data-result="ok"]')).toBeVisible();
  await page.screenshot({ path: '/tmp/deutsch-extra.png' });
  expect(errors).toEqual([]);
});
