// NAVI: Termin der Klassenarbeit und wer das Fach sieht. Bewusst eine eigene
// kleine Datei, damit die Startseite nicht den ganzen NAVI-Inhalt mitlädt.

var NAVI_TEST_DATE = '2026-12-08';
// Wer das Fach sieht: Emma, Hannah, Bens Testkonto und Admins. Das Repo ist öffentlich,
// darum stehen hier nur Prüfwerte (FNV-1a, Basis 36) der Spieler-IDs.
var NAVI_PLAYERS = ['1vrfmx4', 'yj0crp', '1jnxmum'];
function idHash(s){ var x=2166136261; for(var i=0;i<s.length;i++){ x^=s.charCodeAt(i); x=Math.imul(x,16777619)>>>0; } return x.toString(36); }
function naviAllowed(player){
  if(!player) return false;
  return !!player.is_admin || NAVI_PLAYERS.indexOf(idHash(String(player.id))) >= 0;
}
function daysUntilTest(){
  var p = NAVI_TEST_DATE.split('-');
  var t = new Date(+p[0], +p[1]-1, +p[2]); var d = new Date(); d.setHours(0,0,0,0);
  return Math.round((t - d) / 86400000);
}

export { idHash, NAVI_TEST_DATE, NAVI_PLAYERS, naviAllowed, daysUntilTest };
