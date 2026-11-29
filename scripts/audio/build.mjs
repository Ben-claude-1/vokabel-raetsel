// Erzeugt die vorab gesprochenen Audiodateien (audio/de/<key>.mp3 + audio/manifest.json).
//
//   node scripts/audio/build.mjs            # fehlende Dateien erzeugen
//   node scripts/audio/build.mjs --list     # nur zeigen, was es gäbe / fehlt
//
// Quelle der Texte: alles, was die App per speakLong() vorliest (NaWi: Eris
// Geschichte, Fragen + Erklärungen, Lernkarten, Merk-Tricks). Sätze werden
// exakt wie im Browser zerlegt (readableGerman/splitSentences aus src/core/tts.js).
// Stimme: Microsoft Edge Neural (edge-tts, über `uv run --with edge-tts`).
//
// NEUE Vorlese-Inhalte (neues Fach, Leiterspiel, …): hier in collect() ergänzen
// und das Skript laufen lassen, sonst spricht die App dort die Systemstimme.
import { buildSync } from 'esbuild';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = join(tmpdir(), 'lernapp-audio-entry.mjs');
const entry = join(tmpdir(), 'lernapp-audio-entry-src.js');
writeFileSync(entry, `
export * from ${JSON.stringify(join(root, 'src/core/navi.js'))};
export { readableGerman, splitSentences } from ${JSON.stringify(join(root, 'src/core/tts.js'))};
export { audioKey } from ${JSON.stringify(join(root, 'src/core/audio-key.js'))};
`);
buildSync({ entryPoints: [entry], bundle: true, format: 'esm', outfile: out, logLevel: 'error', platform: 'node' });
// navi.js/config.js lesen localStorage beim Import
globalThis.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
const M = await import('file://' + out + '?t=' + Date.now());

// Stimmen: 'std' = normale Vorlesestimme, 'eri' = Eri (etwas höher).
const VOICES = {
  std: { voice: 'de-DE-KatjaNeural', rate: '-5%', pitch: '+0Hz' },
  eri: { voice: 'de-DE-KatjaNeural', rate: '-5%', pitch: '+15Hz' },
};

function collect() {
  const items = new Map(); // key -> {tag, text}
  function add(tag, raw) {
    for (const part of M.splitSentences(M.readableGerman(raw))) items.set(M.audioKey(tag, part), { tag, text: part });
  }
  // Eris Geschichte (Absatz für Absatz, Eri-Stimme)
  for (const st of M.NAVI_STATIONS) for (const p of st.text) add('eri', p);
  // Fragen: Frage + Auswahl (Möglichkeit 1–n, Optionen einzeln), Erklärung ggf. mit „Richtig ist: …"
  for (const q of M.NAVI_QUESTIONS) {
    add('std', q.q);
    if (q.t === 'mc') q.o.forEach((o, k) => { add('std', 'Möglichkeit ' + (k + 1) + '.'); add('std', o + '.'); });
    if (q.t === 'tf') add('std', 'Stimmt das, oder stimmt das nicht?');
    if (q.t === 'order') { add('std', 'Die Begriffe.'); q.a.forEach((a) => add('std', a + '.')); }
    add('std', q.x);
    if (q.t === 'type') add('std', 'Richtig ist: ' + q.a[0] + '.');
  }
  for (const c of M.NAVI_CARDS) { add('std', c.f); add('std', c.b); }
  for (const t of M.NAVI_TIPS) add('std', t.title + '. ' + t.text);
  return items;
}

const items = collect();
const dir = join(root, 'audio', 'de');
mkdirSync(dir, { recursive: true });
const mp3s = () => new Set(readdirSync(dir).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)));

// Stimme: Bens Stimmklon (XTTS, nur Hochdeutsch) ist die Hauptstimme. Welche Dateien
// schon vom Klon stammen, steht in audio/engine.json; Sätze, die der Klon nicht sauber
// hinbekommt, sprechen weiter die Edge-Stimme (VOICES oben) als Rückfall.
// --edge-only: alles nur mit Edge (alter Stand, falls der Klon-Rechner fehlt).
const edgeOnly = process.argv.includes('--edge-only');
const enginePath = join(root, 'audio', 'engine.json');
const engine = existsSync(enginePath) ? JSON.parse(readFileSync(enginePath, 'utf8')) : { xtts: [], failed: [] };
const xtts = new Set(engine.xtts);
const KLON_PY = join(process.env.HOME, 'Projects/fasnacht-voice-clone/.venv/bin/python');

const want = [...items];
const needXtts = edgeOnly ? [] : want.filter(([k]) => !xtts.has(k) && !engine.failed.includes(k));
console.log(`${items.size} Sätze insgesamt, ${needXtts.length} noch ohne Klonstimme`);
if (process.argv.includes('--list')) { needXtts.slice(0, 20).forEach(([k, v]) => console.log(' ', k, v.text)); process.exit(0); }

if (needXtts.length) {
  const job = join(tmpdir(), 'lernapp-xtts-job.json');
  const result = join(tmpdir(), 'lernapp-xtts-result.json');
  writeFileSync(job, JSON.stringify({ dir, result, items: needXtts.map(([k, v]) => ({ key: k, text: v.text })) }));
  try {
    execFileSync(KLON_PY, [join(root, 'scripts/audio/synth_xtts.py'), job], { stdio: 'inherit' });
  } finally {
    if (existsSync(result)) {
      const r = JSON.parse(readFileSync(result, 'utf8'));
      r.ok.forEach((k) => xtts.add(k));
      engine.failed = [...new Set([...engine.failed, ...r.failed])];
      engine.xtts = [...xtts].sort();
      writeFileSync(enginePath, JSON.stringify(engine));
    }
  }
}

// Rückfall-Stimme für alles, was weder vom Klon noch aus einem früheren Lauf eine Datei hat
const have = mp3s();
const edgeNeeded = want.filter(([k]) => !have.has(k));
if (edgeNeeded.length) {
  console.log(`Rückfallstimme (Edge) für ${edgeNeeded.length} Sätze`);
  const job = join(tmpdir(), 'lernapp-audio-job.json');
  writeFileSync(job, JSON.stringify({ dir, voices: VOICES, items: edgeNeeded.map(([k, v]) => ({ key: k, tag: v.tag, text: v.text })) }));
  execFileSync('uv', ['run', '--quiet', '--with', 'edge-tts', 'python', join(root, 'scripts/audio/synth.py'), job], { stdio: 'inherit' });
}
// Manifest: nur Schlüssel, die jetzt wirklich als Datei existieren (und gebraucht werden).
const now = mp3s();
const keys = [...items.keys()].filter((k) => now.has(k)).sort();
writeFileSync(join(root, 'audio', 'manifest.json'), JSON.stringify({ de: keys }));
console.log(`Manifest: ${keys.length} von ${items.size} Sätzen mit Audio (${keys.filter((k) => xtts.has(k)).length} mit Klonstimme)`);
