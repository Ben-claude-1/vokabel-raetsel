const { test, expect } = require('@playwright/test');
const fs = require('fs'), os = require('os'), path = require('path');
const { EMMA, login, blockWrites } = require('./helpers');

// Wiederholung & Geschichten: Abstände und Töpfe (Logik), eine ganze tägliche
// Runde im Browser und alle acht Geschichten. Schreibzugriffe werden abgefangen.
test.use({ viewport: { width: 390, height: 844 }, hasTouch: false });

// Inhalte und Logik aus der App selbst lesen.
async function core() {
  globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {} };
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wdh-')), 'core.mjs');
  await require('esbuild').build({
    stdin: { contents: "export * from './src/core/wdh.js'; export * from './src/core/wdhplan.js';", resolveDir: path.join(__dirname, '..') },
    bundle: true, format: 'esm', outfile: out, logLevel: 'error',
  });
  return import(require('url').pathToFileURL(out).href);
}

test('Abstände: 1, 3, 7, 21 Tage, Fehler beginnt von vorn, zehn neue pro Tag', async () => {
  const m = await core();
  const D0 = '2027-03-20'; // die Zeitumstellung am 28.03. liegt im Zeitraum
  let p = m.emptyProgress();
  let t = m.todayPlan(p, 'en', [], D0);
  expect([t.due.length, t.fresh.length]).toEqual([0, 10]);
  const e = t.fresh[0], e2 = t.fresh[1];

  p = m.recordRight(p, e, D0);
  expect(m.todayPlan(p, 'en', [], D0).fresh.length).toBe(9);
  expect(m.todayPlan(p, 'es', [], D0).fresh.length).toBe(10);
  let day = D0;
  for (const [gap, box] of [[1, 2], [3, 3], [7, 4], [21, 5]]) {
    expect(m.isDue(p.r[e.key], m.addDays(day, gap - 1))).toBe(false);
    day = m.addDays(day, gap);
    expect(m.isDue(p.r[e.key], day)).toBe(true);
    p = m.recordRight(p, e, day);
    expect(p.r[e.key].s).toBe(box);
  }
  expect(day).toBe('2027-04-21');
  expect(m.isDue(p.r[e.key], '2030-01-01')).toBe(false); // gelernt

  // Angesehen: bleibt heute offen, bis es geschrieben ist, kommt morgen wieder
  p = m.recordRight(p, e2, D0);
  p = m.recordRight(p, e2, m.addDays(D0, 1));
  day = m.addDays(D0, 4);
  p = m.recordMiss(p, e2, day);
  expect(p.r[e2.key].s).toBe(0);
  expect(m.isDue(p.r[e2.key], day)).toBe(true);
  p = m.recordWritten(p, e2, day);
  expect(m.isDue(p.r[e2.key], day)).toBe(false);
  expect(m.isDue(p.r[e2.key], m.addDays(day, 1))).toBe(true);

  // Kleiner Schreibfehler: nur einen Topf zurück; danach doch angesehen: ganz von vorn
  let q = m.emptyProgress();
  q.r[e.key] = { s: 4, d: D0, i: '2027-01-01', f: 0, t: 1 };
  q = m.recordMiss(q, e, D0, true);
  expect([q.r[e.key].s, q.r[e.key].d]).toEqual([3, '2027-03-27']);
  expect(m.isDue(q.r[e.key], D0)).toBe(true);
  expect(m.recordMiss(q, e, D0, false).r[e.key].s).toBe(0);
  const en = (w) => ({ w: m.WORDS.en.find((x) => x[0] === w) });
  const esp = (w) => ({ w: m.WORDS.es.find((x) => x[0] === w) });
  expect(['embarrasing', 'embarrassing', 'embarassin', 'peinlich'].map((x) => m.judgeEntry(x, en('embarrassing')))).toEqual(['tipp', 'ok', 'no', 'no']);
  expect(m.judgeEntry('probalby', en('probably'))).toBe('tipp');
  expect(m.judgeEntry('woke up', en('wake up'))).toBe('no');
  expect(['wake up', 'wokke up', 'woke up'].map((x) => m.judgePast(x, en('wake up')))).toEqual(['no', 'tipp', 'ok']);
  expect(['led', 'lead'].map((x) => m.judgePast(x, en('lead')))).toEqual(['ok', 'no']);
  expect(['el lapiz', 'la lápiz', 'el lápis'].map((x) => m.judgeEntry(x, esp('el lápiz')))).toEqual(['akzent', 'artikel', 'tipp']);
  expect(['artikel', 'no', 'tipp', 'akzent'].map(m.isSmall)).toEqual([false, false, true, true]);

  // Nachschub: nichts doppelt, Verben mit 2. Form, Schreibweisen des Buchs
  const pool = m.poolEntries('en', [
    { word: 'to cook', clue: 'kochen' }, { word: 'upset', clue: 'aufgeregt' }, { word: 'to cook', clue: 'kochen' },
    { word: 'think', clue: '📢 denken', meaning: 'denken', pattern: 'x', pastSimple: 'thought' },
  ]);
  expect(pool.map((x) => x.w)).toEqual([['to cook', 'kochen'], ['think', 'denken', 'thought']]);
  expect(m.judgeEntry('cook', pool[0])).toBe('ok');
  expect(m.judgeEntry('cok', pool[0])).not.toBe('ok');
  const es = m.poolEntries('es', [{ word: 'el espejo', clue: 'der Spiegel' }, { word: 'la clase, las clases pl.', clue: 'die Klasse' }]);
  expect(['el espejo', 'espejo', 'la espejo'].map((x) => m.judgeEntry(x, es[0]))).toEqual(['ok', 'artikel', 'artikel']);
  expect(['la clase', 'la classe', 'el clase'].map((x) => m.judgeEntry(x, es[1]))).toEqual(['ok', 'tipp', 'artikel']);

  // Zwei Geräte: je Wort gewinnt der neuere Stand
  expect(m.mergeRecs({ a: { s: 1, t: 5 } }, { a: { s: 2, t: 9 }, b: { s: 0, t: 1 } })).toEqual({ a: { s: 2, t: 9 }, b: { s: 0, t: 1 } });
});

test('Tägliche Runde und Geschichten', async ({ page }) => {
  test.setTimeout(120000);
  const m = await core();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const writes = await blockWrites(page);
  // Der „Server“ merkt sich den Stand, damit das Neuladen geprüft wird.
  let stored = null;
  await page.route('**/rest/v1/settings**', async (route) => {
    const req = route.request();
    if (req.method() === 'POST' && (req.postData() || '').includes('wdh_progress_')) {
      stored = JSON.parse(req.postData()).value;
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    }
    if (req.url().includes('wdh_progress_')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(stored ? [{ value: stored }] : []) });
    return route.fallback();
  });
  await login(page, EMMA);
  await page.locator('[data-wdh-tile]').click();
  await expect(page.locator('[data-wdh-today]')).toContainText('10 neue');

  const find = (lang, clue) => m.WORDS[lang].find((x) => x[1] === clue);
  const write = async (lang) => {
    const w = find(lang, await page.locator('[data-wdh-clue]').innerText());
    await page.locator('[data-wdh-a]').fill(m.shown(w[0]));
    if (w[2]) await page.locator('[data-wdh-b]').fill(m.shown(w[2]));
    await page.locator('[data-wdh-check]').click();
  };
  const pot = (i) => page.locator(`[data-wdh-pot="${i}"]`);

  for (const lang of ['en', 'es']) {
    await page.locator(`[data-wdh-lang="${lang}"]`).click();
    await page.locator('[data-wdh-go="vocab"]').click();

    // Wort 1: ansehen – kein Eingabefeld, Eingabe ist weg, verschwindet von selbst
    const clue1 = await page.locator('[data-wdh-clue]').innerText();
    await page.locator('[data-wdh-a]').fill('abc');
    await page.locator('[data-wdh-show]').click();
    await expect(page.locator('[data-wdh-peek]')).toContainText(m.shown(find(lang, clue1)[0]));
    await expect(page.locator('[data-wdh-a]')).toHaveCount(0);
    if (lang === 'en') await page.screenshot({ path: '/tmp/wdh-peek.png' });
    await expect(page.locator('[data-wdh-peek]')).toHaveCount(0, { timeout: 8000 });
    await expect(page.locator('[data-wdh-a]')).toHaveValue('');
    // beliebig oft ansehen
    await page.locator('[data-wdh-show]').click();
    await page.locator('[data-wdh-hide]').click();
    // Mittendrin aufhören: das Wort muss heute trotzdem noch geschrieben werden
    await page.locator('[data-back]').click();
    await expect(page.locator('[data-wdh-today]')).toContainText('1 zu wiederholen + 9 neue');
    await page.locator('[data-wdh-go="vocab"]').click();
    expect(await page.locator('[data-wdh-clue]').innerText()).toBe(clue1);
    await write(lang);
    await expect(page.locator('[data-wdh-result="written"]')).toBeVisible();
    await page.locator('[data-wdh-next]').click();

    // Wort 2: falsch – Lösung wird nicht verraten, neuer Versuch
    const w2 = find(lang, await page.locator('[data-wdh-clue]').innerText());
    await page.locator('[data-wdh-a]').fill('xxxx');
    if (w2[2]) await page.locator('[data-wdh-b]').fill('xxxx');
    await page.locator('[data-wdh-check]').click();
    await expect(page.locator('[data-wdh-hint]')).toBeVisible();
    await expect(page.locator('[data-wdh-result]')).toHaveCount(0);
    await write(lang);
    await expect(page.locator('[data-wdh-result="written"]')).toBeVisible();
    await page.locator('[data-wdh-next]').click();

    for (let i = 0; i < 8; i++) {
      await write(lang);
      await expect(page.locator('[data-wdh-result="ok"]')).toContainText('morgen');
      await page.locator('[data-wdh-next]').click();
    }
    await expect(page.locator('[data-wdh-done]')).toBeVisible();
    await page.locator('[data-back]').click();
    await expect(page.locator('[data-wdh-today]')).toContainText('alles geschafft');
    await expect(pot(0)).toHaveAttribute('data-count', '2');
    await expect(pot(1)).toHaveAttribute('data-count', '8');
    await pot(1).click();
    await expect(page.locator('[data-wdh-potlist="1"]')).toContainText('morgen');
    await page.screenshot({ path: `/tmp/wdh-home-${lang}.png`, fullPage: true });

    for (const s of m.STORIES[lang]) {
      await page.locator(`[data-wdh-story="${s.id}"]`).click();
      await page.locator('[data-wdh-sentence="0"]').click();
      await expect(page.getByText(s.s[0][1])).toBeVisible();
      for (let i = 0; i < s.q.length; i++) {
        const box = page.locator(`[data-wdh-q="${i + 1}"]`);
        if (s.q[i].o) await box.locator(`[data-opt="${s.q[i].a}"]`).click();
        else {
          await box.locator('[data-q-input]').fill(m.shown(s.q[i].t));
          await box.locator('[data-q-check]').click();
        }
        await expect(box).toHaveAttribute('data-state', 'ok');
      }
      await expect(page.locator('[data-wdh-score]')).toContainText(`${s.q.length} von ${s.q.length}`);
      await page.locator('[data-back]').click();
    }
  }

  // Nächster Tag: alle zehn wieder dran, dazu zehn neue
  const p = JSON.parse(stored);
  for (const lang of ['en', 'es']) {
    const t = m.todayPlan(p, lang, [], m.addDays(m.planToday(), 1));
    expect([t.due.length, t.fresh.length]).toEqual([10, 10]);
  }
  expect(writes.some((w) => w.includes('word_events'))).toBeTruthy();
  expect(errors).toEqual([]);
});

test('Kleiner Schreibfehler geht im Browser nur einen Topf zurück', async ({ page }) => {
  const m = await core();
  await blockWrites(page);
  const p = m.emptyProgress(), day = m.planToday();
  for (const w of ['embarrassing', 'probably', 'suggestion']) p.r['en:' + w] = { s: 4, d: day, i: '2026-12-01', f: 0, t: 1 };
  await page.route('**/settings?key=eq.wdh_progress_**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ value: JSON.stringify(p) }]) }));
  await login(page, EMMA);
  await page.locator('[data-wdh-tile]').click();
  await page.locator('[data-wdh-go="vocab"]').click();
  const type = async (t) => { await page.locator('[data-wdh-a]').fill(t); await page.locator('[data-wdh-check]').click(); };
  const word = { 'peinlich, unangenehm': 'embarrassing', wahrscheinlich: 'probably', Vorschlag: 'suggestion' };
  const want = ['in 7 Tagen', 'morgen', 'morgen']; // vertippt / falsch / vertippt und dann angesehen
  for (let i = 0; i < 3; i++) {
    const w = word[await page.locator('[data-wdh-clue]').innerText()];
    await type(i === 1 ? 'xxxxxx' : w.slice(0, -1));
    await expect(page.locator('[data-wdh-hint]')).toContainText(i === 1 ? 'Noch nicht' : 'kleiner Schreibfehler');
    if (i === 2) { await page.locator('[data-wdh-show]').click(); await page.locator('[data-wdh-hide]').click(); }
    await type(w);
    await expect(page.locator('[data-wdh-result="written"]')).toContainText(want[i]);
    await page.locator('[data-wdh-next]').click();
  }
});
