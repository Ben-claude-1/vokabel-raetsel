// 🎄 Adventskalender: jeden Tag ein Türchen mit Bonuspunkten und einem Bild
// von Henry (dem Hund der Familie). Die Bilder sind lokal mit FLUX erzeugt
// (scripts/advent/henry_bilder.py) und liegen unter img/henry/NN.jpg.
//
// Klein gehalten: die Startseite braucht nur adventActive/adventToday für die
// Kachel; die Oberfläche (ui/advent.jsx) wird erst beim Öffnen geladen.
import { sbGet } from './api.js';
import { HW_POST, SB_URL } from './config.js';
import { idHash } from './navi-meta.js';

var ADVENT_YEAR = 2026;

// Punkte und ein Satz von Henry je Tag. Nikolaus und Heiligabend gibt es mehr.
var ADVENT_DAYS = [
  null,
  {pts:20, txt:'Henry hat seine Mütze schon auf. Los geht’s mit dem Advent!'},
  {pts:20, txt:'Psst … Henry macht ein Nickerchen im Körbchen.'},
  {pts:20, txt:'Schnee! Henry hüpft durch die Flocken.'},
  {pts:20, txt:'Henry bringt dir ein Geschenk. Für dich!'},
  {pts:20, txt:'Kuschelpulli-Tag: Henry friert heute bestimmt nicht.'},
  {pts:50, txt:'Nikolaus! Henry hat schon in deinen Stiefel geschaut.'},
  {pts:20, txt:'Bauch kraulen, bitte! Henry liegt unterm Baum.'},
  {pts:20, txt:'Henry ist heute Weihnachtself. Hörst du das Glöckchen?'},
  {pts:20, txt:'Henry hat einen neuen Freund: den Schneemann.'},
  {pts:20, txt:'Eine Zuckerstange! Henry gibt sie nicht mehr her.'},
  {pts:20, txt:'Henry spielt Rentier. Steht ihm, oder?'},
  {pts:30, txt:'Plätzchen? Henry guckt ganz unschuldig …'},
  {pts:20, txt:'Ups – Henry hat sich in der Lichterkette verheddert.'},
  {pts:20, txt:'Henry wärmt sich am Kamin die Pfoten.'},
  {pts:20, txt:'Schlittenfahrt! Henrys Ohren fliegen im Wind.'},
  {pts:20, txt:'Mit Schal geht Henry heute Gassi.'},
  {pts:20, txt:'Kakao-Zeit. Henry passt auf die Marshmallows auf.'},
  {pts:30, txt:'Henry ist heute selbst ein Geschenk – mit Schleife!'},
  {pts:20, txt:'Henry fängt eine Schneeflocke mit der Nase.'},
  {pts:20, txt:'Henry schläft zwischen den Geschenken. Nicht wecken!'},
  {pts:20, txt:'War Henry das mit dem Geschenkpapier? Natürlich nicht.'},
  {pts:20, txt:'Henry trägt den Stern. Nur noch 3 Tage!'},
  {pts:30, txt:'Henry bringt den Wunschzettel zum Briefkasten.'},
  {pts:100, txt:'Frohe Weihnachten von Henry! 🎄'},
];

function henryImg(day){ return 'img/henry/' + (day<10?'0':'') + day + '.jpg'; }

// Welches Türchen heute höchstens aufgeht: im Dezember das Datum (bis 24),
// danach bis zum 6. Januar alle 24 zum Nachholen und Anschauen. Sonst 0.
function adventToday(now){
  var d = now || new Date();
  if(d.getFullYear()===ADVENT_YEAR && d.getMonth()===11) return Math.min(24, d.getDate());
  if(d.getFullYear()===ADVENT_YEAR+1 && d.getMonth()===0 && d.getDate()<=6) return 24;
  return 0;
}
// Der Kalender ist nur für Emma (und Bens Testkonto, Admins) — eigene Liste, nicht die der Klassenarbeiten.
var ADVENT_PLAYERS = ['1vrfmx4', 'yj0crp'];
function adventAllowed(player){
  if(!player) return false;
  return !!player.is_admin || ADVENT_PLAYERS.indexOf(idHash(String(player.id))) >= 0;
}
function adventActive(player, now){ return adventAllowed(player) && adventToday(now) > 0; }

// Stand: settings-Zeile `advent_<Jahr>_<Spieler>` = {opened:{"6":Zeitstempel}}.
// Der Server ist maßgeblich, damit ein Türchen auf zwei Geräten nicht zweimal
// Punkte gibt; localStorage hält den letzten Stand für den schnellen Start.
function key(pid){ return 'advent_' + ADVENT_YEAR + '_' + pid; }
function loadLocal(pid){ try { return JSON.parse(localStorage.getItem(key(pid))||'null'); } catch(e){ return null; } }
function adventLocal(pid){ var l = loadLocal(pid); return (l && l.opened) || {}; }
function merge(a, b){ var o = Object.assign({}, a||{}); Object.keys(b||{}).forEach(function(k){ if(!o[k]) o[k] = b[k]; }); return o; }

function adventLoad(pid){
  var local = adventLocal(pid);
  return sbGet('settings', 'key=eq.' + key(pid) + '&select=value').then(function(d){
    var remote = {};
    if(Array.isArray(d) && d[0]){ try { remote = (JSON.parse(d[0].value)||{}).opened || {}; } catch(e){} }
    return merge(remote, local);
  }).catch(function(){ return local; });
}

function adventSave(pid, opened){
  try { localStorage.setItem(key(pid), JSON.stringify({opened:opened})); } catch(e){}
  var UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if(!UUID.test(String(pid))) return Promise.resolve(false);
  return fetch(SB_URL + '/rest/v1/settings', {
    method:'POST', headers:Object.assign({}, HW_POST, {'Prefer':'resolution=merge-duplicates,return=minimal'}),
    body:JSON.stringify({key:key(pid), value:JSON.stringify({opened:opened}), updated_at:new Date().toISOString()}),
    mode:'cors', credentials:'omit'
  }).then(function(r){ return r.ok; }).catch(function(){ return false; });
}

// Türchen öffnen: frisch vom Server lesen, nur wenn es dort noch zu ist,
// speichern und die Punkte melden. Liefert {opened, pts} (pts=0: war schon offen).
function adventOpen(pid, day, now){
  if(day < 1 || day > adventToday(now)) return Promise.resolve(null);
  return adventLoad(pid).then(function(opened){
    if(opened[day]) return {opened:opened, pts:0};
    var next = Object.assign({}, opened); next[day] = Date.now();
    return adventSave(pid, next).then(function(){ return {opened:next, pts:ADVENT_DAYS[day].pts}; });
  });
}

// Feste, gemischte Reihenfolge der Türchen im Raster (wie ein echter Kalender).
var ADVENT_ORDER = [7,15,2,22,11,19,4,24,13,1,17,9,20,6,14,3,23,10,18,5,12,21,8,16];

export { ADVENT_DAYS, ADVENT_ORDER, ADVENT_YEAR, adventActive, adventAllowed, adventLoad, adventLocal, adventOpen, adventToday, henryImg };
