// Musik (Klasse 7) — Klassenarbeit nach der „Check-Liste Musik":
//   • Stammtöne und ihre Vorzeichen ♯ und ♭
//   • Notennamen im Bassschlüssel
//   • Oktaven: große, kleine, eingestrichene, zweigestrichene
//   • Ganz- und Halbtonschritte
//   • Taktarten 2/4, 3/4, 4/4
//   • Notenwerte + Pausen (ganze, halbe, Viertel, Achtel)
//   • Johann Sebastian Bach: 1685–1750, Barock, bekannte Werke
//
// Roter Faden wie bei NaWi: „Fis, das Notenmännchen" führt durch eine
// Zeitreise zu Bach (9 Stationen, Fragen nach jedem Absatz). Dazu Übungsraum
// (Noten lesen, Klavier, Takt-Baukasten …), Spiele, Lernkarten, Wissens-Check,
// Merk-Tricks und eine Probe-Klassenarbeit ab 75 %.
//
// Ein Fehler auf dem Arbeitsblatt (chromatische Reihe: „ais“ statt cis nach c)
// wird hier richtig gelehrt.
//
// Fortschritt: settings-Zeile `musik_progress_<playerId>` (JSON-Text) plus
// localStorage; neuerer `ts` gewinnt. Punkte nur additiv über onUpdateScore.
import { HW_POST, SB_URL } from './config.js';
import { sbGet } from './api.js';

// ─── Musiktheorie ────────────────────────────────────────────────────────────
// Ton als Text: Buchstabe + Oktavnummer + optional '#'/'b', z. B. 'f3' = kleines f,
// 'c4' = c′, 'h4b' = b′, 'f4#' = fis′. Oktave 2 = groß, 3 = klein, 4 = ′, 5 = ″.
var LET = ['c','d','e','f','g','a','h'];
var SEMI = [0,2,4,5,7,9,11];
var OCT_NAME = {2:'große Oktave', 3:'kleine Oktave', 4:'eingestrichene Oktave', 5:'zweigestrichene Oktave'};
var OCT_ADJ = {2:'großes', 3:'kleines', 4:'eingestrichenes', 5:'zweigestrichenes'};

function parseNote(s){
  var m = /^([cdefgah])(\d)([#b]?)$/.exec(s);
  if(!m) return null;
  return {l:LET.indexOf(m[1]), o:+m[2], acc:m[3]==='#'?1:m[3]==='b'?-1:0};
}
function noteStr(l, o, acc){ return LET[l]+o+(acc>0?'#':acc<0?'b':''); }
function diaOf(n){ return n.o*7 + n.l; }
function midiOf(n){ return 12*(n.o+1) + SEMI[n.l] + n.acc; }
function freqOf(midi){ return 440 * Math.pow(2, (midi-69)/12); }
// Name ohne Oktave (klein): c, cis, des, es, as, b …
function baseName(l, acc){
  if(acc>0) return LET[l]+'is';
  if(acc<0){ if(l===6) return 'b'; if(l===2) return 'es'; if(l===5) return 'as'; return LET[l]+'es'; }
  return LET[l];
}
function cap(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
// Name mit Oktave: G, c, c′, g″ …
function noteName(n, withOct){
  var b = baseName(n.l, n.acc);
  if(!withOct) return b;
  if(n.o<=2) return cap(b);
  if(n.o===4) return b+'′';
  if(n.o===5) return b+'″';
  return b;
}
// Zum Vorlesen: „kleines g“, „eingestrichenes c“
function noteSpoken(n){ return (OCT_ADJ[n.o]||'')+' '+(n.o<=2 ? cap(baseName(n.l,n.acc)) : baseName(n.l,n.acc)); }
// Tonname (cis, b, es …) → Tonklasse 0–11
function pcOfName(name){
  name = String(name).toLowerCase();
  for(var l=0;l<7;l++) for(var a=-1;a<=1;a++) if(baseName(l,a)===name) return ((SEMI[l]+a)%12+12)%12;
  return null;
}
// Beide Namen einer Taste: 1 → ['cis','des']
function namesOfPc(pc){
  var out=[];
  for(var a=1;a>=-1;a--) for(var l=0;l<7;l++) if(((SEMI[l]+a)%12+12)%12===pc && (a===0 || SEMI[l]+a>=0 && SEMI[l]+a<12) ) out.push(baseName(l,a));
  // nur sinnvolle: weiße Taste → Stammton, schwarze → Kreuz- und B-Name
  var white = [0,2,4,5,7,9,11].indexOf(pc)>=0;
  if(white) return [LET[SEMI.indexOf(pc)]];
  return out.filter(function(n){ return n.length>1 || n==='b'; }).filter(function(n){ return ['eis','his','fes','ces'].indexOf(n)<0; });
}
var CLEF_BOTTOM = {treble:30, bass:18};   // Diatonik-Index der untersten Linie (e′ bzw. G)

// Notenwerte in Vierteln
var VALUES = {w:4, h:2, q:1, e:0.5};
var SYM_NAME = {nw:'ganze Note', nh:'halbe Note', nq:'Viertelnote', ne:'Achtelnote', rw:'ganze Pause', rh:'halbe Pause', rq:'Viertelpause', re:'Achtelpause'};
var SYM_BEATS = {nw:4, nh:2, nq:1, ne:0.5, rw:4, rh:2, rq:1, re:0.5};

// ─── Antworten prüfen (wie NaWi, eigene Kopie: NaWi-Paket bleibt unberührt) ──
function mNorm(s){
  return String(s||'').toLowerCase()
    .replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss')
    .replace(/[′']/g,'1').replace(/[″]/g,'2')
    .replace(/[-–—_/.,;:!?"()]/g,' ').replace(/\s+/g,' ').trim();
}
function lev(a, b){
  if(a===b) return 0;
  var m=a.length, n=b.length; if(!m) return n; if(!n) return m;
  var prev=[], cur=[], i, j;
  for(j=0;j<=n;j++) prev[j]=j;
  for(i=1;i<=m;i++){ cur=[i]; for(j=1;j<=n;j++) cur[j]=Math.min(prev[j]+1, cur[j-1]+1, prev[j-1]+(a[i-1]===b[j-1]?0:1)); prev=cur; }
  return prev[n];
}
function tolerance(len){ return len<=4 ? 0 : len<=8 ? 1 : 2; }
function mCheck(input, answers){
  var x = mNorm(input); if(!x) return false;
  var list = Array.isArray(answers) ? answers : [answers];
  var best = false;
  for(var i=0;i<list.length;i++){
    var a = mNorm(list[i]);
    if(x===a || x.replace(/ /g,'')===a.replace(/ /g,'')) return 'ok';
    if(lev(x.replace(/ /g,''), a.replace(/ /g,'')) <= tolerance(a.length)) best = 'typo';
  }
  return best;
}
function mKeywords(input, groups){
  var x = ' '+mNorm(input)+' ';
  var hits = groups.map(function(g){ return g.some(function(w){ return x.indexOf(mNorm(w))>=0; }); });
  return {hits:hits, count:hits.filter(Boolean).length};
}
function checkTyped(q, input){
  if(q.kw) return mKeywords(input, q.kw).count === q.kw.length ? 'ok' : false;
  if(q.exact){
    var x = mNorm(input).replace(/ /g,'');
    return x && q.a.some(function(a){ return mNorm(a).replace(/ /g,'')===x; }) ? 'ok' : false;
  }
  return mCheck(input, q.a);
}
function musikGrade(pct){
  if(pct>=0.95) return 1; if(pct>=0.85) return 2; if(pct>=0.70) return 3;
  if(pct>=0.55) return 4; if(pct>=0.40) return 5; return 6;
}
function shuffled(a){
  var x = a.slice();
  for(var i=x.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=x[i]; x[i]=x[j]; x[j]=t; }
  return x;
}
function pick(a){ return a[Math.floor(Math.random()*a.length)]; }

// ─── Themen ──────────────────────────────────────────────────────────────────
var M_TOPICS = {
  stamm:  {icon:'🎹', label:'Stammtöne & Vorzeichen'},
  schritt:{icon:'👣', label:'Ganz- & Halbtonschritte'},
  oktave: {icon:'🎚️', label:'Oktaven'},
  bass:   {icon:'🎻', label:'Bassschlüssel'},
  werte:  {icon:'⏱️', label:'Notenwerte & Pausen'},
  takt:   {icon:'🥁', label:'Taktarten'},
  bach:   {icon:'🎼', label:'Bach & Barock'},
};

// ─── Fragen ──────────────────────────────────────────────────────────────────
// t: 'mc' | 'tf' | 'type' | 'order' | 'note' (Note lesen, Antwort = Buchstabe)
//    | 'key' (Taste antippen, a = Tonname). fig = Bild über der Frage
//    ({staff:{clef, items}}, {sym:'rh'}, {play:[…]}). x = Erklärung.
var M_QUESTIONS = [
  // Stammtöne & Vorzeichen
  {id:'s1', topic:'stamm', t:'mc', q:'Wie heißen die sieben Stammtöne?', o:['c d e f g a h','c d e f g a b','a b c d e f g','do re mi fa so la ti'], a:0, x:'c, d, e, f, g, a, h — die weißen Tasten. In Deutschland heißt der 7. Ton h, nicht b!'},
  {id:'s2', topic:'stamm', t:'mc', q:'Was macht ein Kreuz (♯) vor einer Note?', o:['Es erhöht den Ton um einen Halbton','Es erniedrigt den Ton um einen Halbton','Es erhöht den Ton um einen Ganzton','Die Note wird doppelt so lang'], a:0, x:'Kreuz = einen Halbton höher, also die nächste Taste rechts. An den Namen kommt „-is“.'},
  {id:'s3', topic:'stamm', t:'mc', q:'Was macht ein B (♭) vor einer Note?', o:['Es erniedrigt den Ton um einen Halbton','Es erhöht den Ton um einen Halbton','Es erniedrigt den Ton um einen Ganzton','Die Note wird leiser'], a:0, x:'B = einen Halbton tiefer, also die nächste Taste links. An den Namen kommt „-es“.'},
  {id:'s4', topic:'stamm', t:'type', q:'Wie heißt c mit einem Kreuz (♯)?', a:['cis'], exact:true, x:'c + ♯ = cis.'},
  {id:'s5', topic:'stamm', t:'type', q:'Wie heißt f mit einem Kreuz (♯)?', a:['fis'], exact:true, x:'f + ♯ = fis — so heißt auch unser Notenmännchen.'},
  {id:'s6', topic:'stamm', t:'type', q:'Wie heißt g mit einem Kreuz (♯)?', a:['gis'], exact:true, x:'g + ♯ = gis.'},
  {id:'s7', topic:'stamm', t:'type', q:'Wie heißt d mit einem B (♭)?', a:['des'], exact:true, x:'d + ♭ = des.'},
  {id:'s8', topic:'stamm', t:'type', q:'Wie heißt e mit einem B (♭)?', a:['es'], exact:true, x:'Ausnahme: nicht „ees“, sondern es.'},
  {id:'s9', topic:'stamm', t:'type', q:'Wie heißt a mit einem B (♭)?', a:['as'], exact:true, x:'Ausnahme: nicht „aes“, sondern as.'},
  {id:'s10', topic:'stamm', t:'type', q:'Wie heißt h mit einem B (♭)?', a:['b'], exact:true, x:'Die große Ausnahme: h + ♭ heißt b (nicht „hes“).'},
  {id:'s11', topic:'stamm', t:'mc', q:'Welche Silbe hängt man bei einem Kreuz an den Tonnamen?', o:['-is','-es','-as','-us'], a:0, x:'Kreuz → -is (cis, dis, fis …). B → -es (des, ges …).'},
  {id:'s12', topic:'stamm', t:'mc', q:'Welche Silbe hängt man bei einem B an den Tonnamen?', o:['-es','-is','-os','-en'], a:0, x:'B → -es (des, ges, ces). Ausnahmen: es, as, b.'},
  {id:'s13', topic:'stamm', t:'tf', q:'Die schwarze Taste zwischen c und d kann cis oder des heißen.', a:true, x:'Richtig: Jede schwarze Taste hat zwei Namen — vom c aus gesehen cis, vom d aus gesehen des.'},
  {id:'s14', topic:'stamm', t:'tf', q:'Zwischen e und f liegt eine schwarze Taste.', a:false, x:'Falsch: Zwischen e–f und h–c gibt es keine schwarze Taste.'},
  {id:'s15', topic:'stamm', t:'mc', q:'Wie heißt die schwarze Taste zwischen g und a?', o:['gis oder as','ges oder as','gis oder ais','fis oder ges'], a:0, x:'g + ♯ = gis, a + ♭ = as — gleiche Taste.'},
  {id:'s16', topic:'stamm', t:'tf', q:'Nach c kommt in der chromatischen Reihe (aufwärts, mit Kreuzen) als Erstes ais.', a:false, x:'Falsch: Nach c kommt cis, dann d, dis, e, f, fis, g, gis, a, ais, h.'},
  {id:'s17', topic:'stamm', t:'type', q:'Die schwarze Taste zwischen a und h heißt ais — oder mit B-Namen …?', a:['b'], exact:true, x:'h + ♭ = b. Also ais = b.'},
  {id:'k1', topic:'stamm', t:'key', q:'Tippe auf ein c.', a:'c', x:'Das c liegt immer links neben den zwei schwarzen Tasten.'},
  {id:'k2', topic:'stamm', t:'key', q:'Tippe auf ein f.', a:'f', x:'Das f liegt links neben den drei schwarzen Tasten.'},
  {id:'k3', topic:'stamm', t:'key', q:'Tippe auf ein fis.', a:'fis', x:'fis = f + Kreuz: die schwarze Taste rechts neben f.'},
  {id:'k4', topic:'stamm', t:'key', q:'Tippe auf ein b.', a:'b', x:'b = h + B: die schwarze Taste links neben h (zwischen a und h).'},
  {id:'k5', topic:'stamm', t:'key', q:'Tippe auf ein es.', a:'es', x:'es = e + B: die schwarze Taste links neben e (zwischen d und e).'},
  // Ganz- & Halbtonschritte
  {id:'h1', topic:'schritt', t:'mc', q:'Was ist ein Halbtonschritt?', o:['Der Schritt von einer Taste zur direkt nächsten — der kleinste Abstand','Der Schritt über eine Taste hinweg','Eine halbe Note','Eine kurze Pause'], a:0, x:'Halbtonschritt = direkt benachbarte Tasten (egal ob weiß oder schwarz).'},
  {id:'h2', topic:'schritt', t:'mc', q:'Wie viele Halbtonschritte ergeben einen Ganztonschritt?', o:['2','1','3','4'], a:0, x:'2 Halbtonschritte = 1 Ganztonschritt.'},
  {id:'h3', topic:'schritt', t:'mc', q:'Zwischen welchen Stammtönen liegen Halbtonschritte?', o:['e–f und h–c','c–d und g–a','d–e und a–h','f–g und c–d'], a:0, x:'Nur e–f und h–c — dort fehlt die schwarze Taste dazwischen.'},
  {id:'h4', topic:'schritt', t:'tf', q:'c–d ist ein Ganztonschritt.', a:true, x:'Richtig: Dazwischen liegt noch cis.'},
  {id:'h5', topic:'schritt', t:'tf', q:'e–f ist ein Ganztonschritt.', a:false, x:'Falsch: e–f ist ein Halbtonschritt (keine schwarze Taste dazwischen).'},
  {id:'h6', topic:'schritt', t:'tf', q:'h–c ist ein Halbtonschritt.', a:true, x:'Richtig: h–c und e–f sind die Halbtonschritte der Stammtöne.'},
  {id:'h7', topic:'schritt', t:'mc', q:'Welche Zeichen benutzt ihr im Heft?', o:['⊔ = Ganztonschritt, V = Halbtonschritt','V = Ganztonschritt, ⊔ = Halbtonschritt','○ = Ganzton, ● = Halbton','+ = Ganzton, − = Halbton'], a:0, x:'Eckige Klammer ⊔ für den Ganztonschritt, V für den Halbtonschritt.'},
  {id:'h8', topic:'schritt', t:'mc', q:'a–h ist ein …', o:['Ganztonschritt','Halbtonschritt'], a:0, x:'Zwischen a und h liegt die schwarze Taste b → Ganztonschritt.'},
  {id:'h9', topic:'schritt', t:'mc', q:'fis–g ist ein …', o:['Halbtonschritt','Ganztonschritt'], a:0, x:'fis und g sind direkte Nachbarn → Halbtonschritt.'},
  {id:'h10', topic:'schritt', t:'mc', q:'e–fis ist ein …', o:['Ganztonschritt','Halbtonschritt'], a:0, x:'e–f (halb) + f–fis (halb) = ganz.'},
  // Oktaven
  {id:'o1', topic:'oktave', t:'mc', q:'Welche Oktave schreibt man mit Großbuchstaben (C, D, E …)?', o:['große Oktave','kleine Oktave','eingestrichene Oktave','zweigestrichene Oktave'], a:0, x:'Große Oktave = große Buchstaben. Sie liegt tief.'},
  {id:'o2', topic:'oktave', t:'mc', q:'Wie schreibt man das c der eingestrichenen Oktave?', o:['c′ (mit einem Strich)','C','c','c″'], a:0, x:'Eingestrichen = ein Strich: c′, d′, e′ …'},
  {id:'o3', topic:'oktave', t:'mc', q:'Wie schreibt man die Töne der kleinen Oktave?', o:['kleine Buchstaben ohne Strich (c, d, e …)','Großbuchstaben','mit einem Strich','mit zwei Strichen'], a:0, x:'Kleine Oktave = kleine Buchstaben, kein Strich.'},
  {id:'o4', topic:'oktave', t:'order', q:'Ordne die Oktaven von tief nach hoch.', a:['große Oktave','kleine Oktave','eingestrichene Oktave','zweigestrichene Oktave'], x:'Groß → klein → eingestrichen → zweigestrichen. Je mehr Striche, desto höher.'},
  {id:'o5', topic:'oktave', t:'mc', q:'Wo liegt das eingestrichene c (c′) auf dem Klavier?', o:['ungefähr in der Mitte','ganz links','ganz rechts','auf den schwarzen Tasten'], a:0, x:'c′ ist das „mittlere c“.'},
  {id:'o6', topic:'oktave', t:'type', q:'In welcher Oktave liegt der Ton g″?', a:['zweigestrichene Oktave','zweigestrichene','zweigestrichen'], x:'Zwei Striche = zweigestrichene Oktave.'},
  {id:'o7', topic:'oktave', t:'type', q:'In welcher Oktave liegt der Ton A (großer Buchstabe)?', a:['große Oktave','große','groß'], x:'Großbuchstabe = große Oktave.'},
  {id:'o8', topic:'oktave', t:'tf', q:'Im Bassschlüssel stehen vor allem Töne der großen und kleinen Oktave.', a:true, x:'Richtig. Im Violinschlüssel vor allem eingestrichene und zweigestrichene.'},
  {id:'o9', topic:'oktave', t:'mc', q:'Wie heißt diese Note genau (mit Oktave)?', fig:{staff:{clef:'bass', items:[{n:'g2'}]}}, o:['G','g','g′','g″'], a:0, x:'Unterste Linie im Bassschlüssel = großes G.'},
  {id:'o10', topic:'oktave', t:'mc', q:'Wie heißt diese Note genau (mit Oktave)?', fig:{staff:{clef:'treble', items:[{n:'c4'}]}}, o:['c′','c','C','c″'], a:0, x:'Unter dem Violinschlüssel auf der Hilfslinie: das eingestrichene c.'},
  {id:'o11', topic:'oktave', t:'mc', q:'Wie heißt diese Note genau (mit Oktave)?', fig:{staff:{clef:'bass', items:[{n:'c3'}]}}, o:['c','C','c′','c″'], a:0, x:'2. Zwischenraum im Bassschlüssel = kleines c.'},
  // Bassschlüssel
  {id:'b1', topic:'bass', t:'mc', q:'Wie heißt der Bassschlüssel noch?', o:['F-Schlüssel','G-Schlüssel','C-Schlüssel','Tief-Schlüssel'], a:0, x:'Bassschlüssel = F-Schlüssel, Violinschlüssel = G-Schlüssel.'},
  {id:'b2', topic:'bass', t:'mc', q:'Welche Linie legt der Bassschlüssel mit seinen zwei Punkten fest?', o:['die 4. Linie — dort steht f','die 2. Linie — dort steht g','die 3. Linie — dort steht h','die 1. Linie — dort steht e'], a:0, x:'Die zwei Punkte umrahmen die 4. Linie: das kleine f.'},
  {id:'b3', topic:'bass', t:'mc', q:'Welche Töne liegen auf den 5 Linien im Bassschlüssel (von unten)?', o:['G – H – d – f – a','E – G – H – d – f','A – c – e – g – h','F – A – c – e – g'], a:0, x:'G H d f a — „Geh Hin, du faule Ameise!“'},
  {id:'b4', topic:'bass', t:'mc', q:'Welche Töne liegen in den 4 Zwischenräumen im Bassschlüssel (von unten)?', o:['A – c – e – g','F – A – c – e','G – H – d – f','H – d – f – a'], a:0, x:'A c e g — „Alle Clowns essen Gummibärchen.“'},
  {id:'b5', topic:'bass', t:'tf', q:'Im Bassschlüssel stehen die Noten an denselben Stellen wie im Violinschlüssel.', a:false, x:'Falsch! Gleiche Stelle, anderer Name. Die unterste Linie ist im Violinschlüssel e′, im Bassschlüssel G.'},
  {id:'b6', topic:'bass', t:'mc', q:'Wofür nimmt man den Bassschlüssel?', o:['für tiefe Töne: Kontrabass, Cello, Fagott, linke Hand am Klavier','für hohe Töne: Flöte, Geige','nur fürs Schlagzeug','nur für Kinderlieder'], a:0, x:'Der Bassschlüssel ist für die tiefen Töne.'},
  {id:'b7', topic:'bass', t:'mc', q:'Wo steht das eingestrichene c (c′) im Bassschlüssel?', o:['auf der 1. Hilfslinie oben','auf der 1. Hilfslinie unten','auf der 3. Linie','im 1. Zwischenraum'], a:0, x:'c′ liegt genau zwischen den beiden Systemen: im Bass oben auf der Hilfslinie, im Violin unten.'},
  {id:'nb1', topic:'bass', t:'note', q:'Wie heißt diese Note im Bassschlüssel?', fig:{staff:{clef:'bass', items:[{n:'g2'}]}}, a:'g', x:'Unterste Linie = G.'},
  {id:'nb2', topic:'bass', t:'note', q:'Wie heißt diese Note im Bassschlüssel?', fig:{staff:{clef:'bass', items:[{n:'f3'}]}}, a:'f', x:'4. Linie, zwischen den Punkten = f.'},
  {id:'nb3', topic:'bass', t:'note', q:'Wie heißt diese Note im Bassschlüssel?', fig:{staff:{clef:'bass', items:[{n:'c3'}]}}, a:'c', x:'2. Zwischenraum = c.'},
  {id:'nb4', topic:'bass', t:'note', q:'Wie heißt diese Note im Bassschlüssel?', fig:{staff:{clef:'bass', items:[{n:'d3'}]}}, a:'d', x:'Mittlere (3.) Linie = d.'},
  {id:'nb5', topic:'bass', t:'note', q:'Wie heißt diese Note im Bassschlüssel?', fig:{staff:{clef:'bass', items:[{n:'a3'}]}}, a:'a', x:'Oberste Linie = a.'},
  {id:'nb6', topic:'bass', t:'note', q:'Wie heißt diese Note im Bassschlüssel?', fig:{staff:{clef:'bass', items:[{n:'h2'}]}}, a:'h', x:'2. Linie = H.'},
  {id:'nb7', topic:'bass', t:'note', q:'Wie heißt diese Note im Bassschlüssel?', fig:{staff:{clef:'bass', items:[{n:'e3'}]}}, a:'e', x:'3. Zwischenraum = e.'},
  {id:'nb8', topic:'bass', t:'note', q:'Wie heißt diese Note im Bassschlüssel?', fig:{staff:{clef:'bass', items:[{n:'a2'}]}}, a:'a', x:'1. Zwischenraum = A.'},
  // Notenwerte & Pausen
  {id:'w1', topic:'werte', t:'mc', q:'Wie viele Viertel dauert eine ganze Note?', o:['4','2','1','3'], a:0, x:'Ganze Note = 4 Viertel.'},
  {id:'w2', topic:'werte', t:'mc', q:'Wie viele Viertel dauert eine halbe Note?', o:['2','4','1','3'], a:0, x:'Halbe Note = 2 Viertel.'},
  {id:'w3', topic:'werte', t:'mc', q:'Wie viele Achtelnoten dauern so lang wie eine Viertelnote?', o:['2','4','1','8'], a:0, x:'2 Achtel = 1 Viertel.'},
  {id:'w4', topic:'werte', t:'mc', q:'Woran erkennt man eine Achtelnote?', o:['schwarzer Kopf mit Hals und Fähnchen','hohler Kopf ohne Hals','hohler Kopf mit Hals','schwarzer Kopf mit Hals, ohne Fähnchen'], a:0, x:'Achtel = schwarz + Hals + Fähnchen (oder Balken, wenn mehrere zusammenhängen).'},
  {id:'w5', topic:'werte', t:'mc', q:'Woran erkennt man eine halbe Note?', o:['hohler (weißer) Kopf mit Hals','hohler Kopf ohne Hals','schwarzer Kopf mit Hals','schwarzer Kopf mit Fähnchen'], a:0, x:'Halbe = hohl + Hals. Ganze = hohl, ohne Hals.'},
  {id:'w6', topic:'werte', t:'mc', q:'Welcher Notenwert ist das?', fig:{sym:'nh'}, o:['halbe Note','ganze Note','Viertelnote','Achtelnote'], a:0, x:'Hohl mit Hals = halbe Note (2 Viertel).'},
  {id:'w7', topic:'werte', t:'mc', q:'Welche Pause ist das?', fig:{sym:'rw'}, o:['ganze Pause','halbe Pause','Viertelpause','Achtelpause'], a:0, x:'Der Balken HÄNGT unter der 4. Linie = ganze Pause.'},
  {id:'w8', topic:'werte', t:'mc', q:'Welche Pause ist das?', fig:{sym:'rh'}, o:['halbe Pause','ganze Pause','Viertelpause','Achtelpause'], a:0, x:'Der Balken LIEGT auf der 3. Linie wie ein Hut = halbe Pause.'},
  {id:'w9', topic:'werte', t:'mc', q:'Welche Pause ist das?', fig:{sym:'rq'}, o:['Viertelpause','Achtelpause','halbe Pause','ganze Pause'], a:0, x:'Der Zickzack-Blitz = Viertelpause.'},
  {id:'w10', topic:'werte', t:'mc', q:'Welche Pause ist das?', fig:{sym:'re'}, o:['Achtelpause','Viertelpause','halbe Pause','ganze Pause'], a:0, x:'Wie eine 7 mit Punkt = Achtelpause.'},
  {id:'w11', topic:'werte', t:'tf', q:'Eine Viertelpause dauert genauso lang wie eine Viertelnote.', a:true, x:'Richtig: Jede Pause dauert so lang wie die passende Note.'},
  {id:'w12', topic:'werte', t:'tf', q:'Zwei halbe Noten dauern so lang wie eine ganze Note.', a:true, x:'Richtig: 2 + 2 = 4 Viertel.'},
  {id:'w13', topic:'werte', t:'mc', q:'Wie viele Achtelnoten passen in einen 4/4-Takt?', o:['8','4','6','16'], a:0, x:'4 Viertel × 2 Achtel = 8 Achtel.'},
  // Taktarten
  {id:'t1', topic:'takt', t:'mc', q:'Wie viele Viertel passen in einen 3/4-Takt?', o:['3','4','2','6'], a:0, x:'3/4 = drei Viertel pro Takt.'},
  {id:'t2', topic:'takt', t:'mc', q:'Was sagt die obere Zahl der Taktart?', o:['wie viele Schläge (Zählzeiten) ein Takt hat','wie schnell man spielt','wie laut man spielt','wie viele Takte das Lied hat'], a:0, x:'Oben: wie viele. Unten: welcher Notenwert gezählt wird.'},
  {id:'t3', topic:'takt', t:'mc', q:'Was bedeutet die untere 4 in 3/4?', o:['Gezählt wird in Viertelnoten','Das Lied hat 4 Takte','Es spielen 4 Instrumente','Man spielt viermal'], a:0, x:'Untere 4 = Viertel.'},
  {id:'t4', topic:'takt', t:'mc', q:'Welche Taktart hat der Walzer?', o:['3/4-Takt','2/4-Takt','4/4-Takt'], a:0, x:'Walzer: eins-zwei-drei, eins-zwei-drei.'},
  {id:'t5', topic:'takt', t:'tf', q:'In einen 2/4-Takt passen genau zwei Viertelnoten.', a:true, x:'Richtig. Oder eine halbe Note, oder vier Achtel.'},
  {id:'t6', topic:'takt', t:'tf', q:'Eine ganze Note passt genau in einen 3/4-Takt.', a:false, x:'Falsch: Die ganze Note dauert 4 Viertel — sie passt nur in einen 4/4-Takt.'},
  {id:'t7', topic:'takt', t:'mc', q:'Wie zählt man einen 3/4-Takt?', o:['1 – 2 – 3, 1 – 2 – 3','1 – 2, 1 – 2','1 – 2 – 3 – 4','1 und 2 und'], a:0, x:'Drei Zählzeiten pro Takt, die 1 wird betont.'},
  {id:'t8', topic:'takt', t:'mc', q:'Welche Zählzeit wird im Takt am stärksten betont?', o:['die 1','die 2','die letzte','alle gleich'], a:0, x:'Die Eins ist der „schwere“ Schlag.'},
  {id:'t9', topic:'takt', t:'mc', q:'Was trennt die Takte voneinander?', o:['der Taktstrich','der Notenhals','das Fähnchen','der Notenschlüssel'], a:0, x:'Taktstrich = senkrechter Strich durchs Notensystem. Am Ende: Schlussstrich.'},
  {id:'t10', topic:'takt', t:'mc', q:'Welche Taktart passt zu diesem Takt?', fig:{staff:{clef:'treble', items:[{n:'g4',v:'h'},{n:'a4',v:'q'}], bar:true}}, o:['3/4','2/4','4/4'], a:0, x:'Halbe (2) + Viertel (1) = 3 Viertel → 3/4-Takt.'},
  {id:'t11', topic:'takt', t:'mc', q:'Welche Taktart passt zu diesem Takt?', fig:{staff:{clef:'treble', items:[{n:'e4',v:'e'},{n:'f4',v:'e'},{n:'g4',v:'q'}], bar:true}}, o:['2/4','3/4','4/4'], a:0, x:'Achtel + Achtel (1) + Viertel (1) = 2 Viertel → 2/4-Takt.'},
  // Bach & Barock
  {id:'j1', topic:'bach', t:'mc', q:'Wann lebte Johann Sebastian Bach?', o:['1685–1750','1756–1791','1770–1827','1600–1650'], a:0, x:'Geboren 1685, gestorben 1750. (1756–1791 war Mozart.)'},
  {id:'j2', topic:'bach', t:'mc', q:'Wo wurde Bach geboren?', o:['Eisenach','Leipzig','Weimar','Hamburg'], a:0, x:'Am 21. März 1685 in Eisenach (Thüringen).'},
  {id:'j3', topic:'bach', t:'mc', q:'Wo starb Bach?', o:['Leipzig','Eisenach','Köthen','Wien'], a:0, x:'Am 28. Juli 1750 in Leipzig.'},
  {id:'j4', topic:'bach', t:'mc', q:'Zu welcher Musikepoche gehört Bach?', o:['Barock','Klassik','Romantik','Mittelalter'], a:0, x:'Barock — ungefähr 1600 bis 1750.'},
  {id:'j5', topic:'bach', t:'mc', q:'Welches Werk ist von Bach?', o:['Weihnachtsoratorium','Die Zauberflöte','Für Elise','Die vier Jahreszeiten'], a:0, x:'Weihnachtsoratorium, Johannespassion, Toccata und Fuge d-Moll … (Die vier Jahreszeiten sind von Vivaldi.)'},
  {id:'j6', topic:'bach', t:'mc', q:'Welches Werk ist NICHT von Bach?', o:['Die vier Jahreszeiten','Johannespassion','Toccata und Fuge d-Moll','Weihnachtsoratorium'], a:0, x:'„Die vier Jahreszeiten“ sind von Antonio Vivaldi (1678–1741), auch ein Barock-Komponist.'},
  {id:'j7', topic:'bach', t:'mc', q:'Welches Instrument spielte Bach besonders meisterhaft?', o:['Orgel','Gitarre','Trompete','Harfe'], a:0, x:'Zu Lebzeiten war er vor allem als Orgel- (und Cembalo-)Spieler berühmt.'},
  {id:'j8', topic:'bach', t:'mc', q:'Was war Bach ab 1723 in Leipzig?', o:['Thomaskantor an der Thomaskirche','Hofkapellmeister in Wien','Bürgermeister','Geigenbauer'], a:0, x:'27 Jahre lang Kantor an der Thomaskirche und -schule.'},
  {id:'j9', topic:'bach', t:'order', q:'Bring Bachs Lebensstationen in die richtige Reihenfolge.', a:['Eisenach','Ohrdruf','Lüneburg','Arnstadt','Mühlhausen','Weimar','Köthen','Leipzig'], x:'Eisenach (Geburt) → Ohrdruf (Bruder) → Lüneburg (Schule) → Arnstadt → Mühlhausen (Organist) → Weimar (Konzertmeister) → Köthen (Kapellmeister) → Leipzig (Thomaskantor).'},
  {id:'j10', topic:'bach', t:'tf', q:'Bach war schon zu Lebzeiten als Komponist weltberühmt.', a:false, x:'Falsch: Berühmt war er als Orgelspieler. Als Komponist wurde er erst lange nach seinem Tod weltberühmt.'},
  {id:'j11', topic:'bach', t:'mc', q:'Wie viele Kinder hatte Bach?', o:['20','2','6','12'], a:0, x:'20 Kinder — vier Söhne wurden bedeutende Musiker.'},
  {id:'j12', topic:'bach', t:'tf', q:'Der Herzog von Weimar ließ Bach einige Wochen einsperren.', a:true, x:'Richtig: Bach hatte heimlich die besser bezahlte Stelle in Köthen angenommen.'},
  {id:'j13', topic:'bach', t:'mc', q:'Warum kam Bach als Kind zu seinem älteren Bruder nach Ohrdruf?', o:['Seine Eltern waren gestorben','Er wollte Orgel lernen','Er war weggelaufen','Seine Schule war abgebrannt'], a:0, x:'Mit 10 Jahren verlor er beide Eltern.'},
  {id:'j14', topic:'bach', t:'mc', q:'Wie nennt man die Orgel auch?', o:['Königin der Instrumente','König der Geigen','Mutter der Trommeln','Kaiserin der Flöten'], a:0, x:'Die Orgel = „Königin der Instrumente“.'},
  {id:'j15', topic:'bach', t:'tf', q:'Bachs Name lässt sich als Töne spielen: b – a – c – h.', a:true, x:'Richtig! B-A-C-H sind alles deutsche Tonnamen.'},
  {id:'j16', topic:'bach', t:'mc', q:'Wann ungefähr war die Barockzeit?', o:['1600 bis 1750','1750 bis 1820','1820 bis 1900','1400 bis 1500'], a:0, x:'Barock: etwa 1600–1750. Sie endet mit Bachs Tod.'},
  {id:'j17', topic:'bach', t:'mc', q:'Wo hörte man im Barock vor allem Musik?', o:['in der Kirche und am Hof der Fürsten','im Radio','im Konzertsaal mit Eintrittskarte für alle','auf Schallplatten'], a:0, x:'Kirche (Gottesdienst) und Fürstenhof (Feste, Tafelmusik).'},
];

// Ist eine Auswahlfrage so oft richtig beantwortet, kommt sie als Tipp-Frage (wie NaWi).
var TYPED_AFTER = 2;
var M_TYPED = {
  s1:{a:['c d e f g a h','cdefgah'], exact:true},
  s2:{kw:[['erhoeh','hoeher','hoch','rauf'],['halb']], show:'Es erhöht um einen Halbton'},
  s3:{kw:[['erniedr','tiefer','runter','senk'],['halb']], show:'Es erniedrigt um einen Halbton'},
  s11:{a:['is','-is'], exact:true}, s12:{a:['es','-es'], exact:true},
  s15:{kw:[['gis'],[' as']], show:'gis oder as'},
  h1:{kw:[['naechst','direkt','benachbart','kleinst','nebenan','nachbar']], show:'Von einer Taste zur direkt nächsten'},
  h2:{a:['2','zwei'], exact:true},
  h3:{kw:[['e f','ef','e und f'],['h c','hc','h und c']], show:'e–f und h–c'},
  h8:{a:['Ganztonschritt','Ganzton']}, h9:{a:['Halbtonschritt','Halbton']}, h10:{a:['Ganztonschritt','Ganzton']},
  o1:{a:['große Oktave','große','grosse']},
  o5:{kw:[['mitte']], show:'ungefähr in der Mitte'},
  b1:{a:['F-Schlüssel','F Schlüssel','F']},
  b2:{kw:[['4','vier'],[' f']], show:'die 4. Linie — dort steht f'},
  w1:{a:['4','vier'], exact:true}, w2:{a:['2','zwei'], exact:true}, w3:{a:['2','zwei'], exact:true},
  w4:{kw:[['faehnchen','fahne','fähnchen','balken']], show:'Hals mit Fähnchen'},
  w5:{kw:[['hohl','weiss','leer','offen'],['hals','strich','stiel']], show:'hohler Kopf mit Hals'},
  w6:{a:['halbe Note','halbe']}, w7:{a:['ganze Pause']}, w8:{a:['halbe Pause']}, w9:{a:['Viertelpause','Viertel Pause']}, w10:{a:['Achtelpause','Achtel Pause']},
  w13:{a:['8','acht'], exact:true},
  t1:{a:['3','drei'], exact:true},
  t2:{kw:[['wie viele','anzahl','schlaeg','zaehlzeit','schlag']], show:'wie viele Schläge ein Takt hat'},
  t3:{kw:[['viertel']], show:'Gezählt wird in Vierteln'},
  t4:{a:['3/4','3/4-Takt','Dreivierteltakt','drei viertel','3 4'], exact:true},
  t8:{a:['1','die 1','eins','die eins'], exact:true},
  t9:{a:['Taktstrich','der Taktstrich','Taktstriche']},
  j1:{kw:[['1685'],['1750']], show:'1685 – 1750'},
  j2:{a:['Eisenach']}, j3:{a:['Leipzig']}, j4:{a:['Barock','Barockzeit','im Barock']},
  j5:{kw:[['weihnacht','johannes','matth','toccata','brandenburg','h moll','wohltemper','kunst der fuge','air']], show:'z. B. Weihnachtsoratorium'},
  j7:{a:['Orgel','die Orgel']}, j8:{kw:[['kantor','thomas']], show:'Thomaskantor'},
  j11:{a:['20','zwanzig'], exact:true}, j14:{a:['Königin der Instrumente','Königin']},
  j16:{kw:[['1600'],['1750']], show:'1600 bis 1750'}, j17:{kw:[['kirche','hof','fuerst','schloss','adel']], show:'in der Kirche und am Fürstenhof'},
};
function typedVariant(p, q){
  if(!q || q.t!=='mc') return q;
  var t = M_TYPED[q.id], s = p && p.q && p.q[q.id];
  if(!t || !s || (s.ok||0) < TYPED_AFTER) return q;
  var show = t.show || q.o[q.a];
  return Object.assign({}, q, {t:'type', a: t.a || [show], kw: t.kw || null, exact: !!t.exact, show: show, fromMc: true});
}
function questionById(id){ for(var i=0;i<M_QUESTIONS.length;i++) if(M_QUESTIONS[i].id===id) return M_QUESTIONS[i]; return null; }

// ─── Die Zeitreise mit Fis (Geschichte) ──────────────────────────────────────
// text = Absätze (Fis/Erzähler), ask[i] = Fragen nach Absatz i,
// play[i] = Töne zum Anhören (Hörspiel-Moment), beat[i] = Metronom-Taktart.
var M_STATIONS = [
  {n:1, icon:'⛪', title:'Ein Notenmännchen in der Orgel',
    text:[
      'Leipzig, ein kalter Dezemberabend. Du stehst ganz allein oben auf der Empore der Thomaskirche, direkt neben der riesigen Orgel. Da raschelt etwas zwischen den Pfeifen. Ein kleines schwarzes Notenmännchen klettert heraus, rückt seinen Notenhals zurecht und verbeugt sich.',
      '„Hallo! Ich bin Fis, das Notenmännchen. Ich wohne seit fast 300 Jahren in dieser Orgel. Hier hat nämlich Johann Sebastian Bach gespielt, 27 Jahre lang! Aber ich habe ein Problem: Ein Windstoß hat Bachs Notenblätter durcheinandergewirbelt. Hilfst du mir, sie zu sortieren? Dafür reisen wir zurück in seine Zeit.“',
      '„Zuerst musst du die Töne kennen. Schau auf die Tasten: Die weißen Tasten heißen c, d, e, f, g, a, h. Das sind die sieben Stammtöne. Danach geht es wieder von vorne los: c, d, e und so weiter. Achtung: Bei uns in Deutschland heißt der siebte Ton h, nicht b!“',
      '„Die schwarzen Tasten liegen immer in Zweier- und Dreiergruppen. Das c findest du immer links neben den zwei schwarzen Tasten, das f links neben den drei schwarzen. Probier es aus!“',
    ],
    ask:[[], [], ['s1'], ['k1','k2']], play:[null, null, ['c4','d4','e4','f4','g4','a4','h4','c5'], null], piano:[false,false,true,true]},
  {n:2, icon:'♯', title:'Kreuz und B',
    text:[
      'Fis hüpft auf eine schwarze Taste. „Weißt du, warum ich Fis heiße? Ich bin ein f mit einem Kreuz davor! Das Kreuz erhöht einen Ton um einen Halbton. Man rutscht auf die nächste Taste rechts, und an den Namen kommt i s: Aus f wird fis, aus c wird cis, aus g wird gis.“',
      '„Mein Cousin wohnt eine Taste weiter links. Er hat ein B vor sich. Das B erniedrigt einen Ton um einen Halbton, man rutscht also nach links. An den Namen kommt e s: Aus d wird des, aus g wird ges.“',
      '„Und jetzt die Ausnahmen, die in jeder Arbeit drankommen: Bei e und a fällt ein e weg. Aus e wird es, aus a wird as. Und das h mit B heißt einfach b, nicht hes!“',
      '„Das Spannende: Jede schwarze Taste hat zwei Namen. Die Taste zwischen c und d heißt cis, wenn man vom c hochgeht, oder des, wenn man vom d heruntergeht. Gleiche Taste, zwei Namen!“',
    ],
    ask:[['s2','s4','s5'], ['s3','s7'], ['s8','s9','s10'], ['s13','k3','k4']], play:[['f4','f4#'], ['d4','d4b'], ['e4','e4b','h4','h4b'], null], piano:[false,false,false,true]},
  {n:3, icon:'👣', title:'Halbe und ganze Schritte',
    text:[
      '„Jetzt machen wir Schritte“, sagt Fis und springt von Taste zu Taste. „Von einer Taste zur direkt nächsten, egal ob weiß oder schwarz, ist ein Halbtonschritt. Das ist der kleinste Abstand in unserer Musik.“',
      '„Zwei Halbtonschritte zusammen sind ein Ganztonschritt. Von c nach d ist ein Ganztonschritt, denn dazwischen liegt noch die schwarze Taste cis.“',
      '„Jetzt pass gut auf: Zwischen e und f und zwischen h und c gibt es keine schwarze Taste. Darum sind e f und h c Halbtonschritte. Alle anderen Nachbarn bei den weißen Tasten sind Ganztonschritte. Im Heft malst du für einen Ganztonschritt eine eckige Klammer und für einen Halbtonschritt ein V.“',
      '„Hör mal genau hin!“ Fis spielt zwei Töne: erst e und f, dann c und d. Der Halbtonschritt klingt eng, fast ein bisschen schief. Der Ganztonschritt klingt offener.',
    ],
    ask:[['h1'], ['h2','h4'], ['h3','h5','h6','h7'], ['h8','h9','h10']], play:[null, ['c4','c4#','d4'], ['e4','f4','h4','c5'], ['e4','f4',null,'c4','d4']]},
  {n:4, icon:'🎚️', title:'Hoch und tief: die Oktaven',
    text:[
      'Fis rennt einmal die ganze Tastatur entlang. „Siehst du? Die sieben Stammtöne kommen immer wieder: c d e f g a h, c d e f g a h. Damit man weiß, welches c gemeint ist, haben die Bereiche Namen. Sie heißen Oktaven.“',
      '„Die große Oktave liegt tief. Ihre Töne schreibt man mit großen Buchstaben: C, D, E bis H. Darüber kommt die kleine Oktave mit kleinen Buchstaben: c, d, e bis h.“',
      '„Dann kommt die eingestrichene Oktave. Da bekommt jeder Ton einen kleinen Strich: c Strich, d Strich und so weiter. Das eingestrichene c liegt ungefähr in der Mitte des Klaviers. Darüber liegt die zweigestrichene Oktave mit zwei Strichen.“',
      '„Merke dir von tief nach hoch: große Oktave, kleine Oktave, eingestrichene Oktave, zweigestrichene Oktave. Je mehr Striche, desto höher!“ Fis spielt viermal ein c, jedes eine Oktave höher.',
    ],
    ask:[[], ['o1','o3'], ['o2','o5'], ['o4','o6','o7']], play:[null, ['c2','c3'], ['c4','c5'], ['c2','c3','c4','c5']]},
  {n:5, icon:'🎻', title:'Der Bassschlüssel',
    text:[
      'Plötzlich wird alles dunkel. Als es wieder hell ist, steht ihr in Arnstadt, im Jahr 1703. Ein junger Mann sitzt an der Orgel und spielt mit den Füßen auf den Pedaltasten ganz tiefe Töne. „Das ist der junge Bach!“, flüstert Fis. „Er ist erst 18 und schon Organist.“',
      '„Für tiefe Töne nimmt man den Bassschlüssel. Man nennt ihn auch F-Schlüssel. Er beginnt auf der 4. Linie, und seine zwei Punkte liegen über und unter dieser Linie. Dort steht das kleine f.“',
      '„Von unten nach oben heißen die Linien im Bassschlüssel G, H, d, f, a. Merksatz: Geh Hin, du faule Ameise! Die Zwischenräume heißen A, c, e, g. Merksatz: Alle Clowns essen Gummibärchen.“',
      '„Achtung, Falle! Im Bassschlüssel stehen die Noten an ganz anderen Stellen als im Violinschlüssel. Wer im Bassschlüssel liest wie im Violinschlüssel, liegt immer daneben.“ Bach spielt und spielt. Die Leute in der Kirche murren: „Er spielt gar zu lang!“',
    ],
    ask:[[], ['b1','b2','nb2'], ['b3','b4','nb1','nb3'], ['b5','nb4','nb5','nb6']], play:[['c2','g2','c3'], ['f3'], ['g2','h2','d3','f3','a3'], null],
    fig:[null, {staff:{clef:'bass', items:[{n:'f3'}]}}, {staff:{clef:'bass', items:[{n:'g2'},{n:'h2'},{n:'d3'},{n:'f3'},{n:'a3'},{bar:true},{n:'a2'},{n:'c3'},{n:'e3'},{n:'g3'}]}}, null]},
  {n:6, icon:'⏱️', title:'Lange und kurze Töne',
    text:[
      'Weiter geht es nach Weimar, ins Jahr 1708. Der Herzog will jeden Monat neue Musik von Bach. Fis sortiert die Noten auf Bachs Schreibtisch. „Jede Note hat eine Länge. Die ganze Note ist ein leerer Kreis ohne Hals. Sie dauert vier Viertel.“',
      '„Die halbe Note ist auch hohl, hat aber einen Hals. Sie dauert zwei Viertel. Die Viertelnote hat einen schwarzen Kopf und einen Hals. Die Achtelnote hat zusätzlich ein Fähnchen. Zwei Achtel dauern so lang wie eine Viertel.“',
      '„Für jede Note gibt es eine Pause, die gleich lang dauert. Die ganze Pause hängt wie ein Balken unter der 4. Linie. Die halbe Pause liegt auf der 3. Linie wie ein Hut. Die Viertelpause sieht aus wie ein Zickzack-Blitz, und die Achtelpause wie eine 7 mit Punkt.“',
      '„Merkspruch: Die ganze Pause hängt, die halbe liegt, denn die halbe ist zu schwach zum Hängen!“ Draußen poltert es. Bach hat heimlich eine besser bezahlte Stelle in Köthen angenommen. Der wütende Herzog lässt ihn dafür einige Wochen einsperren.',
    ],
    ask:[['w1'], ['w2','w3','w4','w5'], ['w7','w8','w11'], ['w9','w10','w12','j12']],
    fig:[{staff:{clef:'treble', items:[{n:'g4',v:'w'}]}}, {staff:{clef:'treble', items:[{n:'g4',v:'h'},{n:'g4',v:'q'},{n:'g4',v:'e'},{n:'a4',v:'e'}]}}, {staff:{clef:'treble', items:[{r:'w'},{r:'h'},{r:'q'},{r:'e'}]}}, null]},
  {n:7, icon:'🥁', title:'Im Takt',
    text:[
      'In Köthen, 1717, ist Bach Kapellmeister beim Fürsten. Am Hof wird getanzt. „Damit alle zusammen spielen und tanzen können, teilt man Musik in Takte“, erklärt Fis. „Am Anfang steht die Taktart, zum Beispiel drei Viertel.“',
      '„Die obere Zahl sagt, wie viele Schläge in einen Takt passen. Die untere Zahl sagt, welcher Notenwert gezählt wird. Die 4 unten heißt: Wir zählen in Vierteln. Zwischen den Takten steht ein Taktstrich.“',
      '„Im Zweivierteltakt zählt man eins, zwei, wie bei einem Marsch: links, rechts. Im Dreivierteltakt zählt man eins, zwei, drei. Das ist der Walzer. Im Viervierteltakt zählt man eins, zwei, drei, vier. Den hört man in den meisten Liedern.“',
      '„Die Eins wird immer am stärksten betont. Und in jeden Takt müssen genau so viele Notenwerte passen, wie die Taktart sagt. Eine ganze Note passt also nur in einen Viervierteltakt.“',
    ],
    ask:[[], ['t2','t3','t9'], ['t1','t4','t7'], ['t8','t6','t5','t10']], beat:[null, null, 3, 4],
    fig:[{staff:{clef:'treble', time:'3/4', items:[{n:'g4',v:'h'},{n:'a4',v:'q'},{bar:true},{n:'h4',v:'q'},{n:'a4',v:'q'},{n:'g4',v:'q'}], end:true}}, null, null, null]},
  {n:8, icon:'🏛️', title:'Leipzig: Bach wird Thomaskantor',
    text:[
      '1723 zieht Bach nach Leipzig. Hier, in der Thomaskirche, wo eure Reise begann, wird er Thomaskantor. Er leitet den Chor, unterrichtet die Thomaner und schreibt für die Sonntage neue Musik. 27 Jahre bleibt er hier, bis zu seinem Tod im Jahr 1750.',
      '„Bachs Leben in Kurzform“, sagt Fis und zählt an den Fingern ab. „Geboren 1685 in Eisenach, gestorben 1750 in Leipzig. Als er zehn war, starben seine Eltern, und er kam zu seinem großen Bruder nach Ohrdruf. Dort schrieb er heimlich nachts bei Kerzenlicht Noten ab. Mit 15 wanderte er zu Fuß bis nach Lüneburg zur Schule.“',
      '„Danach war er Organist in Arnstadt und Mühlhausen, Konzertmeister in Weimar, Kapellmeister in Köthen und zuletzt Thomaskantor in Leipzig. Er hatte 20 Kinder. Vier seiner Söhne wurden selbst bekannte Musiker.“',
      '„Und weißt du, was das Witzigste ist? Bachs Name ist eine Melodie! B, A, C, H sind alles Töne. Hör mal!“ Fis spielt b, a, c, h auf der Orgel.',
    ],
    ask:[['j8'], ['j1','j2','j3','j13'], ['j9','j11'], ['j15']], play:[null, null, null, ['h4b','a4','c5','h4']]},
  {n:9, icon:'👑', title:'Barock und Bachs Meisterwerke',
    text:[
      '„Bach lebte in der Zeit des Barock“, erzählt Fis. „Das war ungefähr von 1600 bis 1750. Die Barockzeit endet also genau mit Bachs Tod. Musik hörte man damals vor allem in der Kirche und an den Höfen der Fürsten.“',
      '„Zu Lebzeiten war Bach vor allem als großartiger Orgelspieler berühmt. Die Orgel nennt man die Königin der Instrumente. Als Komponist wurde Bach erst lange nach seinem Tod weltberühmt.“',
      '„Für die Arbeit solltest du mindestens zwei seiner Werke kennen: die Johannespassion, das Weihnachtsoratorium und die Toccata und Fuge in d-Moll. Außerdem schrieb er die Matthäuspassion, die Brandenburgischen Konzerte und die berühmte Air.“',
      'Fis strahlt. „Geschafft! Alle Notenblätter sind wieder sortiert. Jetzt bist du bereit für die Arbeit. Übe noch ein bisschen im Übungsraum, dann öffnet sich die Schatzkiste mit der Probe-Klassenarbeit!“ Dann klettert er zurück zwischen die Orgelpfeifen.',
    ],
    ask:[['j4','j16','j17'], ['j7','j14','j10'], ['j5','j6'], []], play:[null, null, ['a4','g4','a4',null,'g4','f4','e4','d4','c4#','d4'], null]},
];

// ─── Merk-Tricks ─────────────────────────────────────────────────────────────
var M_TIPS = [
  {icon:'🎹', title:'Die Stammtöne', text:'c d e f g a h — und dann wieder c. Das c liegt immer links neben den ZWEI schwarzen Tasten.'},
  {icon:'♯', title:'Kreuz = -is, B = -es', text:'Kreuz ♯: einen Halbton hoch, Name + is (cis, dis, fis, gis, ais).\nB ♭: einen Halbton runter, Name + es (des, ges, ces).'},
  {icon:'⚠️', title:'Die drei Ausnahmen', text:'e + ♭ = es (nicht „ees“)\na + ♭ = as (nicht „aes“)\nh + ♭ = b (nicht „hes“)'},
  {icon:'👣', title:'Halbtonschritte', text:'„E-F und H-C sind die Halbton-Paare, merk dir die!“ Dort fehlt die schwarze Taste. Alle anderen weißen Nachbarn = Ganztonschritt.'},
  {icon:'🎻', title:'Bassschlüssel-Linien', text:'G – H – d – f – a\n„Geh Hin, du faule Ameise!“\nDie zwei Punkte umrahmen das f (4. Linie).'},
  {icon:'🤡', title:'Bassschlüssel-Zwischenräume', text:'A – c – e – g\n„Alle Clowns essen Gummibärchen.“'},
  {icon:'🎚️', title:'Oktaven', text:'Tief → hoch: große (C) → kleine (c) → eingestrichene (c′) → zweigestrichene (c″).\nJe mehr Striche, desto höher. c′ = mittleres c.'},
  {icon:'⏱️', title:'Notenwerte', text:'Ganze = 4 Viertel (hohl, ohne Hals)\nHalbe = 2 Viertel (hohl, mit Hals)\nViertel = 1 (schwarz, mit Hals)\nAchtel = ½ (schwarz, Hals + Fähnchen)'},
  {icon:'🎩', title:'Ganze und halbe Pause', text:'„Die Ganze hängt, die Halbe liegt.“\nGanze Pause hängt unter der 4. Linie, halbe Pause liegt auf der 3. Linie wie ein Hut.'},
  {icon:'🥁', title:'Taktarten', text:'Obere Zahl = wie viele Schläge, untere 4 = Viertel.\n2/4: 1-2 (Marsch) · 3/4: 1-2-3 (Walzer) · 4/4: 1-2-3-4.\nDie 1 ist immer betont.'},
  {icon:'🎼', title:'Bach in einem Satz', text:'Johann Sebastian Bach, 1685 (Eisenach) – 1750 (Leipzig), Barock, Thomaskantor, Orgel-Meister.\nWerke: Johannespassion, Weihnachtsoratorium, Toccata und Fuge d-Moll.'},
  {icon:'🔤', title:'B-A-C-H als Melodie', text:'Bachs Name besteht nur aus Tonnamen: b – a – c – h. Bach hat das selbst in seiner „Kunst der Fuge“ versteckt.'},
];

// ─── Lernkarten ──────────────────────────────────────────────────────────────
var M_CARDS = [
  {id:'c-s1', topic:'stamm', f:'Die sieben Stammtöne', b:'c d e f g a h\n(die weißen Tasten)'},
  {id:'c-s2', topic:'stamm', f:'Kreuz ♯', b:'erhöht um einen Halbton\nName + „is“: cis, dis, fis, gis, ais'},
  {id:'c-s3', topic:'stamm', f:'B ♭', b:'erniedrigt um einen Halbton\nName + „es“: des, ges, ces'},
  {id:'c-s4', topic:'stamm', f:'e, a und h mit ♭', b:'es, as, b\n(die drei Ausnahmen)'},
  {id:'c-s5', topic:'stamm', f:'Chromatische Reihe aufwärts (mit ♯)', b:'c – cis – d – dis – e – f – fis – g – gis – a – ais – h – c'},
  {id:'c-s6', topic:'stamm', f:'Chromatische Reihe abwärts (mit ♭)', b:'c – h – b – a – as – g – ges – f – e – es – d – des – c'},
  {id:'c-s7', topic:'stamm', f:'Zwei Namen für eine schwarze Taste', b:'cis = des\ndis = es\nfis = ges\ngis = as\nais = b'},
  {id:'c-h1', topic:'schritt', f:'Halbtonschritt', b:'Von einer Taste zur direkt nächsten — der kleinste Abstand.\nZeichen im Heft: V'},
  {id:'c-h2', topic:'schritt', f:'Ganztonschritt', b:'= 2 Halbtonschritte (eine Taste liegt dazwischen).\nZeichen im Heft: ⊔'},
  {id:'c-h3', topic:'schritt', f:'Halbtonschritte bei den Stammtönen', b:'e – f und h – c\n(keine schwarze Taste dazwischen)'},
  {id:'c-o1', topic:'oktave', f:'Große Oktave', b:'C D E F G A H\n(Großbuchstaben, tief)'},
  {id:'c-o2', topic:'oktave', f:'Kleine Oktave', b:'c d e f g a h\n(kleine Buchstaben)'},
  {id:'c-o3', topic:'oktave', f:'Eingestrichene Oktave', b:'c′ d′ e′ f′ g′ a′ h′\n(ein Strich; c′ = mittleres c)'},
  {id:'c-o4', topic:'oktave', f:'Zweigestrichene Oktave', b:'c″ d″ e″ f″ g″ a″ h″\n(zwei Striche, hoch)'},
  {id:'c-b1', topic:'bass', f:'Bassschlüssel — anderer Name?', b:'F-Schlüssel: Die zwei Punkte umrahmen die 4. Linie = kleines f.'},
  {id:'c-b2', topic:'bass', f:'Bassschlüssel: Linien von unten', b:'G – H – d – f – a\n„Geh Hin, du faule Ameise!“'},
  {id:'c-b3', topic:'bass', f:'Bassschlüssel: Zwischenräume von unten', b:'A – c – e – g\n„Alle Clowns essen Gummibärchen.“'},
  {id:'c-b4', topic:'bass', f:'c′ im Bassschlüssel', b:'auf der 1. Hilfslinie OBEN\n(im Violinschlüssel auf der 1. Hilfslinie unten)'},
  {id:'c-w1', topic:'werte', f:'Ganze Note', b:'hohl, ohne Hals\n= 4 Viertel'},
  {id:'c-w2', topic:'werte', f:'Halbe Note', b:'hohl, mit Hals\n= 2 Viertel'},
  {id:'c-w3', topic:'werte', f:'Viertelnote', b:'schwarz, mit Hals\n= 1 Viertel'},
  {id:'c-w4', topic:'werte', f:'Achtelnote', b:'schwarz, Hals + Fähnchen\n= ½ Viertel (2 Achtel = 1 Viertel)'},
  {id:'c-w5', topic:'werte', f:'Ganze und halbe Pause', b:'Ganze Pause: hängt unter der 4. Linie.\nHalbe Pause: liegt auf der 3. Linie.\n„Die Ganze hängt, die Halbe liegt.“'},
  {id:'c-w6', topic:'werte', f:'Viertel- und Achtelpause', b:'Viertelpause: Zickzack-Blitz\nAchtelpause: wie eine 7 mit Punkt'},
  {id:'c-t1', topic:'takt', f:'Was bedeuten die Zahlen bei 3/4?', b:'Oben 3: drei Schläge pro Takt.\nUnten 4: gezählt wird in Vierteln.'},
  {id:'c-t2', topic:'takt', f:'2/4-Takt', b:'1 – 2 | 1 – 2\nz. B. Marsch'},
  {id:'c-t3', topic:'takt', f:'3/4-Takt', b:'1 – 2 – 3 | 1 – 2 – 3\nz. B. Walzer'},
  {id:'c-t4', topic:'takt', f:'4/4-Takt', b:'1 – 2 – 3 – 4\ndie meisten Lieder; eine ganze Note füllt ihn genau'},
  {id:'c-j1', topic:'bach', f:'Johann Sebastian Bach — Lebensdaten', b:'* 21.03.1685 in Eisenach\n† 28.07.1750 in Leipzig'},
  {id:'c-j2', topic:'bach', f:'Bachs Musikepoche', b:'Barock (ca. 1600 – 1750)'},
  {id:'c-j3', topic:'bach', f:'Zwei bekannte Werke von Bach', b:'Johannespassion\nWeihnachtsoratorium\nToccata und Fuge d-Moll\n(auch: Matthäuspassion, Brandenburgische Konzerte)'},
  {id:'c-j4', topic:'bach', f:'Bachs Lebensstationen', b:'Eisenach → Ohrdruf → Lüneburg → Arnstadt → Mühlhausen → Weimar → Köthen → Leipzig'},
  {id:'c-j5', topic:'bach', f:'Bach in Leipzig', b:'Ab 1723 Thomaskantor: Chorleiter und Musikdirektor an der Thomaskirche, 27 Jahre bis zum Tod.'},
  {id:'c-j6', topic:'bach', f:'Wofür war Bach zu Lebzeiten berühmt?', b:'Als großartiger Orgel- und Cembalospieler. Als Komponist erst lange nach seinem Tod.'},
  {id:'c-j7', topic:'bach', f:'Vivaldi', b:'Antonio Vivaldi (1678–1741), auch Barock.\n„Die vier Jahreszeiten“ (4 Violinkonzerte).'},
];
function cardBox(p, id){ return ((p.cards||{})[id]||{}).box || 0; }
function pickCards(p, n, topic){
  var pool = M_CARDS.filter(function(c){ return !topic || c.topic===topic; });
  return pool.map(function(c){ var s=(p.cards||{})[c.id]||{}; return {c:c, k:(s.box||0)*10 + (s.last||0)/1e12 + Math.random()*4}; })
    .sort(function(a,b){ return a.k-b.k; }).slice(0, n).map(function(x){ return x.c; });
}
function recordCard(p, id, known){
  var cards = Object.assign({}, p.cards);
  var cur = Object.assign({box:0}, cards[id]);
  cur.box = known ? Math.min(3, (cur.box||0)+1) : 0;
  cur.up = cur.box > (cur.max||0);
  cur.max = Math.max(cur.max||0, cur.box);
  cur.last = Date.now(); cur.n = (cur.n||0)+1;
  cards[id] = cur;
  return Object.assign({}, p, {cards:cards});
}

// ─── Übungsraum: Aufgaben-Generatoren ────────────────────────────────────────
// Jede Übung erzeugt Fragen im selben Format wie M_QUESTIONS.
function rnd(a, b){ return a + Math.floor(Math.random()*(b-a+1)); }
function noteFromDia(d, acc){ return noteStr(((d%7)+7)%7, Math.floor(d/7), acc||0); }

function genBass(){
  var d = rnd(16, 28);                    // E bis c′
  var n = noteFromDia(d), pn = parseNote(n);
  return {id:'gb-'+n, topic:'bass', t:'note', q:'Wie heißt diese Note im Bassschlüssel?', fig:{staff:{clef:'bass', items:[{n:n}]}},
    a:LET[pn.l], x:'Das ist '+noteName(pn, true)+' ('+noteSpoken(pn).trim()+').', play:[n]};
}
function genOktave(){
  var clef = Math.random()<0.5 ? 'bass' : 'treble';
  var d = clef==='bass' ? rnd(16, 28) : rnd(28, 40);
  var n = noteFromDia(d), pn = parseNote(n);
  var opts = [2,3,4,5].map(function(o){ return noteName({l:pn.l, o:o, acc:0}, true); });
  return {id:'go-'+n+clef, topic:'oktave', t:'mc', q:'Wie heißt diese Note genau (mit Oktave)?', fig:{staff:{clef:clef, items:[{n:n}]}},
    o:opts, a:[2,3,4,5].indexOf(pn.o), x:noteName(pn,true)+' = '+noteSpoken(pn).trim()+' ('+OCT_NAME[pn.o]+').', play:[n]};
}
var ACC_POOL = [[0,1],[1,1],[3,1],[4,1],[5,1],[1,-1],[2,-1],[4,-1],[5,-1],[6,-1],[3,-1],[0,-1],[2,1],[6,1],[2,-1],[5,-1],[6,-1]];
function genVorzeichen(){
  var x = pick(ACC_POOL), l = x[0], acc = x[1];
  var name = baseName(l, acc);
  var rare = ['eis','his','fes','ces'].indexOf(name)>=0;
  var why = acc>0 ? 'Kreuz → „-is“' : (l===6 ? 'Ausnahme: h + ♭ = b' : l===2||l===5 ? 'Ausnahme: nur „-s“' : 'B → „-es“');
  return {id:'gv-'+name, topic:'stamm', t:'type', q:'Wie heißt '+LET[l]+' mit '+(acc>0?'Kreuz (♯)':'B (♭)')+'?', a:[name], exact:true,
    x:LET[l]+(acc>0?' + ♯':' + ♭')+' = '+name+'. '+why+(rare?' ('+name+' ist dieselbe Taste wie '+namesOfPcWhite((SEMI[l]+acc+12)%12)+'.)':''), play:[noteStr(l, 4, acc)]};
}
function namesOfPcWhite(pc){ var i = SEMI.indexOf(pc); return i>=0 ? LET[i] : ''; }
var KEY_TARGETS = ['c','d','e','f','g','a','h','cis','des','dis','es','fis','ges','gis','as','ais','b','fis','b','es','as','cis'];
function genTaste(){
  var t = pick(KEY_TARGETS);
  return {id:'gk-'+t, topic:'stamm', t:'key', q:'Tippe auf ein '+t+'.', a:t, x:keyHint(t)};
}
function keyHint(name){
  var pc = pcOfName(name), other = namesOfPc(pc).filter(function(n){ return n!==name; });
  if([0,2,4,5,7,9,11].indexOf(pc)>=0) return name+' ist eine weiße Taste.';
  return name+' ist eine schwarze Taste'+(other.length?' — sie heißt auch '+other.join(' oder ')+'.':'.');
}
function genSchritt(){
  for(var tries=0; tries<50; tries++){
    var l1 = rnd(0,6), acc1 = pick([0,0,0,1,-1]);
    var want = pick([1,2]);
    var l2 = (l1+1)%7, o2 = l2===0 ? 5 : 4;
    var diff = (SEMI[l2] + (l2===0?12:0)) - SEMI[l1];
    var acc2 = want - diff + acc1;
    if(acc2<-1 || acc2>1) continue;
    var n1 = noteStr(l1, 4, acc1), n2 = noteStr(l2, o2, acc2);
    var a = baseName(l1,acc1), b = baseName(l2,acc2);
    if(['eis','his','fes','ces'].indexOf(a)>=0 || ['eis','his','fes','ces'].indexOf(b)>=0) continue;
    return {id:'gs-'+a+b, topic:'schritt', t:'mc', q:a+' – '+b+': Ganztonschritt oder Halbtonschritt?', fig:{keys:[n1,n2]},
      o:['Ganztonschritt','Halbtonschritt'], a:want===2?0:1, keepOrder:true,
      x:a+' – '+b+(want===2?' ist ein Ganztonschritt: Dazwischen liegt noch eine Taste.':' ist ein Halbtonschritt: direkt benachbarte Tasten.'), play:[n1, n2]};
  }
  return questionById('h4');
}
// Takte: Notenwerte (in Vierteln), die zusammen genau `beats` ergeben.
function fillMeasure(beats){
  var out = [], left = beats;
  while(left>0){
    var opts = [];
    if(left>=4 && beats===4 && out.length===0 && Math.random()<0.2){ out.push(4); break; }
    if(left>=2) opts.push(2, 2);
    if(left>=1) opts.push(1, 1, 1);
    if(left>=1) opts.push(0.5);
    var v = pick(opts);
    if(v===0.5){ out.push(0.5, 0.5); left -= 1; } else { out.push(v); left -= v; }
  }
  return out;
}
var V_OF = {4:'w', 2:'h', 1:'q', 0.5:'e'};
var V_NAME = {4:'ganze Note', 2:'halbe Note', 1:'Viertelnote', 0.5:'Achtelnote'};
var MELO = ['g4','a4','h4','c5','d5','e5','f4','e4'];
function measureItems(vals, restAt){
  return vals.map(function(v, i){ return restAt===i ? {r:V_OF[v]} : {n:pick(MELO), v:V_OF[v]}; });
}
function genTaktart(){
  var beats = pick([2,3,4]);
  var vals = fillMeasure(beats);
  var restAt = Math.random()<0.35 ? rnd(0, vals.length-1) : -1;
  var desc = vals.map(function(v,i){ return (restAt===i ? V_NAME[v].replace('note','pause').replace('Note','Pause') : V_NAME[v]); });
  return {id:'gt-'+vals.join('-'), topic:'takt', t:'mc', q:'Welche Taktart passt zu diesem Takt?', fig:{staff:{clef:'treble', items:measureItems(vals, restAt).concat([{bar:true}])}},
    o:['2/4','3/4','4/4'], a:beats-2, keepOrder:true, x:desc.join(' + ')+' = '+beats+' Viertel → '+beats+'/4-Takt.'};
}
function genFehlt(){
  for(var tries=0; tries<30; tries++){
    var beats = pick([2,3,4]);
    var vals = fillMeasure(beats);
    if(vals.length<2) continue;
    var k = rnd(0, vals.length-1), miss = vals[k];
    var items = measureItems(vals, -1);
    items[k] = {gap:true};
    return {id:'gf-'+vals.join('-')+'-'+k, topic:'takt', t:'mc', q:'Welcher Notenwert fehlt im '+beats+'/4-Takt an der Stelle „?“',
      fig:{staff:{clef:'treble', time:beats+'/4', items:items.concat([{bar:true}])}},
      o:['ganze Note','halbe Note','Viertelnote','Achtelnote'], a:[4,2,1,0.5].indexOf(miss), keepOrder:true,
      x:'Im '+beats+'/4-Takt müssen '+beats+' Viertel stehen. Es fehlt '+(miss===0.5?'eine Achtelnote (½ Viertel).':'eine '+V_NAME[miss]+' ('+miss+' Viertel).')};
  }
  return questionById('t1');
}
var SYMS = ['nw','nh','nq','ne','rw','rh','rq','re'];
function genWert(){
  var s = pick(SYMS);
  var same = SYMS.filter(function(x){ return x.charAt(0)===s.charAt(0); });
  var opts = shuffled(same);
  var beats = SYM_BEATS[s];
  return {id:'gw-'+s, topic:'werte', t:'mc', q:s.charAt(0)==='n' ? 'Welcher Notenwert ist das?' : 'Welches Pausenzeichen ist das?', fig:{sym:s},
    o:opts.map(function(x){ return SYM_NAME[x]; }), a:opts.indexOf(s),
    x:SYM_NAME[s]+' = '+(beats===0.5?'½ Viertel':beats+' Viertel')+'.'+(s==='rw'?' Sie hängt unter der 4. Linie.':s==='rh'?' Sie liegt auf der 3. Linie.':'')};
}

// n verschiedene Aufgaben aus einem Generator
function uniqueGen(gen, n){ return drillRound({n:n, gen:gen}); }

// Übungen: n = Aufgaben pro Runde, gen = Generator (oder Mischung)
var M_DRILLS = [
  {id:'bass', icon:'🎻', title:'Bassschlüssel lesen', sub:'Notennamen im F-Schlüssel', n:10, gen:genBass},
  {id:'oktave', icon:'🎚️', title:'Oktaven-Detektiv', sub:'G, g, g′ oder g″?', n:8, gen:genOktave},
  {id:'vorz', icon:'♯', title:'Kreuz & B', sub:'Wie heißt der Ton mit Vorzeichen?', n:10, gen:genVorzeichen},
  {id:'tasten', icon:'🎹', title:'Tasten-Finder', sub:'Tippe cis, b, es … auf dem Klavier', n:10, gen:genTaste},
  {id:'schritt', icon:'👣', title:'Ganz oder halb?', sub:'Ganz- und Halbtonschritte', n:10, gen:genSchritt},
  {id:'takt', icon:'🥁', title:'Takt-Werkstatt', sub:'Taktart erkennen, fehlende Note finden, Takte bauen', n:8, gen:function(i){ return i%3===2 ? {t:'build', id:'bld-'+i, topic:'takt', beats:pick([2,3,4])} : i%3===0 ? genTaktart() : genFehlt(); }},
  {id:'werte', icon:'⏱️', title:'Noten & Pausen', sub:'Notenwerte und Pausenzeichen erkennen', n:10, gen:genWert},
];
var DRILL_GOOD = 0.8;       // Runde zählt ab 80 % richtig
var DRILL_NEEDED = 3;       // 3 gute Runden = ⭐ gemeistert
function drillState(p, id){ return (p.drills && p.drills[id]) || {good:0, best:0, plays:0}; }
function drillRound(def){
  var out = [], seen = {};
  for(var i=0, tries=0; out.length<def.n && tries<200; tries++){
    var q = def.gen(i);
    if(seen[q.id] && tries<150) continue;
    seen[q.id] = 1; out.push(q); i++;
  }
  return out;
}

// ─── Spiele-Daten ────────────────────────────────────────────────────────────
// Notenwörter (Bassschlüssel): Wörter nur aus Tonnamen. b = h mit ♭.
var M_WORDS = ['bach','cafe','affe','chef','fade','hefe','haha','gag','dach','fach','bad','gabe','ebbe','fee','ehe','abba','egge','ade','gage'];
function wordNotes(word){
  return word.split('').map(function(ch){
    var l = ch==='b' ? 6 : LET.indexOf(ch);
    var d = pick([2,3]) * 7 + l;
    if(d<16) d += 7; if(d>28) d -= 7;
    return noteFromDia(d, ch==='b' ? -1 : 0);
  });
}
var M_MELODIES = [
  {id:'bach', title:'B-A-C-H', notes:['b','a','c','h'], tip:'Bachs Name als Melodie.'},
  {id:'entchen', title:'Alle meine Entchen', notes:['c','d','e','f','g','g','a','a','a','a','g','a','a','a','a','g','f','f','f','f','e','e','d','d','d','d','c']},
  {id:'haenschen', title:'Hänschen klein', notes:['g','e','e','f','d','d','c','d','e','f','g','g','g']},
  {id:'voegel', title:'Alle Vögel sind schon da (Anfang)', notes:['es','g','b','es','c','es','c','b'], tip:'Mit B-Tönen: es, as, b — wie auf eurem Arbeitsblatt.'},
  {id:'mickey', title:'Eine kleine Mickymaus (Anfang)', notes:['g','e','g','e','g','g','e']},
];
var M_BACHWEG = [
  {city:'Eisenach', year:'1685', what:'Geburt'},
  {city:'Ohrdruf', year:'1695', what:'beim Bruder'},
  {city:'Lüneburg', year:'1700', what:'Schule'},
  {city:'Arnstadt', year:'1703', what:'Organist'},
  {city:'Mühlhausen', year:'1707', what:'Organist'},
  {city:'Weimar', year:'1708', what:'Konzertmeister'},
  {city:'Köthen', year:'1717', what:'Kapellmeister'},
  {city:'Leipzig', year:'1723', what:'Thomaskantor'},
];

// ─── Fortschritt ─────────────────────────────────────────────────────────────
var UNLOCK_PCT = 75;
function emptyProgress(){ return {v:1, ts:0, st:{}, q:{}, drills:{}, games:{}, cards:{}, test:{unlocked:false, attempts:[]}, bonus:{}}; }
//   Geschichte 35 % · Übungsraum 35 % · Wissen 30 % (Fragen 60 / Karten 40)
function musikProgress(p){
  p = p || emptyProgress();
  var st = M_STATIONS.filter(function(s){ return p.st && p.st[s.n] && p.st[s.n].done; }).length / M_STATIONS.length;
  var dr = M_DRILLS.reduce(function(sum, d){ return sum + Math.min(drillState(p, d.id).good, DRILL_NEEDED)/DRILL_NEEDED; }, 0) / M_DRILLS.length;
  var qk = M_QUESTIONS.reduce(function(sum, q){ var s = (p.q && p.q[q.id]) || {}; return sum + Math.min(s.ok||0, 2)/2; }, 0) / M_QUESTIONS.length;
  var ck = M_CARDS.reduce(function(sum, c){ return sum + Math.min(cardBox(p, c.id), 2)/2; }, 0) / M_CARDS.length;
  var know = qk*0.6 + ck*0.4;
  var pct = Math.round(st*35 + dr*35 + know*30);
  return {pct:pct, story:Math.round(st*100), drills:Math.round(dr*100), knowledge:Math.round(know*100),
    unlocked: true, // Probe-Arbeit seit 07.12.2026 immer offen; die 100 Bonuspunkte gibt es weiter erst ab UNLOCK_PCT
    reached: !!(p.test && p.test.unlocked) || pct>=UNLOCK_PCT};
}
function pickQuestions(p, n, topic){
  var pool = M_QUESTIONS.filter(function(q){ return !topic || q.topic===topic; });
  return pool.map(function(q){
    var s = (p.q && p.q[q.id]) || {};
    return {q:q, k:Math.min(s.ok||0,3)*10 - (s.bad||0)*3 + (s.last||0)/1e12 + Math.random()*6};
  }).sort(function(a,b){ return a.k-b.k; }).slice(0, n).map(function(x){ return x.q; });
}
function recordQuestion(p, id, ok){
  var q = Object.assign({}, p.q || {});
  var s = Object.assign({ok:0, bad:0}, q[id] || {});
  if(ok) s.ok++; else s.bad++;
  s.last = Date.now(); q[id] = s;
  return Object.assign({}, p, {q:q});
}

function lsKey(pid){ return 'musik_progress_'+pid; }
function loadLocal(pid){ try { var j = JSON.parse(localStorage.getItem(lsKey(pid))||'null'); return j && j.v ? j : null; } catch(e){ return null; } }
function musikLoad(pid){
  var local = loadLocal(pid);
  return sbGet('settings', 'key=eq.'+lsKey(pid)+'&select=value').then(function(d){
    var remote = null;
    if(Array.isArray(d) && d[0]){ try { remote = JSON.parse(d[0].value); } catch(e){} }
    var best = (remote && (!local || (remote.ts||0) >= (local.ts||0))) ? remote : local;
    return Object.assign(emptyProgress(), best || {});
  }).catch(function(){ return Object.assign(emptyProgress(), local || {}); });
}
function musikSave(pid, p, keepalive){
  var data = Object.assign({}, p, {ts: Date.now()});
  try { localStorage.setItem(lsKey(pid), JSON.stringify(data)); } catch(e){}
  var UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if(!UUID.test(String(pid))) return Promise.resolve(false);
  try {
    return fetch(SB_URL+'/rest/v1/settings', {
      method:'POST', headers:Object.assign({}, HW_POST, {'Prefer':'resolution=merge-duplicates,return=minimal'}),
      body:JSON.stringify({key:lsKey(pid), value:JSON.stringify(data), updated_at:new Date().toISOString()}),
      mode:'cors', credentials:'omit', keepalive:!!keepalive
    }).then(function(r){ return r.ok; }).catch(function(){ return false; });
  } catch(e){ return Promise.resolve(false); }
}

export {
  LET, SEMI, OCT_NAME, CLEF_BOTTOM, VALUES, SYM_NAME, SYM_BEATS, V_NAME,
  parseNote, noteStr, diaOf, midiOf, freqOf, baseName, noteName, noteSpoken, pcOfName, namesOfPc,
  mNorm, mCheck, checkTyped, musikGrade, shuffled, pick,
  M_TOPICS, M_QUESTIONS, M_TYPED, TYPED_AFTER, typedVariant, questionById, M_STATIONS, M_TIPS,
  M_CARDS, cardBox, pickCards, recordCard,
  M_DRILLS, DRILL_GOOD, DRILL_NEEDED, drillState, drillRound,
  genBass, genOktave, genVorzeichen, genTaste, genSchritt, genTaktart, genFehlt, genWert, fillMeasure,
  M_WORDS, wordNotes, uniqueGen, M_MELODIES, M_BACHWEG,
  UNLOCK_PCT, emptyProgress, musikProgress, pickQuestions, recordQuestion, musikLoad, musikSave,
};
