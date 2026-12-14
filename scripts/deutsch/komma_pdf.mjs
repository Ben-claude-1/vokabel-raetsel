// Druck-PDF „Kommaregeln – Übungsblätter“ aus denselben Daten wie die App
// (src/core/deutsch-komma.js): Merkblatt, Aufgaben ohne Lösung, Lösungen am Ende.
//
//   node scripts/deutsch/komma_pdf.mjs [ziel.pdf]
//
// Ohne Ziel landet das PDF in de-fotos/ (nicht im Repo).
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.resolve(process.argv[2] || path.join(root, 'de-fotos', 'Kommaregeln-Uebungsblaetter.pdf'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'komma-pdf-'));

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
await build({ entryPoints: [path.join(root, 'src/core/deutsch-komma.js')], bundle: true, format: 'esm', platform: 'node', outfile: path.join(tmp, 'dk.mjs'), logLevel: 'warning' });
const K = await import(pathToFileURL(path.join(tmp, 'dk.mjs')).href);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Satz ohne Lösung: Wörter mit etwas Abstand, damit Platz fürs Komma bleibt.
function sentence(src, withSolution) {
  return K.parseSentence(src).map((x) => {
    let w = esc(x.w);
    if (x.it) w = '<i>' + w + '</i>';
    if (x.sol === 'fixed') w += ',';
    if (withSolution && x.sol === 'req') w += '<b class="c">,</b>';
    if (withSolution && x.sol === 'opt') w += '<b class="o">(,)</b>';
    return w;
  }).join(withSolution ? ' ' : '&ensp;');
}
const lines = (n) => Array.from({ length: n }, () => '<div class="line"></div>').join('');
function header(title, page) {
  return `<div class="head"><span>Deutsch · Kommata</span><span>${esc(title)}</span><span>Name: ____________________</span></div>
  <div class="src">nach Arbeitsblatt S. ${esc(page)}</div>`;
}

let html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 16mm 16mm 14mm; }
body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; color: #111; font-size: 12.5pt; }
.page { page-break-after: always; }
.page:last-child { page-break-after: auto; }
h1 { font-size: 20pt; margin: 0 0 4mm; }
h2 { font-size: 15pt; margin: 0 0 3mm; }
.head { display: flex; justify-content: space-between; font-size: 10pt; color: #555; border-bottom: 1px solid #999; padding-bottom: 2mm; margin-bottom: 1mm; }
.src { font-size: 8.5pt; color: #888; text-align: right; margin-bottom: 5mm; }
.task { font-weight: bold; margin: 2mm 0 4mm; }
ol { padding-left: 8mm; margin: 0; }
ol li { line-height: 1.9; margin-bottom: 0.6mm; padding-left: 1mm; }
ol.solved li { line-height: 1.45; margin-bottom: 1.5mm; font-size: 10.5pt; }
.line { border-bottom: 1px solid #999; height: 10mm; }
.rule { border: 1px solid #bbb; border-radius: 3mm; padding: 3mm 4mm; margin-bottom: 4mm; break-inside: avoid; }
.rule h3 { margin: 0 0 1.5mm; font-size: 12.5pt; }
.box { background: #fff4c2; padding: 2mm 3mm; border-radius: 2mm; font-weight: bold; font-size: 11pt; }
.rule p { margin: 1.5mm 0; font-size: 10.5pt; }
.ex { font-size: 10.5pt; margin: 0.6mm 0 0.6mm 3mm; }
b.c { color: #c00; } b.o { color: #888; font-weight: normal; }
.note { font-size: 9.5pt; color: #555; }
</style></head><body>`;

// 1) Merkblatt
html += `<div class="page"><h1>Kommaregeln – Merkblatt</h1>
<p class="note">Die Regeln aus den Arbeitsblättern „Kommata“ (S. 10–18) in Kurzform. <b class="c">,</b> = Komma muss stehen · <b class="o">(,)</b> = Komma darf stehen.</p>`;
for (const r of K.K_RULES) {
  html += `<div class="rule"><h3>${r.n}. ${esc(r.title)} <span class="note">(${esc(r.page)})</span></h3>
  <div class="box">${esc(r.box)}</div><p>${esc(r.text)}</p>
  ${r.ex.map((e) => `<div class="ex">• ${esc(e).replace(/\(,\)/g, '<b class="o">(,)</b>').replace(/,(?!\))/g, '<b class="c">,</b>')}</div>`).join('')}</div>`;
}
html += `</div>`;

// 2) Aufgaben ohne Lösung
for (const s of K.K_SHEETS) {
  const items = s.items;
  const chunks = s.id === 's19' ? [[0, 13], [13, items.length]] : [[0, items.length]];
  chunks.forEach(([a, b], ci) => {
    html += `<div class="page">${header(s.title + (chunks.length > 1 ? ` (${ci + 1}/2)` : ''), s.page)}
    <h2>${esc(s.title)}</h2><div class="task">${esc(s.task)}</div>
    <ol start="${a + 1}">${items.slice(a, b).map((t) => `<li>${sentence(t, false)}</li>`).join('')}</ol>`;
    if (s.write && ci === chunks.length - 1) html += `<div class="task" style="margin-top:6mm">Bilde drei Sätze, in denen du die eben gelernte Kommaregel anwendest.</div>${lines(s.write)}`;
    html += `</div>`;
  });
}
html += `<div class="page">${header('Eigene Sätze', '20')}
<h2>Eigene Sätze</h2><div class="task">Bilde fünf Sätze, in denen du eine der eben gelernten Kommaregeln anwendest. Schreibe jeweils auf, welche Regel du angewandt hast.</div>
${[1, 2, 3, 4, 5].map((n) => `<div style="margin-top:5mm">${n}.</div>${lines(2)}<div class="note" style="margin-top:2mm">Regel: ______________________________________________</div>`).join('')}</div>`;

// 3) Lösungen
html += `<div class="page"><h1>Lösungen</h1><p class="note">Zum Abtrennen. <b class="c">,</b> = Komma muss stehen · <b class="o">(,)</b> = Komma darf stehen (beides richtig). Sätze ohne rotes Komma brauchen keins.</p>`;
for (const s of K.K_SHEETS) {
  html += `<h3 style="margin:4mm 0 1.5mm;font-size:11.5pt">S. ${esc(s.page)} · ${esc(s.title)}</h3><ol class="solved">${s.items.map((t) => `<li>${sentence(t, true)}</li>`).join('')}</ol>`;
}
html += `</div></body></html>`;

const htmlPath = path.join(tmp, 'komma.html');
fs.writeFileSync(htmlPath, html);
fs.mkdirSync(path.dirname(out), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
await page.goto(pathToFileURL(htmlPath).href);
await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true });
await browser.close();
fs.rmSync(tmp, { recursive: true, force: true });
console.log(out);
