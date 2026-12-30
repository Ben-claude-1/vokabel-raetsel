// Das Tagesziel.
//
// Drei Bereiche mit eigener Zeit — 5 Minuten Grammatik, 10 Minuten Englisch,
// 10 Minuten Spanisch. Zwei Regeln kommen dazu:
//
//   Belohnung   Richtige Antworten verkürzen die Zeit — aber gewichtet nach
//               Schwierigkeit (CREDIT in core/leitner.js): in Topf 1 stehen vier
//               Möglichkeiten zur Auswahl, da ist auch Raten oft richtig; frei
//               abgerufen wird erst ab Topf 3, am meisten sagt die Wiederholung
//               nach Tagen ohne Kontakt. 40 Gutschriftpunkte sind eine Minute,
//               höchstens bis auf die halbe Zeit — in genau dem Bereich, in dem
//               sie anfielen.
//   Ehrlichkeit Ein Tag zählt nur mit genug echten Antworten. Reines
//               Durchklicken („nicht gewusst") lässt die Zeit laufen, ohne dass
//               gelernt wird; am 12.08.2026 waren 83 von 86 Antworten so
//               entstanden. Falsche Antworten schaden dagegen nie — bestraft
//               wird nur, wer es gar nicht versucht.
//
// Alles rechnet auf `learn_sessions`: Minuten, richtige Antworten und
// Überspringer fallen beim Spielen ohnehin an.

import { dayKey } from './util.js';
import { playerLangs } from './scope.js';

var AREAS = [
  {key:'grammatik', icon:'✏️',  label:'Grammatik', min:5,  lang:null},
  {key:'englisch',  icon:'🇬🇧', label:'Englisch',  min:10, lang:'en'},
  {key:'spanisch',  icon:'🇪🇸', label:'Spanisch',  min:10, lang:'es'},
  {key:'latein',    icon:'🏛️', label:'Latein',    min:10, lang:'la'},
];

// Die Bereiche, die für ein Kind gelten: Grammatik für alle, dazu die Sprachen
// aus players.languages (Nino: Englisch + Latein, kein Spanisch).
function areasFor(player){
  var langs = playerLangs(player);
  return AREAS.filter(function(a){ return !a.lang || langs.indexOf(a.lang) >= 0; });
}

// 40 Punkte = 1 Minute. In Zahlen für eine Minute Gutschrift:
//   Topf 1 (Auswahl) 40 · Topf 2 20 · Topf 3 10 · Topf 4 8 · Topf 5 ~7
//   Wiederholung ohne Tipp 5
var CREDIT_PER_MIN = 40;
var MIN_ANSWERS = 20;       // so viele Antworten braucht ein Tag mindestens
var MAX_SKIP_SHARE = 0.5;   // höchstens die Hälfte davon darf „nicht gewusst" sein

// Ab hier gilt diese Regel. Für frühere Tage bleibt es bei der alten
// Zeitschranke, sonst würde die Umstellung die Streak-Historie entwerten.
var GOAL_RULE_FROM = '2026-08-13';
var LEGACY_GOAL_SEC = 900;  // davor: 15 Minuten am Tag, ohne Bedingung

// Zu welchem Bereich zählt eine Sitzung? Grammatik über das Spiel (es gibt sie
// nur auf Englisch, soll aber die Englisch-Zeit nicht füllen), alles andere
// über die Sprache.
// Vorbereitung auf Klassenarbeiten (NaWi, Musik, Geschichte) ist Lernzeit,
// gehört aber zu keiner Sprache: Sie landet im Topf 'ka' und füllt im
// Tagesziel die Bereiche auf, in denen noch Zeit fehlt (siehe dayGoalState).
var KA_GAMES = {navi:1, musik:1, geschichte:1, deutsch:1, wdh:1};
function areaOfSession(s, runLang){
  if(!s) return null;
  if(s.game === 'grammatik') return 'grammatik';
  if(KA_GAMES[s.game]) return 'ka';
  var lang = s.language || (runLang && runLang[s.run_id]) || null;
  if(lang === 'en') return 'englisch';
  if(lang === 'es') return 'spanisch';
  if(lang === 'la') return 'latein';
  return null;
}

// Rohzahlen je Tag aus den Sitzungen. `runLang` (optional) ordnet alte
// Sitzungen ohne Sprache über ihren Leiterspiel-Run zu.
function buildDayStats(sessions, runLang){
  var out = {};
  (sessions||[]).forEach(function(s){
    if(!s || !s.started_at) return;
    var k = dayKey(new Date(s.started_at));
    var d = out[k] || (out[k] = {sec:0, secBy:{}, corBy:{}, creBy:{}, ans:0, cor:0, skip:0, credit:0});
    var sec = s.active_seconds||0;
    d.sec += sec;
    var korrekt = s.correct_count||0, falsch = s.wrong_count||0, skip = s.skipped_count||0;
    d.ans += korrekt + falsch; d.cor += korrekt; d.skip += skip;
    // Ältere Sitzungen ohne Gewichtung: eine richtige Antwort zählt wie eine
    // frei getippte, sonst verlöre der Altbestand seine Gutschrift.
    var credit = s.credit_points!=null ? s.credit_points : korrekt*4;
    d.credit += credit;
    var a = areaOfSession(s, runLang);
    if(a){
      d.secBy[a] = (d.secBy[a]||0) + sec;
      d.corBy[a] = (d.corBy[a]||0) + korrekt;
      d.creBy[a] = (d.creBy[a]||0) + credit;
    }
  });
  return out;
}

// Zeitziel eines Bereichs nach Abzug der Belohnung.
function areaGoalMin(area, credit){
  var gespart = Math.floor((credit||0)/CREDIT_PER_MIN);
  var maxGespart = Math.floor(area.min/2);      // nie unter die Hälfte
  return area.min - Math.min(gespart, maxGespart);
}

// Stand eines Tages: je Bereich Ziel und Ist, dazu die Ehrlichkeits-Bedingung.
function dayGoalState(st, areaList){
  st = st || {sec:0, secBy:{}, corBy:{}, creBy:{}, ans:0, skip:0, credit:0};
  var kaLeft = (st.secBy||{}).ka||0;   // Klassenarbeits-Vorbereitung, frei verteilbar
  var areas = (areaList || areasFor(null)).map(function(a){
    var cor = (st.corBy||{})[a.key]||0;
    var cre = (st.creBy||{})[a.key]||0;
    var goal = areaGoalMin(a, cre);
    var sec = (st.secBy||{})[a.key]||0;
    var use = Math.min(kaLeft, Math.max(0, goal*60 - sec));
    kaLeft -= use;
    var have = Math.floor((sec+use)/60);
    return {key:a.key, icon:a.icon, label:a.label, lang:a.lang, goal:goal, have:have,
            done:have>=goal, saved:a.min-goal, correct:cor, credit:cre, kaMin:Math.floor(use/60)};
  });
  var ans = st.ans||0, skip = st.skip||0;
  var genug = ans >= MIN_ANSWERS;
  var ehrlich = ans>0 ? (skip/ans) <= MAX_SKIP_SHARE : false;
  return {
    areas: areas,
    goalMin: areas.reduce(function(s,a){ return s+a.goal; }, 0),
    haveMin: Math.floor((st.sec||0)/60),
    zeitFertig: areas.every(function(a){ return a.done; }),
    answers: ans, skipped: skip, genugAntworten: genug, ehrlich: ehrlich,
    erfuellt: areas.every(function(a){ return a.done; }) && genug && ehrlich,
  };
}

// Woran es heute noch hakt — ein Satz für die Startseite.
function dayGoalHint(state){
  if(!state) return '';
  if(state.erfuellt) return '✅ Tagesziel erreicht!';
  var offen = state.areas.filter(function(a){ return !a.done; });
  if(offen.length){
    return offen.map(function(a){ return a.icon+' '+(a.goal-a.have)+' Min'; }).join(' · ')+' fehlen';
  }
  if(!state.genugAntworten) return 'Zeit ist voll — jetzt noch ein paar Vokabeln beantworten';
  if(!state.ehrlich) return 'Zu viel übersprungen — schau nochmal richtig hin';
  return '';
}

// Zählt ein Tag für die Streak? Vor der Umstellung nach der alten Zeitschranke.
function dayCounts(day, st, areaList){
  if(!st) return false;
  if(day && day < GOAL_RULE_FROM) return (st.sec||0) >= LEGACY_GOAL_SEC;
  return dayGoalState(st, areaList).erfuellt;
}

function calcStreakFromStats(stats, areaList){
  var today = new Date(); today.setHours(0,0,0,0);
  var todayKey = dayKey(today);
  var streak = dayCounts(todayKey, (stats||{})[todayKey], areaList) ? 1 : 0;
  var d = new Date(today); d.setDate(d.getDate()-1);
  for(var i=0; i<365; i++){
    var k = dayKey(d);
    if(dayCounts(k, (stats||{})[k], areaList)){ streak++; d.setDate(d.getDate()-1); }
    else break;
  }
  return streak;
}

export { AREAS, CREDIT_PER_MIN, MIN_ANSWERS, MAX_SKIP_SHARE, GOAL_RULE_FROM, LEGACY_GOAL_SEC,
  KA_GAMES, areasFor, areaOfSession, buildDayStats, areaGoalMin, dayGoalState, dayGoalHint, dayCounts, calcStreakFromStats };
