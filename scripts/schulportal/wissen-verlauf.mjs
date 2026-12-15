// Holt den Unterrichtsverlauf (Kursmappe: Datum, Thema, Hausaufgabe) aller Kurse
// aus dem Schulportal und schreibt ihn je Fach nach wissen/<fach>/verlauf-schulportal.md.
// wissen/ ist git-ignoriert (private Schuldaten) – das Skript selbst enthält keine Daten.
//
// Aufruf (braucht Keychain → außerhalb der Sandbox):
//   node scripts/schulportal/wissen-verlauf.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withPortal, listCourses, courseHistory } from './portal.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'wissen');

// Kursname → Ordner. Erste passende Regel gewinnt; nicht passende Kurse landen in "sonstige".
const MAP = [
  [/relig/i, 'religion'], [/mathe/i, 'mathe'], [/geschicht/i, 'geschichte'],
  [/nawi|natur|bio/i, 'nawi'], [/musik/i, 'musik'], [/deutsch/i, 'deutsch'],
  [/englisch/i, 'englisch'], [/spanisch/i, 'spanisch'], [/kunst/i, 'kunst'],
  [/sport/i, 'sport'], [/digital/i, 'digitale-welt'],
];
const folderFor = name => (MAP.find(([re]) => re.test(name)) || [null, 'sonstige'])[1];
const md = s => String(s || '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();

const today = new Date().toISOString().slice(0, 10);
const res = await withPortal(async t => {
  const out = [];
  for (const c of await listCourses(t)) out.push({ ...c, history: await courseHistory(t, c.id) });
  return out;
});

const byFolder = {};
for (const c of res) (byFolder[folderFor(c.name)] ||= []).push(c);
for (const [folder, courses] of Object.entries(byFolder)) {
  let txt = `# Unterrichtsverlauf aus dem Schulportal\n\n_Automatisch erzeugt am ${today} von scripts/schulportal/wissen-verlauf.mjs – nicht von Hand bearbeiten._\n`;
  for (const c of courses) {
    txt += `\n## ${md(c.name)} (Kurs ${c.id})\n\n| Datum | Thema | Hausaufgabe / Material |\n|---|---|---|\n`;
    const rows = [...c.history].sort((a, b) => a.date.split('.').reverse().join('').localeCompare(b.date.split('.').reverse().join('')));
    for (const h of rows) txt += `| ${h.date} | ${md(h.topic)} | ${md(h.homework)} |\n`;
    if (!rows.length) txt += '| – | (keine Einträge) | |\n';
  }
  mkdirSync(join(ROOT, folder), { recursive: true });
  writeFileSync(join(ROOT, folder, 'verlauf-schulportal.md'), txt);
  console.log(`${folder}: ${courses.map(c => `${c.name} (${c.history.length})`).join(', ')}`);
}
