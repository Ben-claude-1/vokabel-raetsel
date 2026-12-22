#!/usr/bin/env node
// Wortschatz und Verständnis-Aufgaben für das Roblox-Lernhaus (Projekt Spielentwicklung).
//
// Regel: Jedes Inhaltswort in einer Aufgabe ist bei Emma schon drangekommen. Als
// „drangekommen" zählt, was in ihrem Leiterspiel-Stand (ls_progress) oder in ihren
// Antwort-Ereignissen (word_events) steht. Englisch zusätzlich: der Klasse-5-Buchwortschatz
// (Kapitel mit grade=5), den sie in der Schule schon hatte — markiert mit quelle:'klasse5'.
// Artikel und Hilfswörter (the, is, el, la, está …) zählen nicht als Vokabeln.
//
// Ausgabe (git-ignoriert, das Repo ist öffentlich): export/roblox/wortschatz-<lang>.json
//
//   node scripts/roblox/export-wortschatz.mjs            Emma, en + es
//   node scripts/roblox/export-wortschatz.mjs --print    zusätzlich alle Sätze ausgeben
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, '../../export/roblox');
const PG = 'http://127.0.0.1:8766';
const PLAYER = 'Emma';
const PRINT = process.argv.includes('--print');

function jwt() {
  const secret = fs.readFileSync(path.join(os.homedir(), '.local/etc/vokabel/jwt_secret'), 'utf8').trim();
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const body = b({ alg: 'HS256', typ: 'JWT' }) + '.' + b({ role: 'service_role', iat: now, exp: now + 3600 });
  return body + '.' + crypto.createHmac('sha256', secret).update(body).digest('base64url');
}
const H = { Authorization: 'Bearer ' + jwt() };
async function pg(q) {
  const out = [];
  for (let off = 0; ; off += 1000) {
    const r = await fetch(`${PG}/${q}&limit=1000&offset=${off}`, { headers: H });
    if (!r.ok) throw new Error('PostgREST ' + r.status + ' ' + (await r.text()));
    const j = await r.json(); out.push(...j);
    if (j.length < 1000) return out;
  }
}
const parse = (d) => (typeof d === 'string' ? JSON.parse(d) : d) || {};
// Schlüssel wie in der App: Kleinschrift, ohne "to ", ohne Klammerzusatz, ohne Pluralangabe.
const key = (w) => String(w || '').toLowerCase().replace(/^to /, '').replace(/\s*\(.*?\)/g, '')
  .replace(/,.*$/, '').replace(/\s+/g, ' ').trim();

// ---------- Was Emma schon hatte ----------
const [player] = await pg(`players?name=eq.${PLAYER}&select=id`);
if (!player) throw new Error('Spieler nicht gefunden: ' + PLAYER);
const runs = await pg('ls_runs?select=id,language');
const runLang = Object.fromEntries(runs.map((r) => [r.id, r.language]));
const chapters = await pg('chapters?select=id,grade,language,words');
const progress = await pg(`ls_progress?player_id=eq.${player.id}&select=run_id,data`);
const events = await pg(`word_events?player_id=eq.${player.id}&select=word,clue,correct,run_id,created_at`);

// known[lang][key] = {word, clue, quelle, topf, zuletzt, richtig, falsch}
const known = { en: {}, es: {} };
function note(lang, word, clue, extra) {
  if (!known[lang]) return;
  const k = key(word); if (!k) return;
  const e = known[lang][k] || (known[lang][k] = { word, clue: clue || '', quelle: 'app', topf: 0, zuletzt: null, richtig: 0, falsch: 0 });
  Object.assign(e, extra || {});
}
// Sprache eines Worts ohne Lauf: über die Kapitel nachschlagen.
const chapterLang = {};
for (const c of chapters) for (const w of c.words || []) if (c.language) chapterLang[key(w.word)] ||= c.language;

for (const row of progress) {
  const d = parse(row.data); const lang = runLang[row.run_id];
  for (const [pot, arr] of Object.entries(d.pots || {})) for (const w of arr || []) {
    const l = lang || chapterLang[key(w.word)];
    note(l, w.word, w.clue);
    const e = known[l] && known[l][key(w.word)];
    if (e) e.topf = Math.max(e.topf, +pot);
  }
}
for (const ev of events) {
  const l = runLang[ev.run_id] || chapterLang[key(ev.word)];
  note(l, ev.word, ev.clue);
  const e = known[l] && known[l][key(ev.word)];
  if (!e) continue;
  if (ev.correct) e.richtig++; else e.falsch++;
  if (!e.zuletzt || ev.created_at > e.zuletzt) e.zuletzt = ev.created_at;
}
// Englisch Klasse 5 (Schulbuch des Vorjahres)
for (const c of chapters) if (c.grade === 5 && (c.language || 'en') === 'en')
  for (const w of c.words || []) if (!known.en[key(w.word)]) note('en', w.word, w.clue, { quelle: 'klasse5' });

const has = (lang, k) => !!known[lang][key(k)];

// ---------- Zimmer-Lexikon ----------
// de: [Artikel Nom, Dativ, Akkusativ, Nomen] — für die deutsche Übersetzung der Aufgabe.
const DE = {
  m: ['der', 'dem', 'den'], f: ['die', 'der', 'die'], n: ['das', 'dem', 'das'],
};
// Gegenstände, die man tragen kann
const OBJECTS = [
  { id: 'book',     en: 'book',     es: 'el libro',     de: ['n', 'Buch'] },
  { id: 'notebook', en: 'exercise book', es: 'el cuaderno', de: ['n', 'Heft'] },
  { id: 'pencil',   en: 'pencil',   es: 'el lápiz',     de: ['m', 'Stift'] },
  { id: 'bag',      en: 'bag',      es: null,           de: ['f', 'Tasche'] },
  { id: 'box',      en: 'box',      es: null,           de: ['f', 'Kiste'] },
  { id: 'plant',    en: 'plant',    es: 'la planta',    de: ['f', 'Pflanze'] },
  { id: 'lamp',     en: 'lamp',     es: 'la lámpara',   de: ['f', 'Lampe'] },
  { id: 'pillow',   en: 'pillow',   es: 'la almohada',  de: ['n', 'Kissen'] },
  { id: 'laptop',   en: 'laptop',   es: 'el portátil',  de: ['m', 'Laptop'] },
  { id: 'ball',     en: 'ball',     es: null,           de: ['m', 'Ball'] },
];
// Möbel = Zielorte. open: lässt sich öffnen (Schrank, Tür) → „in"-Aufgaben + Rätsel
const PLACES = [
  { id: 'table',    en: 'table',    es: 'la mesa',        de: ['m', 'Tisch'] },
  { id: 'desk',     en: 'desk',     es: 'el escritorio',  de: ['m', 'Schreibtisch'] },
  { id: 'shelf',    en: 'shelf',    es: 'la estantería',  de: ['n', 'Regal'] },
  { id: 'bed',      en: 'bed',      es: 'la cama',        de: ['n', 'Bett'] },
  { id: 'chair',    en: 'chair',    es: 'la silla',       de: ['m', 'Stuhl'] },
  { id: 'sofa',     en: 'sofa',     es: 'el sofá',        de: ['n', 'Sofa'] },
  { id: 'armchair', en: 'armchair', es: 'el sillón',      de: ['m', 'Sessel'] },
  { id: 'wardrobe', en: 'wardrobe', es: 'el armario',     de: ['m', 'Schrank'], open: true },
  { id: 'cupboard', en: 'cupboard', es: null,             de: ['m', 'Schrank'], open: true },
  { id: 'nightstand', en: null,     es: 'la mesa de noche', de: ['m', 'Nachttisch'] },
  { id: 'window',   en: 'window',   es: 'la ventana',     de: ['n', 'Fenster'], open: true, noPut: true },
  { id: 'door',     en: 'door',     es: 'la puerta',      de: ['f', 'Tür'], open: true, noPut: true },
];
// Ortsangaben. surface: nur bei Möbeln mit Fläche; inside: nur bei öffnbaren
const PREPS = [
  { id: 'on',     en: 'on',          es: 'encima de',  de: 'auf',   surface: true },
  { id: 'under',  en: 'under',       es: 'debajo de',  de: 'unter' },
  { id: 'next',   en: 'next to',     es: 'al lado de', de: 'neben' },
  { id: 'behind', en: 'behind',      es: 'detrás de',  de: 'hinter' },
  { id: 'front',  en: 'in front of', es: 'delante de', de: 'vor' },
  { id: 'in',     en: 'in',          es: 'en',         de: 'in',    inside: true },
];
const SURFACE = new Set(['table', 'desk', 'shelf', 'bed', 'chair', 'sofa', 'armchair', 'nightstand']);

const deNP = (g, n, kasus) => DE[g][kasus] + ' ' + n;   // kasus 0 Nom, 1 Dat, 2 Akk
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// Spanisch: de + el → del, a + el → al
function esLoc(prep, place) {
  const np = place.es;
  if (prep.es === 'en') return 'en ' + np;
  if (np.startsWith('el ')) return prep.es.replace(/ de$/, ' del') + ' ' + np.slice(3);
  return prep.es + ' ' + np;
}

function fits(o, p, pr) {
  if (p.noPut) return false;
  if (pr.surface && !SURFACE.has(p.id)) return false;
  if (pr.inside && !p.open) return false;
  if (pr.id === 'in' && o.id === 'lamp') return false;
  if (o.id === p.id) return false;
  return true;
}

function build(lang) {
  const tasks = [];
  const usable = (x) => x[lang] && has(lang, x[lang]);
  const objs = OBJECTS.filter(usable), places = PLACES.filter(usable), preps = PREPS.filter(usable);
  const verb = (v) => has(lang, v);

  for (const o of objs) for (const p of places) for (const pr of preps) {
    if (!fits(o, p, pr)) continue;
    const [og, on] = o.de, [pg_, pn] = p.de;
    const ziel = { objekt: o.id, ort: p.id, lage: pr.id };
    if (lang === 'en') {
      // Anweisung: Put the book on the shelf.
      if (verb('put')) tasks.push({ typ: 'aufraeumen', satz: `Put the ${o.en} ${pr.en} the ${p.en}.`,
        de: `Leg ${deNP(og, on, 2)} ${pr.de} ${deNP(pg_, pn, 2)}.`, ziel,
        woerter: ['put', o.en, pr.en, p.en] });
      // Suchen: The book is under the bed.
      tasks.push({ typ: 'suchen', satz: `The ${o.en} is ${pr.en} the ${p.en}.`,
        de: `${cap(deNP(og, on, 0))} ist ${pr.de} ${deNP(pg_, pn, 1)}.`, ziel,
        woerter: [o.en, pr.en, p.en] });
    } else {
      // Spanisch: „poner" kam noch nicht dran → Lagebeschreibung, Emma stellt es dorthin.
      tasks.push({ typ: 'aufraeumen', satz: `${cap(o.es)} está ${esLoc(pr, p)}.`,
        de: `${cap(deNP(og, on, 0))} gehört ${pr.de} ${deNP(pg_, pn, 2)}.`, ziel,
        woerter: [o.es, pr.es, p.es] });
      if (verb('buscar algo')) tasks.push({ typ: 'suchen', satz: `Busca ${o.es}. Está ${esLoc(pr, p)}.`,
        de: `Such ${deNP(og, on, 2)}. ${og === 'm' ? 'Er' : og === 'f' ? 'Sie' : 'Es'} ist ${pr.de} ${deNP(pg_, pn, 1)}.`, ziel,
        woerter: ['buscar algo', o.es, pr.es, p.es] });
    }
  }
  // Öffnen (Schrank/Tür/Fenster) — Baustein für Rätsel: „Open the wardrobe. The key is in it."
  for (const p of places.filter((x) => x.open)) {
    const [g, n] = p.de;
    if (lang === 'en' && verb('open')) tasks.push({ typ: 'oeffnen', satz: `Open the ${p.en}.`,
      de: `Öffne ${deNP(g, n, 2)}.`, ziel: { ort: p.id }, woerter: ['open', p.en] });
    if (lang === 'en' && verb('close')) tasks.push({ typ: 'schliessen', satz: `Close the ${p.en}.`,
      de: `Schließ ${deNP(g, n, 2)}.`, ziel: { ort: p.id }, woerter: ['close', p.en] });
    if (lang === 'es' && verb('abrir algo')) tasks.push({ typ: 'oeffnen', satz: `Abre ${p.es}.`,
      de: `Öffne ${deNP(g, n, 2)}.`, ziel: { ort: p.id }, woerter: ['abrir algo', p.es] });
  }
  // Deutsch: in dem → im, in das → ins
  for (const t of tasks) t.de = t.de.replace(/\bin dem\b/g, 'im').replace(/\bin das\b/g, 'ins');
  // Satzbausteine für das Klötzchen-Spiel: Wörter in die richtige Reihenfolge
  for (const t of tasks) t.bausteine = t.satz.replace(/[.]/g, '').split(' ');
  // Kontrolle: jedes Inhaltswort muss bekannt sein
  for (const t of tasks) for (const w of t.woerter) if (!has(lang, w)) throw new Error(`unbekanntes Wort in Aufgabe: ${w} (${t.satz})`);
  return { objs: objs.map((x) => x.id), places: places.map((x) => x.id), preps: preps.map((x) => x.id), tasks };
}

// Einzelwörter für Buchstaben-Klötze und Tresor-Drehrad: nur Buchstaben, 3–10 Zeichen
function letterWords(lang) {
  return Object.values(known[lang])
    .map((e) => ({ wort: e.word.replace(/\s*\(.*?\)/g, '').replace(/^to /, '').replace(/,.*$/, '').trim(), hinweis: e.clue.replace(/[🐔🍔🐱📢🔀]\s*/gu, '').trim(), topf: e.topf, quelle: e.quelle, zuletzt: e.zuletzt }))
    .filter((e) => /^[\p{L}]{3,10}$/u.test(e.wort.replace(/^(el|la|los|las) /, '')) && e.hinweis)
    .map((e) => ({ ...e, wort: e.wort.replace(/^(el|la|los|las) /, ''), artikel: (e.wort.match(/^(el|la|los|las) /) || [, ''])[1] || null }));
}

fs.mkdirSync(OUT, { recursive: true });
const stand = new Date().toISOString();
for (const lang of ['en', 'es']) {
  const b = build(lang);
  const out = {
    stand, spieler: PLAYER, sprache: lang,
    hinweis: 'Alle Inhaltswörter sind bei Emma schon drangekommen. topf 6 = gelernt; zuletzt = letzte Abfrage in der Lernapp. Wörter mit hohem Topf und altem „zuletzt" bevorzugen (Wiederholung).',
    zimmer: { gegenstaende: b.objs, moebel: b.places, lagen: b.preps },
    aufgaben: b.tasks,
    buchstabenwoerter: letterWords(lang),
  };
  const f = path.join(OUT, `wortschatz-${lang}.json`);
  fs.writeFileSync(f, JSON.stringify(out, null, 1));
  console.log(`${lang}: ${b.tasks.length} Aufgaben, ${out.buchstabenwoerter.length} Buchstabenwörter, Gegenstände ${b.objs.join(',')} | Möbel ${b.places.join(',')} | Lagen ${b.preps.join(',')} → ${path.relative(process.cwd(), f)}`);
  if (PRINT) for (const t of b.tasks) console.log('  ', t.typ.padEnd(10), t.satz, ' — ', t.de);
}
