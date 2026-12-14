// Klassenarbeiten: welche Arbeiten anstehen und wer sie sieht. Klein gehalten,
// damit die Startseite nicht die Inhalte der Fächer mitlädt (die kommen erst
// beim Öffnen des Fachs als eigenes Paket).
//
// Jede Arbeit ist eine eigene Mini-App mit rotem Faden (Geschichte mit Fragen,
// Spiele, Lernkarten, Probe-Klassenarbeit). Die Freigabe läuft wie bei NaWi
// über Prüfwerte der Spieler-IDs — das Repo ist öffentlich.
import { NAVI_TEST_DATE, naviAllowed } from './navi-meta.js';

var KA_SUBJECTS = [
  {id:'navi', screen:'navi', icon:'🫀', subject:'NaWi', topic:'Atmung, Blut & Kreislauf', date:NAVI_TEST_DATE,
    c1:'#be123c', c2:'#7f1d1d', progressKey:'navi_progress_'},
  {id:'musik', screen:'musik', icon:'🎵', subject:'Musik', topic:'Noten, Takt & Bach', date:'2026-12-15', tentative:true,
    c1:'#6d28d9', c2:'#3b0764', progressKey:'musik_progress_'},
  // Termin der 1. Lernkontrolle steht nicht auf der Checkliste: Platzhalter, bis er bekannt ist.
  {id:'geschichte', screen:'geschichte', icon:'🏺', subject:'Geschichte', topic:'Frühzeit des Menschen', date:'2026-12-17', tentative:true,
    c1:'#b45309', c2:'#78350f', progressKey:'geschichte_progress_'},
  // Kein Termin: Dauer-Übungsbereich (Grammatik aus den Arbeitsblättern), steht hinter den Arbeiten.
  {id:'deutsch', screen:'deutsch', icon:'📘', subject:'Deutsch', topic:'Grammatik · Kommaregeln', date:null,
    c1:'#2563eb', c2:'#1e3a8a', progressKey:'deutsch_progress_'},
];

function kaDaysUntil(date){
  if(!date) return null;
  var p = date.split('-');
  var t = new Date(+p[0], +p[1]-1, +p[2]); var d = new Date(); d.setHours(0,0,0,0);
  return Math.round((t - d) / 86400000);
}
function kaDateText(date){ if(!date) return ''; var p = date.split('-'); return p[2]+'.'+p[1]+'.'; }
function kaAllowed(player){ return naviAllowed(player); }

// Fächer für die Auswahl: anstehende zuerst (nächste oben), vorbei ans Ende,
// Fächer ohne Termin (reines Üben) ganz unten.
function kaList(){
  return KA_SUBJECTS.slice().sort(function(a, b){
    if(!a.date || !b.date) return (a.date ? 0 : 1) - (b.date ? 0 : 1);
    var da = kaDaysUntil(a.date), db = kaDaysUntil(b.date);
    if((da<0) !== (db<0)) return da<0 ? 1 : -1;
    return da<0 ? db-da : da-db;
  });
}
function kaNext(){ var l = kaList(); return l.length && l[0].date && kaDaysUntil(l[0].date)>=0 ? l[0] : null; }
function kaSubject(id){ for(var i=0;i<KA_SUBJECTS.length;i++) if(KA_SUBJECTS[i].id===id) return KA_SUBJECTS[i]; return null; }

export { KA_SUBJECTS, kaAllowed, kaDateText, kaDaysUntil, kaList, kaNext, kaSubject };
