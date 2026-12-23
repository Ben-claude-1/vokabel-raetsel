#!/usr/bin/env node
// Buchwortschatz für das Roblox-Urlaubsspiel „Isla de las Palabras“.
//
// Liefert ALLE Wörter aus den Schulbuch-Kapiteln (Englisch Kl. 5 + 6, Spanisch Kl. 6) mit
// Kapitelpfad und dem Lernstand der beiden Spielerinnen (Emma, Hannah): gesehen, Topf,
// richtig/falsch, zuletzt. Dazu das Merkmal „beide“ = beide hatten das Wort schon
// (für gemeinsame Missionen) und „fehler“ = Wörter, die oft falsch waren (Wiederholung).
//
// Ausgabe (git-ignoriert, das Repo ist öffentlich): export/roblox/buchwortschatz-<lang>.json
//
//   node scripts/roblox/export-buchwortschatz.mjs
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, '../../export/roblox');
const PG = 'http://127.0.0.1:8766';
const PLAYERS = ['Emma', 'Hannah'];
const BOOK = { en: [5, 6], es: [6] };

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
const cleanClue = (c) => String(c || '').replace(/[🐔🍔🐱📢🔀]\s*/gu, '').trim();

// ---------- Kapitel mit geerbter Sprache/Klasse und Pfad ----------
const chapters = await pg('chapters?select=id,title,grade,language,parent_id,words');
const byId = Object.fromEntries(chapters.map((c) => [c.id, c]));
function inherit(c, f) { for (let x = c; x; x = byId[x.parent_id]) if (x[f] != null) return x[f]; return null; }
function pathOf(c) { const p = []; for (let x = c; x; x = byId[x.parent_id]) p.unshift(x.title); return p; }

// book[lang][key] = {wort, deutsch, kapitel:[pfad…], klasse}
const book = { en: {}, es: {} };
for (const c of chapters) {
  const lang = inherit(c, 'language'); const grade = inherit(c, 'grade');
  if (!book[lang] || !BOOK[lang].includes(grade)) continue;
  for (const w of c.words || []) {
    const k = key(w.word); if (!k) continue;
    const e = book[lang][k] || (book[lang][k] = { wort: w.word, deutsch: cleanClue(w.clue), klasse: grade, kapitel: [] });
    const p = pathOf(c).join(' › ');
    if (!e.kapitel.includes(p)) e.kapitel.push(p);
    e.klasse = Math.min(e.klasse, grade);
  }
}
const chapterLang = {};
for (const lang of Object.keys(book)) for (const k of Object.keys(book[lang])) chapterLang[k] ||= lang;

// ---------- Lernstand je Spielerin ----------
const runs = await pg('ls_runs?select=id,language');
const runLang = Object.fromEntries(runs.map((r) => [r.id, r.language]));
const stand = {};   // stand[name][lang][key] = {topf, richtig, falsch, zuletzt}
for (const name of PLAYERS) {
  const [p] = await pg(`players?name=eq.${name}&select=id`);
  if (!p) throw new Error('Spieler nicht gefunden: ' + name);
  const s = stand[name] = { en: {}, es: {} };
  const get = (l, k) => s[l] && (s[l][k] ||= { topf: 0, richtig: 0, falsch: 0, zuletzt: null });
  for (const row of await pg(`ls_progress?player_id=eq.${p.id}&select=run_id,data`)) {
    const d = parse(row.data);
    for (const [pot, arr] of Object.entries(d.pots || {})) for (const w of arr || []) {
      const k = key(w.word); const e = get(runLang[row.run_id] || chapterLang[k], k);
      if (e) e.topf = Math.max(e.topf, +pot);
    }
  }
  for (const ev of await pg(`word_events?player_id=eq.${p.id}&select=word,correct,run_id,created_at`)) {
    const k = key(ev.word); const e = get(runLang[ev.run_id] || chapterLang[k], k);
    if (!e) continue;
    if (ev.correct) e.richtig++; else e.falsch++;
    if (!e.zuletzt || ev.created_at > e.zuletzt) e.zuletzt = ev.created_at;
  }
}

// ---------- Ausgabe ----------
fs.mkdirSync(OUT, { recursive: true });
const jetzt = new Date().toISOString();
for (const lang of ['en', 'es']) {
  const woerter = Object.entries(book[lang]).map(([k, e]) => {
    const sp = {};
    for (const name of PLAYERS) {
      const x = stand[name][lang][k];
      sp[name.toLowerCase()] = x ? { ...x, gesehen: true } : { gesehen: false };
    }
    const beide = PLAYERS.every((n) => sp[n.toLowerCase()].gesehen);
    const fehler = PLAYERS.filter((n) => { const x = sp[n.toLowerCase()]; return x.gesehen && x.falsch >= 2 && x.falsch >= x.richtig / 2; }).map((n) => n.toLowerCase());
    return { key: k, ...e, ...sp, beide, fehler };
  }).sort((a, b) => a.kapitel[0].localeCompare(b.kapitel[0]) || a.key.localeCompare(b.key));
  const n = (f) => woerter.filter(f).length;
  const info = {
    woerter: woerter.length,
    emma_gesehen: n((w) => w.emma.gesehen), hannah_gesehen: n((w) => w.hannah.gesehen), beide: n((w) => w.beide),
    fehler_emma: n((w) => w.fehler.includes('emma')), fehler_hannah: n((w) => w.fehler.includes('hannah')),
  };
  const kapitel = [...new Set(woerter.flatMap((w) => w.kapitel))].sort();
  const out = {
    stand: jetzt, sprache: lang, klassen: BOOK[lang], info,
    hinweis: 'Alle Buchwörter dürfen abgefragt werden. „beide“ = beide Kinder hatten das Wort schon (bevorzugt für gemeinsame Missionen). „fehler“ = oft falsch → in späteren Missionen derselben Sprache wiederholen. topf 6 = gelernt.',
    kapitel, woerter,
  };
  const f = path.join(OUT, `buchwortschatz-${lang}.json`);
  fs.writeFileSync(f, JSON.stringify(out, null, 1));
  console.log(lang, JSON.stringify(info), kapitel.length, 'Kapitel →', path.relative(process.cwd(), f));
}
