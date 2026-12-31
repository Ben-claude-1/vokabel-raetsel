// Tägliche Wiederholung: jeden Tag zehn neue Wörter je Sprache, danach in
// wachsenden Abständen. Ein Wort liegt immer in genau einem Topf:
//
//   0 Nochmal üben  nicht gewusst oder angesehen → morgen wieder
//   1 Morgen        1× richtig → am nächsten Tag
//   2 In 3 Tagen    2× richtig
//   3 In 7 Tagen    3× richtig
//   4 In 3 Wochen   4× richtig
//   5 Gelernt       auch nach drei Wochen richtig
//
// Wer ein Wort nicht weiß, fängt mit ihm wieder bei Topf 0 an.
import { WORDS, judge, shown, wordKey } from './wdh.js';
import { checkAnswerEx } from './words.js';

var NEW_PER_DAY = 10;
var LEARNED = 5;
var GAPS = [1, 1, 3, 7, 21];   // Tage bis zur nächsten Abfrage, je Topf
var BOXES = [
  {icon:'🔁', name:'Nochmal üben', sub:'nicht gewusst, morgen wieder'},
  {icon:'🌱', name:'Morgen',       sub:'1× richtig'},
  {icon:'🌿', name:'3 Tage',       sub:'2× richtig'},
  {icon:'🪴', name:'7 Tage',       sub:'3× richtig'},
  {icon:'🌳', name:'3 Wochen',     sub:'4× richtig'},
  {icon:'🏆', name:'Gelernt',      sub:'immer richtig'},
];

// ─── Tage (Ortszeit, 'JJJJ-MM-TT' lässt sich direkt vergleichen) ─────────────
function dayStr(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function planToday(){ return dayStr(new Date()); }
function addDays(day, n){ var p = day.split('-'); return dayStr(new Date(+p[0], +p[1]-1, +p[2]+n, 12)); }
function daysTo(day, from){ return Math.round((Date.parse(day+'T12:00:00Z') - Date.parse(from+'T12:00:00Z')) / 86400000); }

// ─── Wörter ──────────────────────────────────────────────────────────────────
// Eintrag: {key, w:[Wort, Deutsch, simple past?], pool:true, wenn aus dem Leiterspiel}
function bases(s){
  return String(s).toLowerCase().replace(/\([^)]*\)/g,'').split(/[|/,]/).map(function(x){
    return x.replace(/[¿?¡!.…]/g,'').replace(/\s+/g,' ').trim().replace(/^(el|la|los|las|un|una|to) /,'');
  }).filter(Boolean);
}
// Nachschub, wenn die Liste der schwierigen Wörter durch ist. `vocab` sind
// Leiterspiel-Vokabeln einer Sprache; was schon in der Liste steht, fällt weg.
function poolEntries(lang, vocab){
  var seen = {}, out = [];
  WORDS[lang].forEach(function(w){ bases(w[0]).forEach(function(b){ seen[b] = 1; }); });
  (vocab||[]).forEach(function(v){
    var b = bases(v.word)[0];
    if(!b || !v.clue || seen[b]) return;
    seen[b] = 1;
    var verb = v.pattern && v.pastSimple;
    out.push({key:lang+':'+b, pool:true, w: verb
      ? [v.word, v.meaning||v.clue, bases2(v.pastSimple)]
      : [v.word, v.clue]});
  });
  return out;
}
// „learnt (learned)“ → „learnt|learned“
function bases2(s){ return String(s).split(/[(),]/).map(function(x){ return x.trim(); }).filter(Boolean).join('|'); }

function listEntries(lang){ return WORDS[lang].map(function(w){ return {key:wordKey(lang, w), w:w}; }); }
function entryOf(lang, key, rec){
  if(rec.x) return {key:key, w:rec.x, pool:true};
  return listEntries(lang).find(function(e){ return e.key===key; }) || null;
}

// 'ok' | 'akzent' | 'artikel' | 'fast' | 'no'
function judgeEntry(typed, e){
  var r = judge(typed, e.w[0]);
  if(r==='ok' || !e.pool) return r;
  var c = checkAnswerEx(typed, e.w[0]);
  if(c==='correct') return 'ok';
  // „cook“ statt „to cook“ ist richtig
  if(/^to /i.test(e.w[0]) && checkAnswerEx('to '+typed, e.w[0])==='correct') return 'ok';
  return r!=='no' ? r : (c==='partial' || c==='typo') ? 'fast' : 'no';
}

// ─── Stand je Wort ───────────────────────────────────────────────────────────
// p.r[key] = {s:Topf, d:nächster Termin, o:Tag, an dem es noch auswendig
//             geschrieben werden muss, i:eingeführt am, f:Fehler, t:Zeitstempel, x:Wortdaten}
function setRec(p, e, day, patch){
  var old = (p.r||{})[e.key] || {s:0, i:day, f:0};
  var r = Object.assign({}, p.r);
  r[e.key] = Object.assign({}, old, patch(old), {t:Date.now()}, e.pool ? {x:e.w} : {});
  return Object.assign({}, p, {r:r});
}
// Ohne Hilfe im ersten Versuch richtig → einen Topf weiter.
function recordRight(p, e, day){
  return setRec(p, e, day, function(o){
    var s = Math.min(o.s+1, LEARNED);
    return {s:s, d: s===LEARNED ? null : addDays(day, GAPS[s]), o:null};
  });
}
// Falsch oder angesehen → zurück in Topf 0; bleibt heute offen, bis es
// einmal auswendig geschrieben ist.
function recordMiss(p, e, day){
  return setRec(p, e, day, function(o){ return {s:0, d:addDays(day, GAPS[0]), o:day, f:(o.f||0)+1}; });
}
function recordWritten(p, e, day){ return setRec(p, e, day, function(){ return {o:null}; }); }

function keysOf(p, lang){ return Object.keys(p.r||{}).filter(function(k){ return k.indexOf(lang+':')===0; }); }
function isOpen(rec, day){ return !!rec && rec.o===day; }
function isDue(rec, day){ return isOpen(rec, day) || (rec.s<LEARNED && rec.d<=day); }

// Was heute dran ist: erst die fälligen (am längsten überfällige zuerst), dann
// die neuen. Neue Wörter stauen sich nicht an: Was gestern nicht geübt wurde,
// gehört heute wieder zu den zehn.
function todayPlan(p, lang, pool, day){
  var keys = keysOf(p, lang);
  var due = keys.filter(function(k){ return isDue(p.r[k], day); })
    .sort(function(a, b){ return p.r[a].d < p.r[b].d ? -1 : p.r[a].d > p.r[b].d ? 1 : p.r[a].s - p.r[b].s; })
    .map(function(k){ return entryOf(lang, k, p.r[k]); }).filter(Boolean);
  var started = keys.filter(function(k){ return p.r[k].i===day; }).length;
  var fresh = listEntries(lang).concat(pool||[]).filter(function(e){ return !(p.r||{})[e.key]; })
    .slice(0, Math.max(0, NEW_PER_DAY-started));
  return {due:due, fresh:fresh};
}

// Alle Wörter je Topf, der nächste Termin zuerst.
function boxLists(p, lang){
  var out = BOXES.map(function(){ return []; });
  keysOf(p, lang).forEach(function(k){
    var e = entryOf(lang, k, p.r[k]);
    if(e) out[p.r[k].s].push({e:e, rec:p.r[k]});
  });
  out.forEach(function(l){ l.sort(function(a, b){ return String(a.rec.d).localeCompare(String(b.rec.d)) || a.e.w[1].localeCompare(b.e.w[1]); }); });
  return out;
}

function whenText(rec, day){
  if(rec.s===LEARNED) return 'gelernt';
  if(isDue(rec, day)) return 'heute';
  var n = daysTo(rec.d, day);
  return n===1 ? 'morgen' : 'in '+n+' Tagen';
}

// Zwei Stände desselben Kindes (Handy und Server) zusammenführen: je Wort
// gewinnt der neuere Eintrag, damit keine Wochen an Fortschritt verloren gehen.
function mergeRecs(a, b){
  var out = Object.assign({}, a);
  Object.keys(b||{}).forEach(function(k){ if(!out[k] || (b[k].t||0) > (out[k].t||0)) out[k] = b[k]; });
  return out;
}

function solution(e){ return e.pool ? e.w[0] : shown(e.w[0]); }

export { BOXES, GAPS, LEARNED, NEW_PER_DAY, addDays, boxLists, isDue, isOpen, judgeEntry, mergeRecs, planToday, poolEntries, recordMiss, recordRight, recordWritten, solution, todayPlan, whenText };
