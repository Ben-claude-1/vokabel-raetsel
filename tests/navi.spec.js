const { test, expect } = require('@playwright/test');
const path = require('path');
const os = require('os');
const { EMMA, login, blockWrites } = require('./helpers');

// NaWi-Fach (Biologie Klasse 7): Startkachel, Beschriften per Ziehen und per
// Tippen, Geschichte, Spiele und die gesperrte/freigeschaltete Probe-Arbeit.
// Alle Schreibzugriffe werden abgefangen — Emmas echter Stand bleibt unberührt.

test.use({ viewport: { width: 390, height: 844 }, hasTouch: false });

let FIG;
test.beforeAll(async () => {
  // Beschriftungen direkt aus dem Quellcode holen, damit der Test nie veraltet.
  const out = path.join(os.tmpdir(), 'navi-fig-test.mjs');
  require('esbuild').buildSync({ entryPoints: [path.join(__dirname, '../src/ui/navi-figures.jsx')], bundle: true, format: 'esm', loader: { '.jsx': 'jsx' }, outfile: out, logLevel: 'error' });
  global.localStorage = { getItem() { return null; }, setItem() {} };
  global.React = { createElement() { return null; }, Fragment: 'f' };
  FIG = (await import('file://' + out + '?t=' + Date.now())).NAVI_FIG;
});

function progress(extra) {
  return JSON.stringify(Object.assign({ v: 1, ts: Date.now() + 1e9, fig: {}, st: {}, q: {}, games: {}, test: { unlocked: false, attempts: [] }, bonus: {} }, extra));
}
async function withProgress(page, p) {
  // gilt für jeden Spieler — so muss keine Spieler-ID im (öffentlichen) Repo stehen
  await page.addInitScript((v) => {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k) { return String(k).startsWith('navi_progress_') ? v : get.call(this, k); };
  }, p);
}
async function openNavi(page, errors) {
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|presence/.test(m.text())) errors.push(m.text()); });
  await login(page, EMMA);
  await page.locator('[data-ka-tile]').click();
  await page.locator('[data-ka="navi"]').click();
  await expect(page.locator('text=Klassenarbeit am 08.12.')).toBeVisible({ timeout: 10000 });
}

test('NaWi: Kachel, Startseite, Herz per Ziehen beschriften', async ({ page }) => {
  const errors = [];
  const writes = await blockWrites(page);
  await withProgress(page, progress()); // fester, noch gesperrter Stand (nicht Emmas echter)
  await openNavi(page, errors);
  await expect(page.locator('text=Probe-Klassenarbeit freigeschaltet')).toBeVisible();

  await page.locator('button:has-text("Beschriften-Labor")').click();
  await page.locator('button:has-text("Das Herz")').first().click();
  await expect(page.locator('text=Begriffe schieben · Runde 1')).toBeVisible();

  for (const lb of FIG.herz.labels) {
    const chip = page.locator('button', { hasText: new RegExp('^' + lb.text.replace(/[()]/g, '\\$&') + '$') }).first();
    await chip.scrollIntoViewIfNeeded();
    const slot = page.locator('[data-slot="' + lb.id + '"] rect').last();
    await slot.scrollIntoViewIfNeeded();
    const a = await chip.boundingBox(), b = await slot.boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2 - 20, { steps: 3 });
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
    await page.mouse.up();
  }
  await expect(page.locator('text=Noch 1 Runde, dann tippst du selbst')).toBeVisible({ timeout: 5000 });
  // Punkte und Fortschritt wollten gespeichert werden (abgefangen)
  await page.waitForTimeout(1800);
  expect(writes.some((w) => w.includes('/settings'))).toBe(true);
  expect(errors).toEqual([]);
});

test('NaWi: nach 2 Ziehrunden wird selbst getippt', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await withProgress(page, progress({ fig: { herz: { drag: 2, type: 0, weak: {} } } }));
  await openNavi(page, errors);
  await page.locator('button:has-text("Beschriften-Labor")').click();
  await page.locator('button:has-text("Das Herz")').first().click();
  await expect(page.locator('text=Selbst eintippen')).toBeVisible();
  const inputs = page.locator('input[placeholder="Begriff eintippen"]');
  await expect(inputs).toHaveCount(FIG.herz.labels.length);
  for (let i = 0; i < FIG.herz.labels.length; i++) {
    // kleiner Tippfehler im ersten Begriff wird toleriert
    const t = FIG.herz.labels[i].text.toLowerCase();
    await inputs.nth(i).fill(i === 0 && t.length > 8 ? t.slice(0, -1) : t);
  }
  await page.locator('button:has-text("Prüfen ✔")').click();
  await expect(page.locator('text=Fehlerfrei!')).toBeVisible();
  expect(errors).toEqual([]);
});

async function answerAny(page) {
  // beantwortet die gerade sichtbare Frage irgendwie
  if (await page.locator('button:has-text("👍 Stimmt")').count()) return page.locator('button:has-text("👍 Stimmt")').first().click();
  if (await page.locator('input[placeholder="Antwort eintippen"]').count()) return page.locator('button:has-text("Weiß nicht")').click();
  if (await page.locator('text=Tippe die Begriffe der Reihe nach an').count()) {
    for (let k = 0; k < 12; k++) {
      const c = page.locator('div:has(> span:has-text("Tippe die Begriffe")) + div button, div[style*="flex-wrap"] > button[style*="border-radius: 16px"]');
      if (!(await c.count())) break;
      await c.first().click();
    }
    return;
  }
  // Multiple Choice: erste Antwort
  await page.locator('button[style*="text-align: left"][style*="border-radius: 10px"]').first().click();
}

test('NaWi: Station 1 der Geschichte bis zum Ende', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await openNavi(page, errors);
  await page.locator('button:has-text("Die Reise von Eri")').click();
  await page.locator('button:has-text("Station 1")').click();
  for (let step = 0; step < 60; step++) {
    if (await page.locator('text=Station geschafft!').count()) break;
    const weiter = page.locator('button:has-text("Weiter — Eri hat eine Frage"), button:has-text("Weiter ▶")').first();
    if (await weiter.count()) { await weiter.click(); continue; }
    await answerAny(page);
    await page.waitForTimeout(100);
  }
  await expect(page.locator('text=Station geschafft!')).toBeVisible();
  expect(errors).toEqual([]);
});

test('NaWi: alle Spiele und Merk-Tricks öffnen', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await openNavi(page, errors);
  const games = [['Kreislauf-Rennen', 'Rekord|Körper'], ['Herz ausmalen', 'rot'], ['Wahr-oder-Falsch-Blitz', "Los geht's"], ['Fehlerdetektiv', 'Fehler'], ['Begriffe-Memory', 'Züge'], ['Atem-Simulator', 'Gedrückt halten']];
  for (const [g, txt] of games) {
    await page.locator('button:has-text("Spiele")').first().click();
    await page.locator('button:has-text("' + g + '")').click();
    await expect(page.locator('text=/' + txt + '/').first()).toBeVisible();
    if (g === "Wahr-oder-Falsch-Blitz") {
      await page.locator("button:has-text(\"Los geht's\")").click();
      for (let i = 0; i < 5; i++) await page.locator('button:has-text("👍 Stimmt")').click();
    }
    if (g === 'Kreislauf-Rennen') {
      for (const step of ['Körper', 'obere/untere Hohlvene', 'rechter Vorhof', 'Segelklappe', 'rechte Kammer', 'Taschenklappe', 'Lungenarterie', 'Lunge', 'Lungenvene', 'linker Vorhof', 'Segelklappe', 'linke Kammer', 'Taschenklappe', 'Aorta'])
        await page.locator('button', { hasText: new RegExp('^' + step + '$') }).first().click();
      await expect(page.locator('text=/^[0-9.]+ Sekunden$/')).toBeVisible();
    }
    if (g === 'Atem-Simulator') {
      const b = page.locator('button:has-text("Gedrückt halten")');
      await b.dispatchEvent('pointerdown');
      await expect(page.locator('text=UNTERDRUCK → Luft strömt ein ⬇️')).toBeVisible();
      await page.locator('button:has-text("Einatmen …")').dispatchEvent('pointerup');
    }
    await page.locator('button:has-text("←")').click(); // zurück zur Spieleliste
    await page.locator('button:has-text("←")').click(); // zurück zur NaWi-Startseite
  }
  await page.locator('button:has-text("Merk-Tricks")').click();
  await expect(page.locator('text=Der Spiegel-Trick')).toBeVisible();
  expect(errors).toEqual([]);
});

test('NaWi: freigeschaltete Probe-Klassenarbeit bis zur Note', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await withProgress(page, progress({ test: { unlocked: true, attempts: [] }, bonus: { unlock: 1 } }));
  await openNavi(page, errors);
  await page.locator('button:has-text("Probe-Klassenarbeit freigeschaltet")').click({ force: true }); // pulsiert
  await page.locator('[data-test-start="1"]').click();
  for (let s = 0; s < 9; s++) {
    await expect(page.locator('text=Aufgabe ' + (s + 1) + ' von 9')).toBeVisible();
    // Reihenfolge: alle Begriffe antippen
    for (let k = 0; k < 12; k++) {
      const c = page.locator('button[style*="border-radius: 16px"]');
      if (!(await c.count())) break;
      await c.first().click();
    }
    // Atmung zuordnen: überall „Brustatmung"
    const brust = page.locator('button:has-text("Brustatmung")');
    for (let k = 0; k < await brust.count(); k++) await brust.nth(k).click();
    const inp = page.locator('input[placeholder="Begriff eintippen"]');
    if (await inp.count()) await inp.first().fill('Aorta');
    const ab = page.locator('button:has-text("Abgeben ✔"), button:has-text("Prüfen ✔")');
    if (await ab.count()) await ab.first().click();
    await page.locator('button:has-text("Nächste Aufgabe"), button:has-text("Arbeit abgeben")').first().click();
  }
  await expect(page.locator('text=/^Note [1-6]$/')).toBeVisible();
  expect(errors).toEqual([]);
});

test('NaWi: Probe-Arbeit 2 (selbst schreiben) komplett richtig = Note 1', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await withProgress(page, progress({ test: { unlocked: true, attempts: [] }, bonus: { unlock: 1 } }));
  // Inhalte direkt aus dem Quellcode, damit die richtigen Antworten bekannt sind
  const out = path.join(os.tmpdir(), 'navi-core-test.mjs');
  require('esbuild').buildSync({ entryPoints: [path.join(__dirname, '../src/core/navi.js')], bundle: true, format: 'esm', outfile: out, logLevel: 'error' });
  const C = await import('file://' + out + '?t=' + Date.now());
  const termAns = new Map(C.NAVI_TERMS2.map((t) => [t.d, t.a[0]]));
  const fixBy = new Map(C.NAVI_FIX.map((f) => [f.s, f]));
  const whyAll = C.NAVI_WHY.concat(C.NAVI_EXPLAIN);

  await openNavi(page, errors);
  await page.locator('button:has-text("Probe-Klassenarbeit freigeschaltet")').click({ force: true });
  await expect(page.locator('text=Arbeit 2 — selbst schreiben & verstehen')).toBeVisible();
  await page.locator('[data-test-start="2"]').click();
  for (let s = 0; s < 8; s++) {
    await expect(page.locator('text=Aufgabe ' + (s + 1) + ' von 8')).toBeVisible();
    const title = await page.locator('text=/^(Beschrifte|Schreibe|Ergänze|Richtig oder|Warum|Beschreibe)/').first().innerText();
    if (title.startsWith('Beschrifte')) {
      const ids = await page.locator('[data-slot]').evaluateAll((els) => els.map((e) => e.getAttribute('data-slot')));
      const fig = Object.values(FIG).find((f) => f.labels.length === ids.length && f.labels.every((l) => ids.includes(l.id)));
      const inputs = page.locator('input[placeholder="Begriff eintippen"]');
      for (let i = 0; i < fig.labels.length; i++) await inputs.nth(i).fill(fig.labels[i].text);
    } else if (title.startsWith('Schreibe')) {
      const boxes = page.locator('input[placeholder="Fachbegriff …"]');
      for (let i = 0; i < 8; i++) {
        const d = (await boxes.nth(i).locator('xpath=preceding-sibling::div[1]').innerText()).replace(/^\d+\.\s*/, '');
        await boxes.nth(i).fill(termAns.get(d));
      }
    } else if (title.startsWith('Ergänze')) {
      const titles = await page.locator('div[style*="font-weight: bold"][style*="font-size: 14px"]').allInnerTexts();
      const texts = titles.map((ti) => C.NAVI_CLOZE2.find((t) => t.title === ti)).filter(Boolean);
      const answers = texts.flatMap((t) => C.parseCloze2(t.text).filter((p) => typeof p !== 'string').map((p) => p.a[0]));
      const boxes = page.locator('input:not([placeholder])');
      await expect(boxes).toHaveCount(answers.length);
      for (let i = 0; i < answers.length; i++) await boxes.nth(i).fill(answers[i]);
    } else if (title.startsWith('Richtig oder')) {
      const rows = page.locator('[data-fix]');
      for (let i = 0; i < await rows.count(); i++) {
        const s = (await rows.nth(i).locator('div').first().innerText()).replace(/^„|"$/g, '');
        const f = fixBy.get(s);
        await rows.nth(i).locator('button:has-text("' + (f.ok ? 'richtig' : 'falsch') + '")').click();
        if (!f.ok) await rows.nth(i).locator('input').fill(f.model);
      }
    } else {
      const qs = page.locator('textarea');
      for (let i = 0; i < await qs.count(); i++) {
        const q = (await qs.nth(i).locator('xpath=preceding-sibling::div[1]').innerText()).replace(/^\d+\.\s*/, '').replace(/\s*\(\d+ P\.\)$/, '');
        await qs.nth(i).fill(whyAll.find((w) => w.q === q).model);
      }
    }
    await page.locator('button:has-text("Abgeben ✔"), button:has-text("Prüfen ✔")').first().click();
    await page.screenshot({ path: '/tmp/navi-a2-' + (s + 1) + '.png', fullPage: true });
    await expect(page.locator("text=/^(\\d+) von \\1 Punkten$/").last()).toBeVisible();
    await page.locator('button:has-text("Nächste Aufgabe"), button:has-text("Arbeit abgeben")').first().click();
  }
  await expect(page.locator('text=Note 1')).toBeVisible();
  await page.screenshot({ path: '/tmp/navi-arbeit2.png' });
  expect(errors).toEqual([]);
});

test('NaWi: Direktlink #lernkarten, Karte umdrehen, Wusste ich / Nochmal', async ({ page }) => {
  const errors = [];
  const writes = await blockWrites(page);
  page.on('pageerror', (e) => errors.push(String(e)));
  // wie login(), aber mit Direktlink
  const { EMMA: U } = require('./helpers');
  await page.goto('/#lernkarten');
  await page.waitForSelector('input[placeholder="Dein Name"]', { timeout: 25000 });
  await page.fill('input[placeholder="Dein Name"]', U.name);
  await page.fill('input[placeholder="Passwort"]', U.password);
  await page.click('button:has-text("→ Anmelden")');
  await expect(page.locator('text=🗂️ Lernkarten').first()).toBeVisible({ timeout: 15000 });
  await page.locator('button:has-text("Blutkreislauf")').click();
  for (let k = 0; k < 8; k++) {
    await expect(page.locator('text=Karte ' + (k + 1) + ' von 8')).toBeVisible();
    await page.locator('[data-card]').click();
    await page.locator(k % 3 === 0 ? 'button:has-text("🔁 Nochmal")' : 'button:has-text("✅ Wusste ich")').click();
  }
  await expect(page.locator('text=5 von 8 gewusst')).toBeVisible();
  await page.locator('button:has-text("Nur die 3 unsicheren nochmal")').click();
  await expect(page.locator('text=Karte 1 von 3')).toBeVisible();
  await page.waitForTimeout(1800);
  expect(writes.some((w) => w.includes('/settings'))).toBe(true);
  // zurück zur NaWi-Startseite: Lernkarten-Kachel zeigt den Stand
  await page.locator('button:has-text("←")').click();
  await expect(page.locator('text=/\\d+\\/\\d+ sicher/').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('NaWi: Atmungs-Tabelle (Arbeitsblatt Bauch-/Brustatmung) komplett richtig', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await openNavi(page, errors);
  await page.locator('button:has-text("Spiele")').first().click();
  await page.locator('button:has-text("Atmungs-Tabelle")').click();
  // Reihenfolge der Antworten ist gemischt, deshalb per Text wählen (Zellen derselben Zeile teilen die Optionen)
  const brust = page.locator('div:has(> div:text-is("🫁 Brustatmung"))');
  const bauch = page.locator('div:has(> div:text-is("🫃 Bauchatmung"))');
  const sec = (root, ph) => root.locator('div:has(> div:text-is("' + ph + '"))');
  await brust.locator('button', { hasText: /^Zwischenrippenmuskeln$/ }).click();
  await bauch.locator('button', { hasText: /^Zwerchfell$/ }).click();
  const fill = async (root, ph, mus, lun, luf) => {
    const s = sec(root, ph);
    await s.locator('button', { hasText: mus }).click();
    await s.locator('button', { hasText: new RegExp('^' + lun + '$') }).click();
    await s.locator('button', { hasText: luf }).click();
  };
  await fill(brust, '⬇️ Einatmen', 'die Rippen heben sich', 'dehnt sich aus', 'Unterdruck');
  await fill(brust, '⬆️ Ausatmen', 'die Rippen senken sich', 'wird wieder kleiner', 'Überdruck');
  await fill(bauch, '⬇️ Einatmen', 'senkt sich ab', 'dehnt sich nach unten aus', 'Unterdruck');
  await fill(bauch, '⬆️ Ausatmen', 'wölbt sich wieder nach oben', 'wird wieder kleiner', 'Überdruck');
  await page.locator('button:has-text("Prüfen ✔")').click();
  await expect(page.locator('text=14 von 14 richtig')).toBeVisible();
  expect(errors).toEqual([]);
});

test('NaWi: Vorlesen (Systemstimme als Rückfall) — Eri, Fragen, Lernkarten, Merk-Tricks', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  // ohne Audio-Manifest gibt es keine MP3s → die Systemstimme springt ein
  await page.route('**/audio/manifest.json', (r) => r.abort());
  // Sprachausgabe nachbauen: gesprochene Sätze landen in window.__spoken.
  await page.addInitScript(() => {
    window.__spoken = [];
    function U(t) { this.text = t; }
    window.SpeechSynthesisUtterance = U;
    const synth = {
      speaking: false, getVoices() { return []; }, cancel() { window.__spoken.push('<cancel>'); },
      speak(u) { window.__spoken.push(u.text); setTimeout(() => { if (u.onend) u.onend(); }, 30); },
    };
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  });
  await openNavi(page, errors);
  await page.locator('button:has-text("Die Reise von Eri")').click();
  await page.locator('button:has-text("Station 1")').click();

  // Eri liest vor: ganzer Absatz, ohne Emoji, satzweise
  await page.locator('button:has-text("🔊 Eri liest vor")').click();
  await expect.poll(() => page.evaluate(() => window.__spoken.filter((s) => s !== '<cancel>').length)).toBeGreaterThan(2);
  let spoken = await page.evaluate(() => window.__spoken.filter((s) => s !== '<cancel>'));
  expect(spoken[0]).toBe('Hallo, ich bin Eri!');
  expect(spoken.join(' ')).toContain('Erythrozyt');
  expect(spoken.join(' ')).not.toMatch(/🔴/);

  // „Eri liest immer vor" → nächster Absatz startet von selbst
  await page.locator('label:has-text("Eri liest immer vor") input').check();
  await page.evaluate(() => { window.__spoken = []; });
  await page.locator('button:has-text("Weiter ▶")').click();
  await expect.poll(() => page.evaluate(() => window.__spoken.join(' '))).toContain('Mein Job');

  // Frage vorlesen
  await page.locator('button:has-text("Weiter — Eri hat eine Frage")').click();
  await page.evaluate(() => { window.__spoken = []; });
  await page.locator('button[aria-label="Vorlesen"]').first().click();
  await expect.poll(() => page.evaluate(() => window.__spoken.filter((s) => s !== '<cancel>').length)).toBeGreaterThan(0);

  // Lernkarten: Vorderseite vorlesen, ohne die Karte umzudrehen
  await page.locator('button:has-text("←")').click();
  await page.locator('button:has-text("←")').click();
  await page.locator('button:has-text("Lernkarten")').first().click();
  await page.locator('button:has-text("Alles gemischt")').click();
  await page.evaluate(() => { window.__spoken = []; });
  await page.locator('[data-card] button[aria-label="Vorlesen"]').first().click();
  await expect.poll(() => page.evaluate(() => window.__spoken.filter((s) => s !== '<cancel>').length)).toBeGreaterThan(0);
  await expect(page.locator('button:has-text("Umdrehen 🔄")')).toBeVisible();

  // Merk-Tricks
  await page.locator('button:has-text("←")').click();
  await page.locator('button:has-text("Merk-Tricks")').first().click();
  await page.evaluate(() => { window.__spoken = []; });
  await page.locator('button[aria-label="Vorlesen"]').first().click();
  await expect.poll(() => page.evaluate(() => window.__spoken.filter((s) => s !== '<cancel>').length)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('NaWi: Vorlesen spielt die vorab erzeugten MP3s ab', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await page.addInitScript(() => {
    window.__played = [];
    window.__spoken = [];
    window.Audio = function (url) {
      const a = { url, pause() {}, play() { window.__played.push(url); setTimeout(() => a.onended && a.onended(), 30); return Promise.resolve(); } };
      return a;
    };
    function U(t) { this.text = t; }
    window.SpeechSynthesisUtterance = U;
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      speaking: false, getVoices() { return []; }, cancel() {},
      speak(u) { window.__spoken.push(u.text); setTimeout(() => u.onend && u.onend(), 30); },
    } });
  });
  await openNavi(page, errors);
  await page.locator('button:has-text("Die Reise von Eri")').click();
  await page.locator('button:has-text("Station 1")').click();
  await page.locator('button:has-text("🔊 Eri liest vor")').click();
  await expect.poll(() => page.evaluate(() => window.__played.length)).toBeGreaterThan(2);
  const played = await page.evaluate(() => window.__played);
  expect(played[0]).toMatch(/^audio\/de\/[0-9a-f]{14}\.mp3$/);
  // jede abgespielte Datei muss es wirklich geben
  for (const u of played.slice(0, 3)) {
    const res = await page.request.get('/' + u);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('audio/mpeg');
  }
  // Absatz 1 ist vollständig vertont: nichts davon fällt auf die Systemstimme zurück
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__spoken)).toEqual([]);
  expect(errors).toEqual([]);
});

test('NaWi: Auswahlfrage wird nach 2× richtig zur Schreib-Frage', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  // l1 und l2 schon zweimal richtig, l5 (Stimmt/Stimmt nicht) und andere nicht
  await withProgress(page, progress({ q: { l1: { ok: 2, bad: 0, last: 1 }, l2: { ok: 1, bad: 0, last: 1 } } }));
  await openNavi(page, errors);
  await page.locator('button:has-text("Die Reise von Eri")').click();
  await page.locator('button:has-text("Station 1")').click();
  await page.locator('button:has-text("Weiter ▶")').click();
  await page.locator('button:has-text("Weiter — Eri hat eine Frage")').click();

  // l1: Stickstoff → jetzt zum Eintippen, keine Antwort-Buttons
  await expect(page.locator('text=Welches Gas macht den größten Teil der Luft aus?')).toBeVisible();
  await expect(page.locator('text=Das kannst du schon! Schreib die Antwort')).toBeVisible();
  await expect(page.locator('button:has-text("Kohlenstoffdioxid")')).toHaveCount(0);
  const input = page.locator('input[placeholder="Antwort eintippen"]');
  await input.fill('Stikstoff'); // Tippfehler wird toleriert
  await page.locator('button:has-text("Prüfen ✔")').click();
  await expect(page.locator('text=Richtig! (Achte auf die Schreibweise)')).toBeVisible();
  await expect(page.locator('b:has-text("Stickstoff")')).toBeVisible();
  await page.locator('button:has-text("Weiter ▶")').last().click();

  // l5 ist tf → unverändert
  await expect(page.locator('button:has-text("👍 Stimmt")')).toBeVisible();
  await page.locator('button:has-text("👎 Stimmt nicht")').click();
  await page.locator('button:has-text("Weiter ▶")').last().click();

  // l2 war erst 1× richtig → noch Auswahl
  await expect(page.locator('text=Wie viel Sauerstoff steckt in der eingeatmeten Luft?')).toBeVisible();
  await expect(page.locator('button:has-text("rund 21 %")')).toBeVisible();
  await expect(input).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('NaWi: Schreib-Frage mit falscher Antwort zeigt die richtige', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await withProgress(page, progress({ q: { l2: { ok: 3, bad: 0, last: 1 } } }));
  await openNavi(page, errors);
  await page.locator('button:has-text("Die Reise von Eri")').click();
  await page.locator('button:has-text("Station 1")').click();
  await page.locator('button:has-text("Weiter ▶")').click();
  await page.locator('button:has-text("Weiter — Eri hat eine Frage")').click();
  // erste Frage (l1) noch Auswahl, dann tf, dann l2 als Schreib-Frage
  await page.locator('button[style*="text-align: left"][style*="border-radius: 10px"]').first().click();
  await page.locator('button:has-text("Weiter ▶")').last().click();
  await page.locator('button:has-text("👍 Stimmt")').click();
  await page.locator('button:has-text("Weiter ▶")').last().click();
  const input = page.locator('input[placeholder="Antwort eintippen"]');
  await input.fill('rund 4 %'); // Zahl ist falsch, auch wenn es „fast“ passt
  await page.locator('button:has-text("Prüfen ✔")').click();
  await expect(page.locator('text=Nicht ganz.')).toBeVisible();
  await expect(page.locator('b:has-text("21 %")')).toBeVisible();
  expect(errors).toEqual([]);
});

test('NaWi: Abläufe in Bewegung — alle Animationen, Bauch-/Brustatmung umschalten', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await withProgress(page, progress({}));
  await openNavi(page, errors);
  await page.locator('button:has-text("Abläufe in Bewegung")').click();
  for (const id of ['atmung', 'gas', 'herz', 'kreislauf']) {
    await page.locator('[data-anim="' + id + '"]').click();
    const step = page.locator('[data-anim-step]');
    await expect(step).toBeVisible();
    // läuft die Animation? Nach einer Weile steht ein anderer Schritt da.
    const first = await step.getAttribute('data-anim-step');
    await expect.poll(() => step.getAttribute('data-anim-step'), { timeout: 12000 }).not.toBe(first);
    if (id === 'atmung') {
      await expect(page.locator('text=Zwerchfell zieht sich zusammen, senkt sich ab').first()).toBeVisible();
      await page.locator('[data-breath-mode="brust"]').click();
      await expect(page.locator('text=Die Zwischenrippenmuskeln ziehen sich zusammen.').first()).toBeVisible();
    }
    await page.locator('button:has-text("←")').click();
  }
  expect(errors).toEqual([]);
});

test('NaWi: Fachbegriffe-Lexikon — Liste, Suche, Themenfilter', async ({ page }) => {
  const errors = [];
  await blockWrites(page);
  await withProgress(page, progress());
  await openNavi(page, errors);
  await page.locator('button:has-text("Fachbegriffe-Lexikon")').click();
  await expect(page.locator('text=📚 Fachbegriffe')).toBeVisible();
  const all = await page.locator('[data-lex-term]').count();
  expect(all).toBeGreaterThan(40);
  // jeder Eintrag hat beide Erklärungen
  expect(await page.locator('text=Was ist das?').count()).toBe(all);
  expect(await page.locator('text=Was macht es?').count()).toBe(all);
  // Suche (mit Umlaut-Toleranz): „zwerchfell“ → Zwerchfell zuerst
  await page.locator('[data-lex-search]').fill('zwerchfell');
  await expect(page.locator('[data-lex-term]').first()).toHaveAttribute('data-lex-term', 'Zwerchfell');
  await page.locator('[data-lex-search]').fill('Hamoglobin-gibts-nicht');
  await expect(page.locator('text=Nichts gefunden')).toBeVisible();
  await page.locator('[data-lex-search]').fill('');
  // Themenfilter Herz
  await page.locator('[data-lex-topic="herz"]').click();
  await expect(page.locator('[data-lex-term="Segelklappen"]')).toBeVisible();
  await expect(page.locator('[data-lex-term="Zwerchfell"]')).toHaveCount(0);
  await page.screenshot({ path: '/tmp/navi-lexikon.png' });
  expect(errors).toEqual([]);
});
