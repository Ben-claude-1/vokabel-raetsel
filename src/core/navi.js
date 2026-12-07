// NAVI (Biologie Klasse 7) — „Atmung, Blut und Kreislaufsystem".
//
// Eigenes Fach neben den Sprachen, ohne Kapitel/Leiterspiel. Alles, was die
// Klassenarbeit am 08.12.2026 abfragt, steht hier als Daten: die Geschichte
// „Die Reise von Eri" (8 Stationen mit eingestreuten Fragen), der Fragen-Pool
// für den Wissens-Check, Merk-Tricks, Mini-Spiele und die Probe-Klassenarbeit.
// Die Beschriftungs-Bilder (mit Koordinaten) liegen in ui/navi-figures.jsx.
//
// Inhalte stammen aus den Arbeitsblättern. Drei Stellen in den Sachtexten der
// Blätter sind fachlich falsch (rechter Vorhof → „linke" Kammer, Taschenklappen
// an der „rechten" Kammer zur Aorta, Lungenvene → „rechte" Herzhälfte) — hier
// steht jeweils die richtige Fassung.
//
// Fortschritt: settings-Zeile `navi_progress_<playerId>` (JSON-Text) plus
// localStorage als schneller Zwischenstand. Punkte nur additiv über
// onUpdateScore der Shell.

import { HW_POST, SB_URL } from './config.js';
import { sbGet } from './api.js';
import { NAVI_PLAYERS, NAVI_TEST_DATE, daysUntilTest, naviAllowed } from './navi-meta.js';

// Termin und Freigabe stehen in navi-meta.js (klein, lädt schon die Startseite).

// ─── Antworten prüfen ────────────────────────────────────────────────────────
// Klein, ohne Umlaut-Unterschiede, ohne Klammern/Satzzeichen. Tippfehler werden
// je nach Wortlänge toleriert (Levenshtein), Fachbegriffe haben Synonyme.
function naviNorm(s){
  return String(s||'').toLowerCase()
    .replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss')
    .replace(/₂/g,'2').replace(/₆/g,'6').replace(/₁/g,'1')
    .replace(/[-–—_/.,;:!?"'()]/g,' ').replace(/\s+/g,' ').trim();
}
function lev(a, b){
  if(a===b) return 0;
  var m=a.length, n=b.length; if(!m) return n; if(!n) return m;
  var prev=[], cur=[], i, j;
  for(j=0;j<=n;j++) prev[j]=j;
  for(i=1;i<=m;i++){
    cur=[i];
    for(j=1;j<=n;j++) cur[j]=Math.min(prev[j]+1, cur[j-1]+1, prev[j-1]+(a[i-1]===b[j-1]?0:1));
    prev=cur;
  }
  return prev[n];
}
function tolerance(len){ return len<=4 ? 0 : len<=8 ? 1 : 2; }
// answers: String oder Liste erlaubter Antworten. Liefert 'ok' | 'typo' | false.
function naviCheck(input, answers){
  var x = naviNorm(input); if(!x) return false;
  var list = Array.isArray(answers) ? answers : [answers];
  var best = false;
  for(var i=0;i<list.length;i++){
    var a = naviNorm(list[i]);
    if(x===a || x.replace(/ /g,'')===a.replace(/ /g,'')) return 'ok';
    if(lev(x.replace(/ /g,''), a.replace(/ /g,'')) <= tolerance(a.length)) best = 'typo';
  }
  return best;
}
// Freitext-Erklärung: jede Gruppe ist eine Liste von Wortstämmen, von denen
// einer vorkommen muss. Liefert die Zahl getroffener Gruppen.
function naviKeywords(input, groups){
  var x = ' '+naviNorm(input)+' ';
  var hits = groups.map(function(g){ return g.some(function(w){ return x.indexOf(naviNorm(w))>=0; }); });
  return {hits: hits, count: hits.filter(Boolean).length};
}

// ─── Themen ──────────────────────────────────────────────────────────────────
var NAVI_TOPICS = {
  luft:   {icon:'💨', label:'Luft & Atemgase'},
  weg:    {icon:'👃', label:'Weg der Luft'},
  atmung: {icon:'🫁', label:'Brust- & Bauchatmung'},
  gas:    {icon:'🔄', label:'Gasaustausch'},
  zell:   {icon:'⚡', label:'Zellatmung'},
  herz:   {icon:'❤️', label:'Das Herz'},
  kreis:  {icon:'🔁', label:'Blutkreislauf'},
  gefaess:{icon:'🩸', label:'Arterien, Venen, Kapillaren'},
  blut:   {icon:'🧪', label:'Das Blut'},
};

// ─── Fragen-Pool (Wissens-Check) ─────────────────────────────────────────────
// t: 'mc' (o = Optionen, a = Index), 'tf' (a = true/false), 'type' (a = Liste
// erlaubter Antworten), 'order' (a = richtige Reihenfolge). x = Erklärung.
var NAVI_QUESTIONS = [
  // Luft
  {id:'l1', topic:'luft', t:'mc', q:'Welches Gas macht den größten Teil der Luft aus?', o:['Sauerstoff','Stickstoff','Kohlenstoffdioxid','Argon'], a:1, x:'Stickstoff: rund 78 %. Sauerstoff nur rund 21 %.'},
  {id:'l2', topic:'luft', t:'mc', q:'Wie viel Sauerstoff steckt in der eingeatmeten Luft?', o:['rund 4 %','rund 16 %','rund 21 %','rund 78 %'], a:2, x:'Eingeatmet: 21 % Sauerstoff (genau 20,95 %). Ausgeatmet nur noch rund 16 %.'},
  {id:'l3', topic:'luft', t:'mc', q:'Wie viel Kohlenstoffdioxid ist in der AUSgeatmeten Luft?', o:['0,04 %','rund 4 %','rund 16 %','rund 21 %'], a:1, x:'Ausgeatmet rund 4 % CO₂ — das ist 100-mal so viel wie in der Frischluft (0,04 %).'},
  {id:'l4', topic:'luft', t:'type', q:'Atemgase gibt es zwei: Sauerstoff atmen wir ein. Welches Atemgas atmen wir vermehrt AUS?', a:['Kohlenstoffdioxid','Kohlendioxid','CO2'], x:'Atemgase sind Sauerstoff (rein) und Kohlenstoffdioxid (raus). Vergiss in der Arbeit das CO₂ nicht!'},
  {id:'l5', topic:'luft', t:'tf', q:'Stickstoff brennt gut und hilft beim Feuermachen.', a:false, x:'Falsch: Stickstoff ist nicht brennbar und erstickt Flammen.'},
  {id:'l6', topic:'luft', t:'tf', q:'Kohlenstoffdioxid ist das „Abgas", das beim Gewinnen von Energie aus der Nahrung entsteht.', a:true, x:'Richtig — es entsteht in den Zellen bei der Zellatmung.'},
  {id:'l7', topic:'luft', t:'tf', q:'Ausgeatmete Luft enthält gar keinen Sauerstoff mehr.', a:false, x:'Falsch: noch rund 16 % — deshalb funktioniert Mund-zu-Mund-Beatmung.'},
  {id:'l8', topic:'luft', t:'tf', q:'Sauerstoff brennt selbst wie ein Brennstoff.', a:false, x:'Falsch: Sauerstoff brennt nicht selbst, er FÖRDERT aber die Verbrennung. Glimmspanprobe: Ein glimmender Holzspan flammt in Sauerstoff wieder auf.'},
  // Weg der Luft
  {id:'w1', topic:'weg', t:'order', q:'Bring den Weg der Luft in die richtige Reihenfolge.', a:['Nase','Rachen','Luftröhre','Bronchien','Bronchiolen','Lungenbläschen'], x:'Nase → Rachen → Luftröhre → Bronchien → Bronchiolen → Lungenbläschen (Alveolen).'},
  {id:'w2', topic:'weg', t:'mc', q:'Was passiert mit der Luft in der Nase?', o:['Sie wird gekühlt und getrocknet','Sie wird angefeuchtet, erwärmt und gereinigt','Sie wird in Sauerstoff umgewandelt','Nichts'], a:1, x:'Anfeuchten, Anwärmen, Reinigen — darum ist Nasenatmung besser als Mundatmung.'},
  {id:'w3', topic:'weg', t:'type', q:'Wie heißen die Lungenbläschen mit Fachbegriff?', a:['Alveolen','Alveole','Alveolen (Lungenbläschen)'], x:'Alveolen. Davon gibt es rund 300 Millionen.'},
  {id:'w4', topic:'weg', t:'mc', q:'Wie groß ist die Oberfläche aller Lungenbläschen zusammen?', o:['etwa 1 m² (ein Tisch)','etwa 10 m² (ein Kinderzimmer)','etwa 100 m² (ein halber Tennisplatz)','etwa 1000 m² (ein Fußballfeld)'], a:2, x:'Rund 100 m² — ein halber Tennisplatz! Große Fläche = viel Gasaustausch.'},
  {id:'w5', topic:'weg', t:'mc', q:'In wie viele Äste teilt sich die Luftröhre zuerst?', o:['in 2 Bronchien','in 3 Bronchien','in 300 Bronchiolen','gar nicht'], a:0, x:'Zwei Bronchien — je eine für den rechten und den linken Lungenflügel.'},
  {id:'w6', topic:'weg', t:'type', q:'Wie heißen die feinsten Verästelungen der Bronchien?', a:['Bronchiolen','Bronchiole'], x:'Bronchiolen — an ihren Enden hängen die Lungenbläschen wie Weintrauben.'},
  // Atmung
  {id:'a1', topic:'atmung', t:'mc', q:'Welche Muskeln arbeiten bei der Brustatmung?', o:['das Zwerchfell','die Zwischenrippenmuskeln','die Lungenmuskeln','die Bauchmuskeln'], a:1, x:'Zwischenrippenmuskeln heben die Rippen. Die Lunge selbst hat KEINE Muskeln!'},
  {id:'a2', topic:'atmung', t:'mc', q:'Welcher Muskel arbeitet bei der Bauchatmung?', o:['das Herz','die Zwischenrippenmuskeln','das Zwerchfell','der Bizeps'], a:2, x:'Das Zwerchfell — darum heißt sie auch Zwerchfellatmung.'},
  {id:'a3', topic:'atmung', t:'tf', q:'Die Lunge hat eigene Muskeln, mit denen sie sich aufpumpt.', a:false, x:'Falsch! Die Lunge hat keine Muskeln. Sie folgt dem Brustkorb und dem Zwerchfell.'},
  {id:'a4', topic:'atmung', t:'mc', q:'Bauchatmung, EINatmen: Was macht das Zwerchfell?', o:['Es wölbt sich nach oben','Es zieht sich zusammen und wird flacher (senkt sich)','Es bleibt locker','Es drückt die Lunge zusammen'], a:1, x:'Zwerchfell spannt sich → senkt sich und wird flach → Lunge dehnt sich nach unten → Unterdruck → Luft strömt ein.'},
  {id:'a5', topic:'atmung', t:'mc', q:'Brustatmung, EINatmen: Was passiert mit den Rippen?', o:['Sie senken sich','Sie werden angehoben, der Brustkorb wird weiter','Sie bleiben still','Sie brechen'], a:1, x:'Zwischenrippenmuskeln ziehen sich zusammen → Rippen heben sich → Brustkorb weiter → Unterdruck → Luft strömt ein.'},
  {id:'a6', topic:'atmung', t:'mc', q:'Beim Ausatmen entsteht in der Lunge …', o:['Unterdruck','Überdruck','gar kein Druck','Vakuum'], a:1, x:'Lunge wird kleiner → Überdruck → Luft strömt hinaus.'},
  {id:'a7', topic:'atmung', t:'mc', q:'Wann atmest du vor allem mit der Brust?', o:['beim Schlafen','beim Sport / bei Anstrengung','beim Lesen','nie'], a:1, x:'Bei Anstrengung kommt die Brustatmung dazu. In Ruhe reicht meist die Bauchatmung.'},
  {id:'a8', topic:'atmung', t:'tf', q:'Meistens benutzen wir Brust- und Bauchatmung gleichzeitig.', a:true, x:'Richtig — beide arbeiten zusammen, nur unterschiedlich stark.'},
  {id:'a9', topic:'atmung', t:'type', q:'Welche Atmung kann man von außen gut sehen, weil sich der Brustkorb hebt?', a:['Brustatmung'], x:'Brustatmung. Wie ein Blasebalg, der auf- und zugeht.'},
  {id:'a10', topic:'atmung', t:'order', q:'Bauchatmung beim Einatmen — bring die Schritte in die richtige Reihenfolge.', a:['Zwerchfell zieht sich zusammen','Zwerchfell senkt sich und wird flach','Lunge dehnt sich nach unten aus','Unterdruck in der Lunge','Luft strömt ein'], x:'Muskel → Bewegung → Lunge größer → Unterdruck → Luft strömt ein.'},
  // Gasaustausch
  {id:'g1', topic:'gas', t:'mc', q:'Wo findet in der Lunge der Gasaustausch statt?', o:['in der Luftröhre','in den Bronchien','zwischen Lungenbläschen und Kapillaren','im Zwerchfell'], a:2, x:'Um jedes Lungenbläschen liegt ein Netz aus haarfeinen Kapillaren. Die Wände sind hauchdünn.'},
  {id:'g2', topic:'gas', t:'mc', q:'Was wandert aus dem Lungenbläschen INS Blut?', o:['Kohlenstoffdioxid','Sauerstoff','Stickstoff','Wasser'], a:1, x:'Sauerstoff geht ins Blut, Kohlenstoffdioxid geht aus dem Blut ins Lungenbläschen und wird ausgeatmet.'},
  {id:'g3', topic:'gas', t:'mc', q:'Was wandert aus dem Blut INS Lungenbläschen?', o:['Sauerstoff','Kohlenstoffdioxid','rote Blutzellen','Glukose'], a:1, x:'Kohlenstoffdioxid — das atmen wir dann aus.'},
  {id:'g4', topic:'gas', t:'mc', q:'Wer transportiert den Sauerstoff im Blut?', o:['die weißen Blutzellen','die Blutplättchen','die roten Blutzellen','das Zwerchfell'], a:2, x:'Die roten Blutzellen mit ihrem Hämoglobin.'},
  {id:'g5', topic:'gas', t:'type', q:'Wie heißen die haarfeinen Blutgefäße um die Lungenbläschen?', a:['Kapillaren','Kapillare','Kapillarnetz','Haargefäße'], x:'Kapillaren (Haargefäße).'},
  {id:'g6', topic:'gas', t:'tf', q:'Die Wände von Lungenbläschen und Kapillaren sind sehr dick, damit nichts kaputtgeht.', a:false, x:'Falsch: sie sind hauchdünn, damit die Gase leicht hindurchwandern können.'},
  // Zellatmung
  {id:'z1', topic:'zell', t:'type', q:'Wo in der Zelle findet die Zellatmung statt?', a:['Mitochondrien','Mitochondrium','in den Mitochondrien'], x:'In den Mitochondrien — den „Kraftwerken der Zelle".'},
  {id:'z2', topic:'zell', t:'mc', q:'Zellatmung: Glukose + Sauerstoff → …', o:['Kohlenstoffdioxid + Wasser + Energie','Sauerstoff + Zucker','Stickstoff + Wasser','Blut + Energie'], a:0, x:'Glukose + Sauerstoff → Kohlenstoffdioxid + Wasser + Energie (ATP + Wärme).'},
  {id:'z3', topic:'zell', t:'type', q:'Wie heißt der Zucker, der bei der Zellatmung „verbrannt" wird?', a:['Glukose','Glucose','Traubenzucker'], x:'Glukose (Traubenzucker), C₆H₁₂O₆.'},
  {id:'z4', topic:'zell', t:'mc', q:'Wie heißt der universelle Energieträger der Zelle?', o:['ATP','DNA','CO₂','Hämoglobin'], a:0, x:'ATP — die „Akku-Ladung" der Zelle.'},
  {id:'z5', topic:'zell', t:'tf', q:'Die Zellatmung ist das Gegenstück zur Fotosynthese der Pflanzen.', a:true, x:'Richtig: Pflanzen bauen aus CO₂ + Wasser Glukose und Sauerstoff auf, wir machen es umgekehrt.'},
  {id:'z6', topic:'zell', t:'mc', q:'Woher kommt die Glukose für die Zellen?', o:['aus der Luft','aus der Nahrung (im Magen-Darm zerlegt)','aus dem Wasser','aus dem Herzen'], a:1, x:'Kohlenhydrate, Fette und Eiweiße werden im Magen-Darm-Trakt zerlegt und als Glukose mit dem Blut verteilt.'},
  {id:'z7', topic:'zell', t:'type', q:'Wie nennt man die Zellatmung noch? (Tipp: Gegenteil von „äußere Atmung")', a:['innere Atmung'], x:'Innere Atmung (Zellatmung) — die äußere Atmung ist das Ein- und Ausatmen.'},
  {id:'z8', topic:'zell', t:'mc', q:'In Ruhe atmest du etwa 15-mal pro Minute. Wie oft ungefähr in einer Schulstunde (45 Minuten)?', o:['60-mal','450-mal','675-mal','900-mal'], a:2, x:'45 × 15 = 675. Beim Sport viel öfter: Die Muskeln brauchen mehr Energie, also mehr Sauerstoff für die Zellatmung.'},
  // Herz
  {id:'h1', topic:'herz', t:'mc', q:'Wie groß ist ungefähr ein Herz?', o:['wie eine Erbse','wie eine Faust','wie ein Fußball','wie ein Kopf'], a:1, x:'Etwa faustgroß, rund 300 g (Männer) bzw. 250 g (Frauen).'},
  {id:'h2', topic:'herz', t:'mc', q:'Welche Herzhälfte pumpt SAUERSTOFFARMES Blut?', o:['die rechte','die linke','beide','keine'], a:0, x:'Rechts = sauerstoffarm (blau gezeichnet), links = sauerstoffreich (rot).'},
  {id:'h3', topic:'herz', t:'type', q:'Wie heißt die Wand, die die rechte und linke Herzhälfte trennt?', a:['Herzscheidewand','Scheidewand','Septum'], x:'Herzscheidewand (Septum). Sie verhindert, dass sich sauerstoffarmes und -reiches Blut mischen.'},
  {id:'h4', topic:'herz', t:'mc', q:'Welche Klappen liegen zwischen Vorhof und Kammer?', o:['Taschenklappen','Segelklappen','Venenklappen','Lungenklappen'], a:1, x:'Segelklappen zwischen Vorhof und Kammer, Taschenklappen zwischen Kammer und Arterie.'},
  {id:'h5', topic:'herz', t:'mc', q:'Wozu sind die Herzklappen da?', o:['Sie machen das Herzgeräusch schöner','Sie wirken wie Ventile: Blut fließt nur in eine Richtung','Sie filtern das Blut','Sie bilden rote Blutzellen'], a:1, x:'Wie Ventile: Das Blut kann nicht zurückfließen.'},
  {id:'h6', topic:'herz', t:'type', q:'Wie heißt die große Schlagader, die aus der linken Kammer kommt?', a:['Aorta','Hauptschlagader','Körperschlagader'], x:'Aorta (Haupt- oder Körperschlagader).'},
  {id:'h7', topic:'herz', t:'mc', q:'Jede Herzhälfte besteht aus …', o:['zwei Kammern','einem Vorhof und einer Kammer','zwei Vorhöfen','nur einer Kammer'], a:1, x:'Vorhof (Atrium) oben, Kammer (Ventrikel) unten. Erst Flur, dann Zimmer!'},
  {id:'h8', topic:'herz', t:'mc', q:'In welchen Herzteil fließt das Blut aus den Hohlvenen?', o:['rechter Vorhof','rechte Kammer','linker Vorhof','linke Kammer'], a:0, x:'Obere und untere Hohlvene münden in den rechten Vorhof.'},
  {id:'h9', topic:'herz', t:'mc', q:'Wo liegen die Taschenklappen?', o:['zwischen Vorhof und Kammer','zwischen den Kammern und den Arterien (Lungenarterie/Aorta)','in den Venen','in der Lunge'], a:1, x:'Am Ausgang der Kammern: zur Lungenarterie (rechts) und zur Aorta (links).'},
  {id:'h10', topic:'herz', t:'tf', q:'Auf einer Herz-Abbildung siehst du die rechte Herzhälfte auf der LINKEN Bildseite.', a:true, x:'Richtig: Spiegel-Trick! Das Herz schaut dich an — seine rechte Seite ist deine linke.'},
  // Kreislauf
  {id:'k1', topic:'kreis', t:'order', q:'Bring den Weg des Blutes in die richtige Reihenfolge (ab dem Körper).', a:['Hohlvene','rechter Vorhof','rechte Kammer','Lungenarterie','Lunge','Lungenvene','linker Vorhof','linke Kammer','Aorta'], x:'Hohlvene → rechter Vorhof → rechte Kammer → Lungenarterie → Lunge → Lungenvene → linker Vorhof → linke Kammer → Aorta → Körper.'},
  {id:'k2', topic:'kreis', t:'mc', q:'Der Lungenkreislauf (kleiner Kreislauf) führt von …', o:['der linken Herzhälfte durch den Körper zur rechten','der rechten Herzhälfte durch die Lunge zur linken','der Lunge in den Körper','dem Kopf zu den Füßen'], a:1, x:'Rechte Hälfte → Lungenarterie → Lunge → Lungenvene → linke Hälfte.'},
  {id:'k3', topic:'kreis', t:'mc', q:'Der Körperkreislauf (großer Kreislauf) beginnt in der …', o:['rechten Kammer','linken Kammer','Lunge','Hohlvene'], a:1, x:'Linke Kammer → Aorta → Körper → Hohlvenen → rechter Vorhof.'},
  {id:'k4', topic:'kreis', t:'mc', q:'Wohin fließt das Blut aus der Lungenvene?', o:['in die rechte Herzhälfte','in die linke Herzhälfte (linker Vorhof)','in den Körper','in die Aorta'], a:1, x:'In den linken Vorhof. (Achtung: Auf einem Arbeitsblatt steht hier fälschlich „rechte".)'},
  {id:'k5', topic:'kreis', t:'tf', q:'Echtes Blut ist manchmal blau.', a:false, x:'Falsch: Blut ist immer rot. Blau zeichnet man nur, um sauerstoffarmes Blut zu markieren.'},
  {id:'k6', topic:'kreis', t:'type', q:'Wie heißt der Kreislauf zwischen Herz und Lunge?', a:['Lungenkreislauf','kleiner Kreislauf','kleiner Blutkreislauf'], x:'Lungenkreislauf (kleiner Kreislauf).'},
  {id:'k7', topic:'kreis', t:'type', q:'Wie heißt der Kreislauf vom Herzen durch den ganzen Körper?', a:['Körperkreislauf','großer Kreislauf','großer Blutkreislauf'], x:'Körperkreislauf (großer Kreislauf).'},
  // Gefäße
  {id:'v1', topic:'gefaess', t:'mc', q:'Arterien führen das Blut …', o:['zum Herzen hin','vom Herzen weg','nur in der Lunge','nur in den Beinen'], a:1, x:'Arterien fahren ab, Venen fahren heim!'},
  {id:'v2', topic:'gefaess', t:'mc', q:'Welche Blutgefäße haben Venenklappen?', o:['Arterien','Venen','Kapillaren','alle'], a:1, x:'Venen — die Klappen verhindern, dass das Blut z. B. in den Beinen zurücksackt.'},
  {id:'v3', topic:'gefaess', t:'mc', q:'Welche Gefäße haben eine dicke, elastische Wand?', o:['Arterien','Venen','Kapillaren','keine'], a:0, x:'Arterien — sie müssen den Druck jedes Herzschlags aushalten.'},
  {id:'v4', topic:'gefaess', t:'mc', q:'Wo findet der Stoffaustausch mit den Zellen statt?', o:['in der Aorta','in den Venen','in den Kapillaren','im Herzen'], a:2, x:'In den Kapillaren — haarfein mit hauchdünner Wand.'},
  {id:'v5', topic:'gefaess', t:'tf', q:'In Venen fließt immer sauerstoffarmes Blut.', a:false, x:'Falsch! Die Lungenvene führt sauerstoffREICHES Blut zum Herzen. Venen heißen so, weil sie zum Herzen führen.'},
  {id:'v6', topic:'gefaess', t:'mc', q:'Warum heißt die Lungenarterie „Arterie", obwohl sie sauerstoffarmes Blut führt?', o:['Weil sie rot ist','Weil sie das Blut vom Herzen WEG führt','Weil sie dick ist','Das ist ein Fehler'], a:1, x:'Der Name hängt von der Richtung ab: vom Herzen weg = Arterie.'},
  {id:'v7', topic:'gefaess', t:'mc', q:'Welche Gefäße haben die dünnste Wand?', o:['Arterien','Venen','Kapillaren','Aorta'], a:2, x:'Kapillaren: nur eine hauchdünne Zellschicht.'},
  // Blut
  {id:'b1', topic:'blut', t:'mc', q:'Welcher Bestandteil macht mehr als die Hälfte des Blutes aus?', o:['rote Blutzellen','Blutplasma','weiße Blutzellen','Blutplättchen'], a:1, x:'Blutplasma ≈ 55 %, rote Blutzellen ≈ 42 %, weiße Blutzellen + Blutplättchen ≈ 3 %.'},
  {id:'b2', topic:'blut', t:'type', q:'Wie heißen die roten Blutzellen mit Fachbegriff?', a:['Erythrozyten','Erythrozyt','Erythrocyten'], x:'Erythrozyten. Eri aus unserer Geschichte ist einer!'},
  {id:'b3', topic:'blut', t:'type', q:'Wie heißt der rote Blutfarbstoff, der Sauerstoff bindet?', a:['Hämoglobin','Haemoglobin','Hb'], x:'Hämoglobin — enthält Eisen.'},
  {id:'b4', topic:'blut', t:'mc', q:'Welches Element steckt im Hämoglobin?', o:['Gold','Eisen','Kalk','Zucker'], a:1, x:'Eisen. Eisenmangel macht blass und weniger leistungsfähig.'},
  {id:'b5', topic:'blut', t:'mc', q:'Was ist besonders an roten Blutzellen?', o:['Sie haben zwei Zellkerne','Sie haben keinen Zellkern und sind eingedellte Scheiben','Sie sind farblos','Sie können sich teilen'], a:1, x:'Kein Zellkern, runde, beidseitig eingedellte Scheiben.'},
  {id:'b6', topic:'blut', t:'mc', q:'Welche Aufgabe haben die weißen Blutzellen?', o:['Sauerstoff transportieren','Krankheitserreger und Schadstoffe unschädlich machen','Wunden verschließen','Wärme erzeugen'], a:1, x:'Die „Polizei" des Körpers.'},
  {id:'b7', topic:'blut', t:'mc', q:'Welche Aufgabe haben die Blutplättchen?', o:['Blutgerinnung — Wunden verschließen','Sauerstoff tragen','Krankheitserreger fressen','Hormone bilden'], a:0, x:'Sie verschließen Wunden (Blutgerinnung).'},
  {id:'b8', topic:'blut', t:'mc', q:'Wie lange lebt eine rote Blutzelle ungefähr?', o:['einen Tag','eine Woche','etwa 4 Monate','100 Jahre'], a:2, x:'Etwa 4 Monate (rund 120 Tage).'},
  {id:'b9', topic:'blut', t:'mc', q:'Was transportiert das Blutplasma?', o:['nur Sauerstoff','Nährstoffe, CO₂, Wärme, Hormone — es ist der flüssige Teil','gar nichts','nur Blutplättchen'], a:1, x:'Plasma ist der flüssige Teil und transportiert Nährstoffe, Abfallstoffe, Wärme und Hormone.'},
  {id:'b10', topic:'blut', t:'mc', q:'Wie trennt man die Bestandteile des Blutes?', o:['mit einem Sieb','mit einer Zentrifuge','durch Kochen','mit einem Magneten'], a:1, x:'In der Zentrifuge setzen sich die schweren Blutzellen unten ab, oben bleibt das Plasma.'},
  {id:'b11', topic:'blut', t:'tf', q:'Weiße Blutzellen haben einen Zellkern — rote Blutzellen nicht.', a:true, x:'Richtig. Weiße Blutzellen haben einen Kern, sind farblos und können ihre Form ändern. Rote Blutzellen und Blutplättchen haben keinen Kern.'},
  {id:'b12', topic:'blut', t:'mc', q:'Wie viele rote Blutzellen sind in einem Milliliter Blut?', o:['4–10 Millionen','150–450 Millionen','4–5 Milliarden','24–30 Billionen'], a:2, x:'4–5 Milliarden pro ml. (Weiße: 4–10 Millionen, Blutplättchen: 150–450 Millionen. 24–30 Billionen rote sind es im ganzen Körper.)'},
  {id:'b13', topic:'blut', t:'mc', q:'Was passiert, wenn man zu wenige Blutplättchen hat?', o:['Man wird schneller krank','Wunden bluten länger, schnell blaue Flecken','Man bekommt zu wenig Sauerstoff','Das Blut wird dicker'], a:1, x:'Blutplättchen sorgen für die Gerinnung. Zu wenige → Wunden schließen schlecht, blaue Flecken, Nasenbluten.'},
  {id:'b14', topic:'blut', t:'mc', q:'Warum ist man bei Eisenmangel müde und weniger leistungsfähig?', o:['Eisen ist ein Nährstoff für die Muskeln','Weniger Hämoglobin → weniger Sauerstoff in den Zellen → weniger Energie','Die weißen Blutzellen fehlen','Das Herz schlägt langsamer'], a:1, x:'Eisen steckt im Hämoglobin. Weniger Hämoglobin = weniger Sauerstofftransport = weniger Zellatmung. Blass wird man, weil der rote Farbstoff fehlt.'},
  {id:'b15', topic:'blut', t:'mc', q:'Wie verschließt sich eine Wunde?', o:['Rote Blutzellen kleben zu Schorf zusammen','Blutplättchen verkleben, Fibrinfäden bilden ein Netz → Pfropf → Schorf','Das Plasma wird fest wie Eis','Weiße Blutzellen nähen die Wunde zu'], a:1, x:'Blutplättchen + Fibrinfäden: Im Netz verfangen sich Blutzellen, der Pfropf trocknet zu Schorf.'},
];

// ─── Die Reise von Eri ───────────────────────────────────────────────────────
// Eri ist ein Erythrozyt (rote Blutzelle). Jede Station: kurze Szene, dann
// nach jedem Absatz (text[i]) die Fragen ask[i] aus NAVI_QUESTIONS. figure = Bild,
// das am Ende der Station zum Beschriften lockt.
var NAVI_STATIONS = [
  {n:1, icon:'👃', title:'Der erste Atemzug', topic:'weg', figure:'atemwege',
   text:[
     'Hallo, ich bin Eri! 🔴 Ich bin eine rote Blutzelle — Fachwort: Erythrozyt. Ich habe keinen Zellkern, sehe aus wie ein eingedellter Donut und reise jeden Tag tausende Male durch deinen Körper.',
     'Mein Job: Sauerstoff abholen und abliefern. Abholen tue ich ihn in der Lunge. Die Luft, die du einatmest, besteht übrigens zu rund 78 % aus Stickstoff — den brauchst du gar nicht, er ist nicht brennbar und erstickt sogar Flammen. Nur rund 21 % sind Sauerstoff. Schauen wir mal, wie die Luft zu mir kommt.',
     'Du atmest durch die Nase ein. Dort wird die Luft angefeuchtet, erwärmt und gereinigt — wie eine Klimaanlage mit Staubfilter. Dann geht es durch den Rachen in die Luftröhre.',
     'Die Luftröhre teilt sich in zwei Bronchien — eine für jeden Lungenflügel. Die verzweigen sich immer feiner zu Bronchiolen, wie ein Baum, der auf dem Kopf steht. Ganz am Ende hängen winzige Bläschen wie Weintrauben: die Lungenbläschen, Fachwort Alveolen. Davon hast du rund 300 Millionen!',
     'Alle zusammen haben eine Fläche von etwa 100 m² — ein halber Tennisplatz in deiner Brust. 🎾',
   ],
   ask:[[],['l1','l5','l2'],['w2'],['w5','w6','w1','w3'],['w4']]},
  {n:2, icon:'🤸', title:'Das Trampolin', topic:'atmung', figure:'atmung',
   text:[
     'Aber wer saugt die Luft eigentlich in die Lunge? Die Lunge selbst kann es nicht — sie hat KEINE Muskeln. Sie ist wie ein Luftballon, der einfach mitmacht.',
     'Unter der Lunge liegt das Zwerchfell, ein großer Muskel wie ein Trampolin. Bei der Bauchatmung zieht es sich zusammen, wird flach und senkt sich. Die Lunge wird nach unten gezogen und größer — es entsteht Unterdruck, und Luft strömt hinein. Entspannt sich das Zwerchfell, wölbt es sich wieder nach oben: Die Lunge wird kleiner, Überdruck, Luft strömt raus.',
     'Bei der Brustatmung arbeiten die Zwischenrippenmuskeln. Sie ziehen sich zusammen und heben die Rippen an — der Brustkorb wird weiter wie ein Blasebalg, Unterdruck, Luft strömt ein. Entspannen sie sich, senken sich die Rippen, der Brustkorb wird enger, Überdruck, Luft strömt aus.',
     'In Ruhe reicht meist die Bauchatmung. Beim Sport kommt die Brustatmung kräftig dazu. Meistens arbeiten beide zusammen.',
   ],
   ask:[['a3'],['a2','a4','a6','a10'],['a1','a5','a9'],['a7','a8']]},
  {n:3, icon:'📦', title:'Paketstation Lungenbläschen', topic:'gas', figure:'gasaustausch',
   text:[
     'Jetzt komme ich ins Spiel! Um jedes Lungenbläschen liegt ein Netz aus winzigen Blutgefäßen — den Kapillaren. Die sind so eng, dass ich mich im Gänsemarsch durchquetschen muss.',
     'Die Wände von Lungenbläschen und Kapillare sind hauchdünn. Wie an einer Paketstation wird getauscht: Sauerstoff wandert aus dem Lungenbläschen ins Blut, und ich packe ihn mit meinem Hämoglobin ein. 📦',
     'Gleichzeitig lade ich meinen Müll ab: Kohlenstoffdioxid wandert aus dem Blut ins Lungenbläschen und wird ausgeatmet.',
     'Deshalb ist in der ausgeatmeten Luft weniger Sauerstoff (rund 16 % statt 21 %) und viel mehr Kohlenstoffdioxid (rund 4 % statt 0,04 % — 100-mal so viel!).',
   ],
   ask:[['g5'],['g6','g1','g2','g4'],['g3','l6'],['l3','l7','l4']]},
  {n:4, icon:'❤️', title:'Ab ins Herz', topic:'herz', figure:'herz',
   text:[
     'Voll beladen mit Sauerstoff fließe ich durch die Lungenvene zurück zum Herzen — in den LINKEN Vorhof. Das Herz ist etwa so groß wie deine Faust.',
     'Das Herz hat zwei Hälften, getrennt durch die Herzscheidewand. Rechts fließt sauerstoffarmes Blut (auf Bildern blau), links sauerstoffreiches (rot). Jede Hälfte hat oben einen Vorhof und unten eine Kammer. Erst in den Flur, dann ins Zimmer!',
     'Vom linken Vorhof drücke ich mich durch eine Segelklappe in die linke Kammer. Die Segelklappe ist wie eine Tür, die nur in eine Richtung aufgeht — zurück geht nicht.',
     'Achtung, Spiegel-Trick: Auf jedem Bild schaut dich das Herz an. Seine rechte Seite ist auf DEINER linken Bildseite!',
   ],
   ask:[['k4','h1'],['h3','h2','h7'],['h4','h5'],['h10']]},
  {n:5, icon:'🚀', title:'Start durch die Aorta', topic:'kreis', figure:'herz_profi',
   text:[
     'Die linke Kammer ist der stärkste Teil des Herzens. Sie zieht sich zusammen und — WUSCH — ich werde durch die Taschenklappe in die Aorta geschossen, die Hauptschlagader.',
     'Die Aorta ist eine Arterie. Arterien führen das Blut VOM Herzen WEG. Sie haben eine dicke, elastische Wand, weil sie den Druck jedes Herzschlags aushalten müssen. Merk dir: Arterien fahren ab, Venen fahren heim!',
     'Jetzt beginnt der große Kreislauf, der Körperkreislauf: von der linken Herzhälfte durch den ganzen Körper — bis in die Zehenspitzen und ins Gehirn.',
   ],
   ask:[['h6','h9'],['v1','v3'],['k3','k7']]},
  {n:6, icon:'⚡', title:'Im Kraftwerk', topic:'zell', figure:null,
   text:[
     'Die Arterien werden immer dünner, bis ich wieder in Kapillaren lande — diesmal mitten zwischen den Körperzellen, z. B. in deinem Beinmuskel. Hier findet der Stoffaustausch statt: Ich gebe den Sauerstoff ab.',
     'In den Zellen sitzen die Mitochondrien, die Kraftwerke der Zelle. Dort passiert die Zellatmung (innere Atmung):',
     'Glukose + Sauerstoff → Kohlenstoffdioxid + Wasser + Energie. Die Energie steckt im ATP — dem Akku der Zelle — und ein Teil wird zu Wärme. Darum ist dir beim Sport warm! 🔥',
     'Die Glukose kommt aus deinem Essen: Kohlenhydrate, Fette und Eiweiße werden im Magen-Darm-Trakt zerlegt und vom Blut verteilt. Die Zellatmung ist übrigens das Gegenstück zur Fotosynthese der Pflanzen.',
   ],
   ask:[['v4','v7'],['z1','z7'],['z2','z4'],['z3','z6','z5']]},
  {n:7, icon:'🏠', title:'Der Heimweg', topic:'gefaess', figure:'kreislauf',
   text:[
     'Jetzt bin ich voll mit Kohlenstoffdioxid und muss heim. Ich fließe in Venen — sie führen ZUM Herzen hin. Ihre Wand ist dünner, und sie haben Venenklappen, damit ich in den Beinen nicht wieder nach unten rutsche.',
     'Über die obere und untere Hohlvene komme ich in den RECHTEN Vorhof, dann durch die Segelklappe in die rechte Kammer.',
     'Von dort geht es durch die Taschenklappe in die Lungenarterie. Moment — Arterie, obwohl ich sauerstoffarm bin? Ja! Der Name hängt nur von der Richtung ab: vom Herzen weg = Arterie. Genauso führt die Lungenvene sauerstoffreiches Blut — weil sie zum Herzen hinführt.',
     'Und in der Lunge geht alles von vorne los. Das ist der kleine Kreislauf, der Lungenkreislauf: rechte Herzhälfte → Lunge → linke Herzhälfte.',
   ],
   ask:[['v2'],['h8'],['v6','v5'],['k2','k6','k1','k5']]},
  {n:8, icon:'🧪', title:'Im Blutlabor', topic:'blut', figure:null,
   text:[
     'Zum Schluss nimmt dich eine Ärztin mit ins Labor. Sie schleudert ein Röhrchen Blut in der Zentrifuge — danach sieht man Schichten:',
     'Oben das gelbliche Blutplasma (rund 55 %), der flüssige Teil. Es transportiert Nährstoffe, Kohlenstoffdioxid, Wärme und Hormone. Unten die roten Blutzellen wie ich (rund 42 %). Dazwischen eine dünne helle Schicht (rund 3 %): weiße Blutzellen und Blutplättchen.',
     'Wir roten Blutzellen sind die häufigsten Zellen: 24–30 Billionen im Körper, 4–5 Milliarden in jedem Milliliter! Wir haben keinen Zellkern, leben etwa 4 Monate und tragen Hämoglobin — das enthält Eisen und bindet Sauerstoff. Eisenmangel macht blass und schlapp.',
     'Die weißen Blutzellen sind farblos, unregelmäßig geformt und machen Krankheitserreger und Schadstoffe unschädlich — die Polizei. 👮 Die Blutplättchen verschließen Wunden (Blutgerinnung) — die Handwerker. 🩹',
   ],
   ask:[['b10'],['b1','b9'],['b2','b5','b8','b3','b4'],['b6','b7']]},
];

// ─── Merk-Tricks ─────────────────────────────────────────────────────────────
var NAVI_TIPS = [
  {icon:'🚗', title:'Arterien fahren ab, Venen fahren heim', text:'Arterien führen VOM Herzen weg, Venen ZUM Herzen hin. Das gilt immer — auch für Lungenarterie (sauerstoffarm!) und Lungenvene (sauerstoffreich!). „A wie Ab, V wie Vorwärts nach Hause."'},
  {icon:'🪞', title:'Der Spiegel-Trick', text:'Auf jeder Herz-Abbildung schaut dich das Herz an. Seine rechte Hälfte ist auf deiner linken Bildseite. Stell dir vor, du gibst dem Herzen die Hand: Deine rechte Hand trifft seine rechte — gegenüber.'},
  {icon:'🔵', title:'Rechts Rückkehrer blau, links Lieferanten rot', text:'Rechte Herzhälfte: Blut kommt aus dem Körper zurück → sauerstoffarm → blau. Linke Herzhälfte: Blut wird an den Körper geliefert → sauerstoffreich → rot. R-R-B / L-L-R.'},
  {icon:'🚪', title:'Erst Flur, dann Zimmer', text:'Vorhof = Flur (oben, Blut kommt an). Kammer = Zimmer (unten, kräftige Wand, pumpt raus). Man geht immer erst durch den Flur ins Zimmer.'},
  {icon:'⛵', title:'Segel und Taschen', text:'Segelklappen sehen aus wie Segel an Fäden und sitzen zwischen Vorhof und Kammer (innen). Taschenklappen sehen aus wie kleine Taschen und sitzen am Ausgang zu Lungenarterie und Aorta. Reihenfolge: erst Segel, dann Tasche — man packt nach dem Segeln die Tasche.'},
  {icon:'🎵', title:'Der Blut-Reim', text:'Hohlvene, rechter Vorhof, rechte Kammer —\nLungenarterie, sonst gibt\'s Jammer!\nDie Lunge tankt Sauerstoff auf,\nLungenvene, links hinauf.\nLinker Vorhof, linke Kammer —\nAorta, voll der Hammer! 🔨'},
  {icon:'🎾', title:'Halber Tennisplatz', text:'300 Millionen Lungenbläschen = 100 m² = ein halber Tennisplatz. Große Fläche → viel Gasaustausch auf einmal.'},
  {icon:'💯', title:'CO₂ mal 100', text:'Frischluft hat 0,04 % CO₂, ausgeatmete Luft rund 4 % → 100-mal so viel. Sauerstoff: 21 % rein, 16 % raus. Stickstoff bleibt bei 78 % — den braucht der Körper nicht.'},
  {icon:'🎈', title:'Lunge = Luftballon ohne Muskeln', text:'Die Lunge hat keine Muskeln! Zwerchfell (Bauchatmung) und Zwischenrippenmuskeln (Brustatmung) machen den Raum größer → Unterdruck → Luft strömt ein. Raum kleiner → Überdruck → Luft strömt aus. Größer = Unter, kleiner = Über.'},
  {icon:'🏭', title:'Kraftwerk-Formel', text:'„Zucker plus Sauerstoff gibt Gas, Wasser und Power."\nGlukose + Sauerstoff → Kohlenstoffdioxid + Wasser + Energie (ATP + Wärme). Ort: Mitochondrien.'},
  {icon:'👮', title:'Die Blut-Crew', text:'Plasma = der Fluss (55 %, transportiert alles). Rote Blutzellen = Paketboten (Sauerstoff, Hämoglobin mit Eisen, kein Kern). Weiße Blutzellen = Polizei (Erreger). Blutplättchen = Handwerker (Wunden zu).'},
  {icon:'⛰️', title:'Venenklappen wie Treppenstufen', text:'In den Beinen muss das Blut bergauf zum Herzen. Venenklappen sind wie Stufen, auf denen es nicht zurückrutschen kann.'},
];

// ─── Mini-Spiele: Daten ──────────────────────────────────────────────────────
var NAVI_RACE = ['Körper','obere/untere Hohlvene','rechter Vorhof','Segelklappe','rechte Kammer','Taschenklappe','Lungenarterie','Lunge','Lungenvene','linker Vorhof','Segelklappe ','linke Kammer','Taschenklappe ','Aorta'];
var NAVI_RACE_SHORT = ['Hohlvene','rechter Vorhof','rechte Kammer','Lungenarterie','Lunge','Lungenvene','linker Vorhof','linke Kammer','Aorta','Körper'];

var NAVI_MEMORY = [
  ['Alveolen','Lungenbläschen'],
  ['Erythrozyten','rote Blutzellen'],
  ['Hämoglobin','bindet Sauerstoff, enthält Eisen'],
  ['Mitochondrien','Kraftwerke der Zelle'],
  ['Kapillaren','haarfeine Blutgefäße'],
  ['Aorta','Hauptschlagader'],
  ['Zwerchfell','Muskel der Bauchatmung'],
  ['Septum','Herzscheidewand'],
  ['Arterie','führt vom Herzen weg'],
  ['Vene','führt zum Herzen hin'],
  ['Blutplättchen','verschließen Wunden'],
  ['weiße Blutzellen','bekämpfen Krankheitserreger'],
  ['Segelklappe','zwischen Vorhof und Kammer'],
  ['Taschenklappe','zwischen Kammer und Arterie'],
  ['ATP','Energieträger der Zelle'],
  ['Zwischenrippenmuskeln','Muskeln der Brustatmung'],
];

// Fehlerdetektiv: Wörter in [[falsch|richtig]] sind Fehler. Andere Wörter
// sind korrekt. Drei Texte — einer davon mit genau den Fehlern der Arbeitsblätter.
var NAVI_DETECTIVE = [
  {title:'Der Sachtext mit Macken', text:'Das sauerstoffarme Blut kommt aus dem Körper in den rechten Vorhof. Von dort fließt es in die [[linke|rechte]] Kammer. Diese pumpt es in die Lungenarterie. In der Lunge nimmt es Sauerstoff auf und fließt über die Lungenvene in die [[rechte|linke]] Herzhälfte. Die linke Kammer pumpt es durch die Taschenklappe in die Aorta.'},
  {title:'Atem-Chaos', text:'Beim Einatmen zieht sich das Zwerchfell zusammen und [[wölbt sich nach oben|senkt sich]]. Die Lunge dehnt sich aus, es entsteht [[Überdruck|Unterdruck]] und Luft strömt ein. Bei der Brustatmung heben die [[Lungenmuskeln|Zwischenrippenmuskeln]] die Rippen an.'},
  {title:'Gasaustausch-Verwirrung', text:'In den Lungenbläschen wandert [[Kohlenstoffdioxid|Sauerstoff]] ins Blut. Die [[weißen|roten]] Blutzellen transportieren ihn mit ihrem Hämoglobin zu den Zellen. In den Mitochondrien entsteht bei der Zellatmung Energie. Das Abgas Kohlenstoffdioxid wird über die Lunge ausgeatmet.'},
  {title:'Gefäß-Durcheinander', text:'Arterien führen das Blut [[zum Herzen hin|vom Herzen weg]] und haben eine dicke, elastische Wand. Venen haben [[keine Klappen|Venenklappen]], damit das Blut nicht zurückfließt. In den [[Arterien|Kapillaren]] findet der Stoffaustausch mit den Zellen statt.'},
];
// Zerlegt einen Detektiv-Text in Stücke {text, wrong?, right?}.
function parseDetective(text){
  var out=[], re=/\[\[([^|\]]+)\|([^\]]+)\]\]/g, last=0, m;
  while((m=re.exec(text))){
    if(m.index>last) text.slice(last,m.index).split(/(\s+)/).forEach(function(w){ if(w) out.push({text:w}); });
    out.push({text:m[1], wrong:true, right:m[2]});
    last=re.lastIndex;
  }
  text.slice(last).split(/(\s+)/).forEach(function(w){ if(w) out.push({text:w}); });
  return out;
}

// ─── Probe-Klassenarbeit ─────────────────────────────────────────────────────
// Erklärfragen mit Stichwort-Gruppen (je Gruppe 1 Punkt).
var NAVI_EXPLAIN = [
  {id:'e1', q:'Erkläre den Gasaustausch in der Lunge. Benutze die Begriffe Alveole, Kapillare, Sauerstoff und Kohlenstoffdioxid.',
   groups:[['alveol','lungenblaes'],['kapillar','blut'],['sauerstoff','o2'],['kohlenstoffdioxid','kohlendioxid','co2']],
   model:'In den Alveolen (Lungenbläschen) liegt ein Netz aus Kapillaren. Durch die hauchdünnen Wände wandert Sauerstoff aus der Alveole ins Blut, die roten Blutzellen transportieren ihn zu den Zellen. Kohlenstoffdioxid wandert aus dem Blut in die Alveole und wird ausgeatmet.'},
  {id:'e2', q:'Warum heißt die Lungenarterie „Arterie", obwohl in ihr sauerstoffarmes Blut fließt?',
   groups:[['herz'],['weg','fort','vom','aus dem','heraus','richtung']],
   model:'Arterien sind alle Blutgefäße, die das Blut vom Herzen weg führen — egal ob es sauerstoffreich oder -arm ist. Die Lungenarterie führt das Blut von der rechten Kammer weg zur Lunge.'},
  {id:'e3', q:'Beurteile die Aussage: „In Venen fließt immer sauerstoffarmes Blut."',
   groups:[['falsch','stimmt nicht','nicht richtig','nein'],['lungenvene'],['sauerstoffreich','viel sauerstoff']],
   model:'Die Aussage ist falsch. Die Lungenvene führt sauerstoffreiches Blut von der Lunge zum Herzen. Venen heißen so, weil sie zum Herzen hin führen.'},
  {id:'e4', q:'Beschreibe, was bei der Bauchatmung beim EINatmen passiert.',
   groups:[['zwerchfell'],['zusammen','spannt','kontrah'],['senkt','flach','unten'],['unterdruck','stroemt ein','luft stroemt','strömt ein','groesser','dehnt']],
   model:'Das Zwerchfell zieht sich zusammen, senkt sich und wird flach. Die Lunge dehnt sich nach unten aus, es entsteht Unterdruck und Luft strömt ein.'},
  {id:'e5', q:'Beschreibe, was bei der Brustatmung beim EINatmen passiert.',
   groups:[['zwischenrippen'],['zusammen','spannt','kontrah'],['rippen','brustkorb'],['unterdruck','stroemt ein','luft stroemt','groesser','weiter','dehnt']],
   model:'Die Zwischenrippenmuskeln ziehen sich zusammen und heben die Rippen an. Der Brustkorb wird weiter, die Lunge dehnt sich aus, es entsteht Unterdruck und Luft strömt ein.'},
  {id:'e6', q:'Erkläre, warum das Herz Klappen braucht.',
   groups:[['ventil','eine richtung','einer richtung','zurueck','rueckfluss']],
   model:'Die Herzklappen (Segel- und Taschenklappen) wirken wie Ventile. Sie sorgen dafür, dass das Blut nur in eine Richtung fließt und nicht zurückströmen kann.'},
  {id:'e7', q:'Warum atmet man beim Sport schneller und tiefer?',
   groups:[['sauerstoff','o2'],['energie','zellatmung','muskel'],['kohlenstoffdioxid','co2','brustatmung']],
   model:'Die Muskeln brauchen beim Sport mehr Energie. Die gewinnen die Zellen durch Zellatmung, dafür brauchen sie mehr Sauerstoff — und es entsteht mehr Kohlenstoffdioxid, das ausgeatmet werden muss. Deshalb kommt zur Bauchatmung kräftig die Brustatmung dazu.'},
];

// Zuordnung (wie auf dem Arbeitsblatt).
var NAVI_MATCH = [
  {term:'Lungenkreislauf', def:'Blut fließt von der rechten Herzhälfte durch die Lunge zur linken Herzhälfte.'},
  {term:'Körperkreislauf', def:'Blut fließt von der linken Herzhälfte durch den Körper zur rechten Herzhälfte.'},
  {term:'Herzklappen', def:'Sie wirken wie Ventile und sorgen dafür, dass das Blut nur in eine Richtung fließt.'},
  {term:'Herzscheidewand', def:'Sie trennt die rechte und die linke Herzhälfte.'},
  {term:'Kapillaren', def:'Haarfeine Gefäße mit dünner Wand — hier findet der Stoffaustausch statt.'},
  {term:'Mitochondrien', def:'Hier findet die Zellatmung statt.'},
];

// Tabelle Arterie / Vene / Kapillare.
var NAVI_TABLE = {
  rows:['Arterie','Vene','Kapillare'],
  cols:[
    {key:'dir', label:'Fließrichtung', opts:['vom Herzen weg','zum Herzen hin','verbindet Arterien und Venen']},
    {key:'wall', label:'Wand', opts:['dick und elastisch','dünner, mit Venenklappen','hauchdünn']},
  ],
  answer:{Arterie:{dir:0,wall:0}, Vene:{dir:1,wall:1}, Kapillare:{dir:2,wall:2}},
};

// Lückentext Zellatmung.
var NAVI_CLOZE = {
  parts:['','  +  ','  →  ','  +  ','  +  ',''],
  gaps:[
    {a:['Glukose','Glucose','Traubenzucker'], hint:'Zucker'},
    {a:['Sauerstoff','O2'], hint:'Gas'},
    {a:['Kohlenstoffdioxid','Kohlendioxid','CO2'], hint:'Gas'},
    {a:['Wasser','H2O'], hint:''},
    {a:['Energie','ATP','Wärme','Energie (ATP)'], hint:''},
  ],
  where:{q:'Wo in der Zelle findet die Zellatmung statt?', a:['Mitochondrien','Mitochondrium','in den Mitochondrien']},
};

// Brust- oder Bauchatmung? Aussagen zuordnen.
var NAVI_BREATH_SORT = [
  {s:'Die Zwischenrippenmuskeln ziehen sich zusammen.', a:'Brust'},
  {s:'Das Zwerchfell senkt sich und wird flach.', a:'Bauch'},
  {s:'Die Rippen werden angehoben.', a:'Brust'},
  {s:'Wird auch Zwerchfellatmung genannt.', a:'Bauch'},
  {s:'Funktioniert wie ein Blasebalg — der Brustkorb wird weiter.', a:'Brust'},
  {s:'Reicht meist in Ruhe aus.', a:'Bauch'},
  {s:'Kommt bei Anstrengung kräftig dazu.', a:'Brust'},
  {s:'Die Lunge dehnt sich nach unten aus.', a:'Bauch'},
];

// Tabelle „Bauch- und Brustatmung" (Arbeitsblatt mit Lösungen). Je Zelle die richtige
// Option aus der Liste der Spalte wählen.
var NAVI_BREATH_TABLE = {
  muscles:{opts:['Zwischenrippenmuskeln','Zwerchfell','Herzmuskel','Bauchmuskeln'], Brust:0, Bauch:1},
  rows:[
    {key:'mus', label:'Muskulatur', opts:[
      'ziehen sich zusammen, die Rippen heben sich, der Brustkorb wird weiter',
      'entspannen sich, die Rippen senken sich, der Brustkorb wird enger',
      'zieht sich zusammen, senkt sich ab und wird flacher',
      'entspannt sich und wölbt sich wieder nach oben']},
    {key:'lun', label:'Lunge', opts:['dehnt sich aus','dehnt sich nach unten aus','wird wieder kleiner']},
    {key:'luf', label:'Luft', opts:['Unterdruck — Luft strömt in die Lunge hinein','Überdruck — Luft strömt aus der Lunge heraus']},
  ],
  // [Atemart][Phase] → Index je Zeile
  answer:{
    Brust:{ein:{mus:0, lun:0, luf:0}, aus:{mus:1, lun:2, luf:1}},
    Bauch:{ein:{mus:2, lun:1, luf:0}, aus:{mus:3, lun:2, luf:1}},
  },
};

// Blut-Bestandteile zuordnen.
var NAVI_BLOOD = [
  {term:'Blutplasma', share:'≈ 55 %', task:'flüssiger Teil, transportiert Nährstoffe, CO₂, Wärme, Hormone'},
  {term:'rote Blutzellen', share:'≈ 42 %', task:'transportieren Sauerstoff (Hämoglobin)'},
  {term:'weiße Blutzellen', share:'zusammen ≈ 3 %', task:'machen Krankheitserreger unschädlich'},
  {term:'Blutplättchen', share:'zusammen ≈ 3 %', task:'Blutgerinnung, verschließen Wunden'},
];

// ─── Probe-Arbeit 2: selbst schreiben & verstehen ────────────────────────────
// Fachbegriff zur Beschreibung selbst eintippen.
var NAVI_TERMS2 = [
  {d:'Großer Muskel unter der Lunge, arbeitet bei der Bauchatmung', a:['Zwerchfell']},
  {d:'Muskeln, die bei der Brustatmung die Rippen anheben', a:['Zwischenrippenmuskeln','Zwischenrippenmuskulatur','Zwischenrippenmuskel']},
  {d:'Fachbegriff für die Lungenbläschen', a:['Alveolen','Alveole']},
  {d:'Feinste Verästelungen der Bronchien', a:['Bronchiolen','Bronchiole']},
  {d:'Haarfeine Blutgefäße mit hauchdünner Wand', a:['Kapillaren','Kapillare','Haargefäße']},
  {d:'Roter Blutfarbstoff, enthält Eisen und bindet Sauerstoff', a:['Hämoglobin','Haemoglobin']},
  {d:'„Kraftwerke der Zelle", hier läuft die Zellatmung', a:['Mitochondrien','Mitochondrium']},
  {d:'Wand zwischen rechter und linker Herzhälfte', a:['Herzscheidewand','Scheidewand','Septum']},
  {d:'Herzklappen zwischen Vorhof und Kammer', a:['Segelklappen','Segelklappe']},
  {d:'Herzklappen am Ausgang der Kammern (zu Lungenarterie und Aorta)', a:['Taschenklappen','Taschenklappe']},
  {d:'Hauptschlagader, kommt aus der linken Kammer', a:['Aorta','Hauptschlagader','Körperschlagader']},
  {d:'Blutgefäße, die das Blut VOM Herzen WEG führen', a:['Arterien','Arterie','Schlagadern']},
  {d:'Blutgefäße, die das Blut ZUM Herzen HIN führen', a:['Venen','Vene']},
  {d:'Flüssiger Teil des Blutes (ca. 55 %)', a:['Blutplasma','Plasma']},
  {d:'Blutbestandteile, die Wunden verschließen', a:['Blutplättchen','Thrombozyten']},
  {d:'Blutzellen, die Krankheitserreger unschädlich machen', a:['weiße Blutzellen','weiße Blutkörperchen','Leukozyten']},
  {d:'Fachbegriff für die roten Blutzellen', a:['Erythrozyten','Erythrozyt']},
  {d:'Energieträger der Zelle (3 Buchstaben)', a:['ATP']},
  {d:'Zucker, der bei der Zellatmung „verbrannt" wird', a:['Glukose','Glucose','Traubenzucker']},
  {d:'Kreislauf: rechte Herzhälfte → Lunge → linke Herzhälfte', a:['Lungenkreislauf','kleiner Kreislauf','kleiner Blutkreislauf']},
  {d:'Kreislauf: linke Herzhälfte → ganzer Körper → rechte Herzhälfte', a:['Körperkreislauf','großer Kreislauf','großer Blutkreislauf']},
  {d:'Gas, das rund 78 % der Luft ausmacht', a:['Stickstoff']},
];

// Lückentexte zum selbst Eintippen: [[Antwort|Alternative|…]].
var NAVI_CLOZE2 = [
  {title:'Der Weg des Blutes', text:'Das sauerstoffarme Blut kommt über die [[Hohlvene|Hohlvenen|obere Hohlvene|untere Hohlvene]] in den rechten [[Vorhof]]. Durch die [[Segelklappe]] gelangt es in die rechte [[Kammer]]. Diese pumpt es durch die [[Lungenarterie]] zur Lunge. Dort nimmt es [[Sauerstoff|O2]] auf und gibt [[Kohlenstoffdioxid|Kohlendioxid|CO2]] ab. Über die [[Lungenvene|Lungenvenen]] fließt es in den [[linken|links|linke]] Vorhof. Die linke Kammer pumpt es durch die [[Aorta|Hauptschlagader]] in den Körper.'},
  {title:'Ein- und Ausatmen', text:'Beim Einatmen zieht sich das [[Zwerchfell]] zusammen und senkt sich. Gleichzeitig heben die [[Zwischenrippenmuskeln|Zwischenrippenmuskulatur]] die Rippen an. Der Brustraum wird größer, in der Lunge entsteht [[Unterdruck]] und Luft strömt ein. Beim Ausatmen wird der Brustraum kleiner, es entsteht [[Überdruck]]. Die Lunge selbst hat keine [[Muskeln|Muskel|Muskulatur]].'},
  {title:'Von der Nase ins Blut', text:'Die Luft strömt durch Nase und Rachen in die [[Luftröhre]]. Diese teilt sich in zwei [[Bronchien]], die sich immer feiner zu [[Bronchiolen]] verzweigen. An ihren Enden sitzen die [[Lungenbläschen|Alveolen]]. Sie sind von einem Netz aus [[Kapillaren|Haargefäßen]] umgeben. Hier wandert Sauerstoff ins Blut und wird von den [[roten Blutzellen|Erythrozyten|roten Blutkörperchen]] mit ihrem [[Hämoglobin]] transportiert.'},
  {title:'Gefäße und Zellen', text:'[[Arterien]] führen das Blut vom Herzen weg. Sie haben eine dicke, [[elastische|elastisch]] Wand. [[Venen]] führen das Blut zum Herzen hin und haben [[Venenklappen|Klappen]]. Der Stoffaustausch mit den Zellen findet in den [[Kapillaren]] statt. In den Zellen gewinnen die [[Mitochondrien]] durch Zellatmung Energie. Dabei entsteht das Abgas [[Kohlenstoffdioxid|Kohlendioxid|CO2]].'},
];
// Zerlegt einen Lückentext in Stücke: String oder {a:[…]}.
function parseCloze2(text){
  var out=[], re=/\[\[([^\]]+)\]\]/g, last=0, m;
  while((m=re.exec(text))){
    if(m.index>last) out.push(text.slice(last, m.index));
    out.push({a:m[1].split('|')});
    last=re.lastIndex;
  }
  if(last<text.length) out.push(text.slice(last));
  return out;
}

// Richtig oder falsch? Bei „falsch" muss die Aussage verbessert werden
// (fix = Stichwort-Gruppen, eine davon muss in der Verbesserung vorkommen).
var NAVI_FIX = [
  {s:'Die Lunge hat eigene Muskeln, mit denen sie sich aufpumpt.', ok:false, fix:[['zwerchfell','zwischenrippen','keine muskel','keine eigenen','ohne muskel']], model:'Die Lunge hat KEINE Muskeln. Zwerchfell und Zwischenrippenmuskeln vergrößern den Brustraum.'},
  {s:'Arterien führen das Blut zum Herzen hin.', ok:false, fix:[['weg','vom herzen','fort']], model:'Arterien führen das Blut vom Herzen WEG.'},
  {s:'Die rechte Herzhälfte pumpt sauerstoffreiches Blut.', ok:false, fix:[['sauerstoffarm','wenig sauerstoff','linke']], model:'Die rechte Herzhälfte pumpt sauerstoffARMES Blut (die linke das sauerstoffreiche).'},
  {s:'Beim Einatmen entsteht in der Lunge Überdruck.', ok:false, fix:[['unterdruck']], model:'Beim Einatmen entsteht Unterdruck — darum strömt Luft hinein.'},
  {s:'Rote Blutzellen haben einen großen Zellkern.', ok:false, fix:[['kein','ohne','weisse']], model:'Rote Blutzellen haben KEINEN Zellkern (weiße Blutzellen haben einen).'},
  {s:'Segelklappen liegen zwischen Kammer und Aorta.', ok:false, fix:[['vorhof','taschenklappe']], model:'Segelklappen liegen zwischen Vorhof und Kammer. Zwischen Kammer und Aorta liegt die Taschenklappe.'},
  {s:'Blutplättchen transportieren den Sauerstoff.', ok:false, fix:[['rote','erythro','wunde','gerinnung','verschliess']], model:'Den Sauerstoff transportieren die roten Blutzellen. Blutplättchen verschließen Wunden.'},
  {s:'Bei der Brustatmung arbeitet vor allem das Zwerchfell.', ok:false, fix:[['zwischenrippen','bauchatmung']], model:'Bei der Brustatmung arbeiten die Zwischenrippenmuskeln. Das Zwerchfell arbeitet bei der Bauchatmung.'},
  {s:'Die Luft besteht zum größten Teil aus Sauerstoff.', ok:false, fix:[['stickstoff']], model:'Der größte Teil der Luft (rund 78 %) ist Stickstoff. Sauerstoff sind nur rund 21 %.'},
  {s:'Die Lungenvene führt sauerstoffarmes Blut.', ok:false, fix:[['sauerstoffreich','viel sauerstoff']], model:'Die Lungenvene führt sauerstoffREICHES Blut von der Lunge zum Herzen.'},
  {s:'Die Zellatmung findet in den Mitochondrien statt.', ok:true, model:'Richtig — Mitochondrien sind die Kraftwerke der Zelle.'},
  {s:'In den Kapillaren findet der Stoffaustausch mit den Zellen statt.', ok:true, model:'Richtig — ihre Wand ist hauchdünn.'},
  {s:'Ausgeatmete Luft enthält rund 4 % Kohlenstoffdioxid.', ok:true, model:'Richtig — 100-mal so viel wie die Frischluft (0,04 %).'},
  {s:'Venen haben Klappen, damit das Blut nicht zurückfließt.', ok:true, model:'Richtig — die Venenklappen wirken wie Ventile.'},
  {s:'Die Lungenarterie führt das Blut vom Herzen zur Lunge.', ok:true, model:'Richtig — darum heißt sie Arterie, obwohl das Blut sauerstoffarm ist.'},
];

// Verständnisfragen „Warum …?" (Stichwort-Gruppen wie bei NAVI_EXPLAIN).
var NAVI_WHY = [
  {id:'x1', q:'Warum ist es günstig, dass die Lunge aus rund 300 Millionen winzigen Lungenbläschen besteht — und nicht aus einem großen Sack?',
   groups:[['oberflaeche','flaeche','100','tennisplatz'],['gasaustausch','austausch','sauerstoff']],
   model:'Viele kleine Bläschen haben zusammen eine riesige Oberfläche (rund 100 m²). Je größer die Fläche, desto mehr Sauerstoff und Kohlenstoffdioxid können gleichzeitig ausgetauscht werden.'},
  {id:'x2', q:'Warum ist die Wand der linken Herzkammer dicker und kräftiger als die der rechten?',
   groups:[['koerper','koerperkreislauf','ganzen'],['kraft','druck','stark','weit','lang','gross']],
   model:'Die linke Kammer pumpt das Blut durch den ganzen Körper (Körperkreislauf) — bis in Kopf und Zehen. Dafür braucht sie viel mehr Kraft als die rechte, die nur bis zur nahen Lunge pumpt.'},
  {id:'x3', q:'Warum ist es besser, durch die Nase zu atmen als durch den Mund?',
   groups:[['feucht'],['waerm','warm'],['rein','staub','filter','sauber','schleim','haerchen']],
   model:'In der Nase wird die Luft angefeuchtet, erwärmt und gereinigt (Härchen und Schleim halten Staub fest). So kommt sie schonender in der Lunge an.'},
  {id:'x4', q:'Warum haben vor allem die Venen in den Beinen Klappen?',
   groups:[['zurueck','sack','rutsch','nach unten','runter'],['herz','oben','bergauf','hoch']],
   model:'Das Blut muss aus den Beinen bergauf zum Herzen fließen. Die Venenklappen wirken wie Ventile oder Treppenstufen: Sie verhindern, dass das Blut nach unten zurücksackt.'},
  {id:'x5', q:'Warum ist man bei Eisenmangel oft müde, schlapp und blass?',
   groups:[['haemoglobin','blutfarbstoff'],['sauerstoff'],['energie','zellatmung','schlapp','muede']],
   model:'Eisen steckt im Hämoglobin. Fehlt Eisen, gibt es weniger Hämoglobin, das Blut transportiert weniger Sauerstoff, die Zellatmung liefert weniger Energie. Blass wird man, weil roter Farbstoff fehlt.'},
  {id:'x6', q:'Warum funktioniert Mund-zu-Mund-Beatmung, obwohl man ausgeatmete Luft weitergibt?',
   groups:[['sauerstoff'],['16','noch','genug','nicht alles','rest']],
   model:'Ausgeatmete Luft enthält noch rund 16 % Sauerstoff — der Körper nimmt nur einen Teil heraus. Das reicht, um einen anderen Menschen zu beatmen.'},
  {id:'x7', q:'Warum dürfen sich im Herzen sauerstoffreiches und sauerstoffarmes Blut nicht mischen?',
   groups:[['scheidewand','septum','getrennt','trennt'],['weniger','zu wenig','nicht genug'],['koerper','zellen','organe','muskel']],
   model:'Würde sich das Blut mischen, käme weniger Sauerstoff im Körper an — die Zellen bekämen zu wenig. Deshalb trennt die Herzscheidewand die beiden Herzhälften.'},
  {id:'x8', q:'Warum wird dir beim Sport warm?',
   groups:[['zellatmung','mitochondri','verbrenn'],['energie','atp'],['waerme']],
   model:'Die Muskeln brauchen beim Sport viel Energie und betreiben mehr Zellatmung. Dabei wird nicht nur Energie (ATP) frei, sondern auch Wärme.'},
  {id:'x9', q:'Erkläre, warum Atmung (Lunge) und Zellatmung (Zellen) zusammengehören.',
   groups:[['sauerstoff'],['zelle','mitochondri'],['kohlenstoffdioxid','co2'],['ausgeatmet','ausatmen','lunge','blut']],
   model:'Die Lunge nimmt Sauerstoff auf, das Blut bringt ihn zu den Zellen. Dort wird in den Mitochondrien Glukose mit Sauerstoff zu Energie umgewandelt. Das entstandene Kohlenstoffdioxid bringt das Blut zur Lunge, wo es ausgeatmet wird.'},
  {id:'x10', q:'Du schneidest dich in den Finger. Erkläre, wie sich die Wunde wieder verschließt.',
   groups:[['blutplaettchen','thrombozyt'],['fibrin','netz','verkleb','klump','klebe'],['schorf','pfropf','verschliess','gerinn']],
   model:'Die Blutplättchen verkleben an der Wunde. Es bilden sich Fibrinfäden, ein Netz, in dem sich Blutzellen verfangen. Dieser Pfropf verschließt die Wunde und trocknet zu Schorf.'},
  {id:'x11', q:'Die Lunge hat keine Muskeln. Wie kommt die Luft trotzdem hinein?',
   groups:[['zwerchfell','zwischenrippen'],['groesser','weiter','dehnt','ausdehn'],['unterdruck']],
   model:'Zwerchfell und Zwischenrippenmuskeln vergrößern den Brustraum. Die Lunge dehnt sich mit aus, es entsteht Unterdruck, und Luft strömt hinein.'},
  {id:'x12', q:'Vergleiche Arterien und Venen: Fließrichtung und Wand.',
   groups:[['weg'],['hin','zum herzen'],['dick','elastisch'],['klappe','duenn']],
   model:'Arterien führen das Blut vom Herzen weg und haben eine dicke, elastische Wand. Venen führen es zum Herzen hin, ihre Wand ist dünner und sie haben Venenklappen.'},
];

// ─── Fachbegriffe-Lexikon ────────────────────────────────────────────────────
// t = Begriff, k = Thema (NAVI_TOPICS), was = Was ist das?, macht = Was macht es?
var NAVI_GLOSSARY = [
  // Luft & Atemgase
  {t:'Sauerstoff', k:'luft', was:'Ein unsichtbares Gas. Die Luft besteht zu etwa 21 % aus Sauerstoff.', macht:'Die Zellen brauchen ihn für die Zellatmung, um aus Traubenzucker Energie zu gewinnen.'},
  {t:'Kohlenstoffdioxid', k:'luft', was:'Ein Gas, das bei der Zellatmung als Abfall entsteht. In der Einatemluft sind nur etwa 0,04 %.', macht:'Es wird vom Blut zur Lunge gebracht und ausgeatmet. In der Ausatemluft sind etwa 4 %.'},
  {t:'Stickstoff', k:'luft', was:'Das häufigste Gas der Luft, etwa 78 %.', macht:'Der Körper braucht ihn beim Atmen nicht. Er wird genauso wieder ausgeatmet, wie er eingeatmet wurde.'},
  {t:'Kalkwasser', k:'luft', was:'Eine klare Flüssigkeit für Versuche.', macht:'Sie wird milchig-trüb, wenn Kohlenstoffdioxid hineinkommt. So weist man nach, dass Ausatemluft viel Kohlenstoffdioxid enthält.'},
  // Weg der Luft
  {t:'Nase', k:'weg', was:'Der Anfang der Atemwege. Innen hat sie Schleimhaut und feine Härchen.', macht:'Sie filtert Staub aus der Luft, wärmt sie an und befeuchtet sie.'},
  {t:'Rachen', k:'weg', was:'Der Raum hinter Nase und Mund.', macht:'Hier kreuzen sich Luftweg und Speiseweg. Die Luft geht weiter in die Luftröhre.'},
  {t:'Kehlkopf', k:'weg', was:'Der Eingang der Luftröhre mit dem Kehldeckel und den Stimmbändern.', macht:'Der Kehldeckel verschließt beim Schlucken die Luftröhre, damit kein Essen hineinrutscht. Mit den Stimmbändern sprechen wir.'},
  {t:'Luftröhre', k:'weg', was:'Ein Rohr mit Knorpelspangen vom Kehlkopf bis zur Lunge.', macht:'Sie leitet die Luft zur Lunge. Die Knorpelspangen halten sie offen. Flimmerhärchen und Schleim transportieren Staub nach oben.'},
  {t:'Bronchien', k:'weg', was:'Die zwei Äste, in die sich die Luftröhre teilt: einer in den rechten, einer in den linken Lungenflügel.', macht:'Sie leiten die Luft in die beiden Lungenflügel und verzweigen sich dort immer weiter.'},
  {t:'Bronchiolen', k:'weg', was:'Die feinsten Verzweigungen der Bronchien.', macht:'Sie bringen die Luft bis zu den Lungenbläschen.'},
  {t:'Lungenbläschen (Alveolen)', k:'weg', was:'Winzige Bläschen am Ende der Bronchiolen. Die Lunge hat Millionen davon.', macht:'Hier findet der Gasaustausch statt. Zusammen haben sie eine riesige Oberfläche, so groß wie ein Tennisplatz.'},
  {t:'Lunge', k:'weg', was:'Das Atmungsorgan im Brustkorb mit einem rechten und einem linken Lungenflügel.', macht:'Sie nimmt Sauerstoff aus der Luft ins Blut auf und gibt Kohlenstoffdioxid an die Luft ab.'},
  // Brust- & Bauchatmung
  {t:'Zwerchfell', k:'atmung', was:'Eine kuppelförmige Muskelplatte zwischen Brustraum und Bauchraum.', macht:'Bei der Bauchatmung zieht es sich zusammen und flacht ab. Der Brustraum wird größer, Luft strömt in die Lunge.'},
  {t:'Zwischenrippenmuskeln', k:'atmung', was:'Muskeln zwischen den Rippen.', macht:'Bei der Brustatmung heben sie die Rippen an. Der Brustkorb wird weiter, Luft strömt in die Lunge.'},
  {t:'Brustatmung', k:'atmung', was:'Eine Art zu atmen, bei der sich der Brustkorb hebt und senkt.', macht:'Die Zwischenrippenmuskeln heben die Rippen. So kommt schnell viel Luft in die Lunge, zum Beispiel beim Sport.'},
  {t:'Bauchatmung', k:'atmung', was:'Eine Art zu atmen, bei der sich der Bauch vorwölbt.', macht:'Das Zwerchfell zieht sich zusammen und senkt sich. So atmen wir meistens in Ruhe und im Schlaf.'},
  {t:'Unterdruck', k:'atmung', was:'Der Druck in der Lunge ist kleiner als draußen.', macht:'Er entsteht, wenn der Brustraum größer wird. Dann strömt Luft von außen hinein: Wir atmen ein.'},
  {t:'Überdruck', k:'atmung', was:'Der Druck in der Lunge ist größer als draußen.', macht:'Er entsteht, wenn der Brustraum kleiner wird. Dann strömt Luft hinaus: Wir atmen aus.'},
  {t:'Brustraum', k:'atmung', was:'Der Raum im Brustkorb, in dem Lunge und Herz liegen.', macht:'Wird er größer, dehnt sich die Lunge mit und wir atmen ein. Wird er kleiner, atmen wir aus.'},
  // Gasaustausch
  {t:'Gasaustausch', k:'gas', was:'Der Wechsel von Sauerstoff und Kohlenstoffdioxid zwischen Luft und Blut.', macht:'In den Lungenbläschen geht Sauerstoff ins Blut, und Kohlenstoffdioxid geht aus dem Blut in die Luft.'},
  {t:'Diffusion', k:'gas', was:'Teilchen wandern von selbst von dort, wo viele sind, dorthin, wo wenige sind.', macht:'So gelangen Sauerstoff und Kohlenstoffdioxid durch die dünnen Wände von Lungenbläschen und Kapillaren.'},
  {t:'Kapillaren', k:'gas', was:'Die feinsten Blutgefäße, dünner als ein Haar. Ihre Wand ist nur eine Zellschicht dick.', macht:'Sie umspinnen die Lungenbläschen und alle Organe. Durch ihre dünne Wand werden Stoffe ausgetauscht.'},
  // Zellatmung
  {t:'Zellatmung', k:'zell', was:'Die Energiegewinnung in jeder Körperzelle.', macht:'Traubenzucker + Sauerstoff → Kohlenstoffdioxid + Wasser + Energie. Mit der Energie bewegen wir uns, wachsen und halten uns warm.'},
  {t:'Traubenzucker (Glukose)', k:'zell', was:'Ein Zucker aus der Nahrung, der Brennstoff der Zellen.', macht:'Das Blut bringt ihn zu den Zellen. Dort wird er mit Sauerstoff „verbrannt“, dabei wird Energie frei.'},
  {t:'Mitochondrien', k:'zell', was:'Winzige Teile in den Zellen, die „Kraftwerke der Zelle“.', macht:'In ihnen läuft die Zellatmung ab. Sie wandeln die Energie aus Traubenzucker in nutzbare Energie um.'},
  {t:'Energie', k:'zell', was:'Die Kraft, die der Körper für alles braucht, was er tut.', macht:'Sie wird bei der Zellatmung frei. Wir brauchen sie für Bewegung, Wachstum, Denken und Körperwärme.'},
  // Das Herz
  {t:'Herz', k:'herz', was:'Ein Hohlmuskel, etwa so groß wie eine Faust, links in der Brust.', macht:'Es pumpt das Blut durch den Körper, in Ruhe etwa 70-mal in der Minute.'},
  {t:'Vorhof', k:'herz', was:'Die obere Kammer jeder Herzhälfte. Es gibt einen rechten und einen linken Vorhof.', macht:'Er sammelt das Blut, das aus den Venen zum Herzen kommt, und gibt es an die Herzkammer weiter.'},
  {t:'Herzkammer', k:'herz', was:'Der untere, kräftige Teil jeder Herzhälfte mit dicker Muskelwand.', macht:'Sie zieht sich zusammen und pumpt das Blut in die Arterien. Die linke Kammer ist am stärksten, weil sie das Blut in den ganzen Körper drückt.'},
  {t:'Herzscheidewand', k:'herz', was:'Eine Wand, die das Herz in eine rechte und eine linke Hälfte teilt.', macht:'Sie trennt sauerstoffarmes Blut (rechts) von sauerstoffreichem Blut (links), damit es sich nicht mischt.'},
  {t:'Segelklappen', k:'herz', was:'Ventile zwischen Vorhof und Herzkammer.', macht:'Sie schließen, wenn sich die Kammer zusammenzieht. So fließt das Blut nicht in den Vorhof zurück.'},
  {t:'Taschenklappen', k:'herz', was:'Ventile zwischen Herzkammer und Arterie (Aorta bzw. Lungenarterie).', macht:'Sie schließen, wenn die Kammer erschlafft. So fließt das Blut nicht aus der Arterie ins Herz zurück.'},
  {t:'Aorta', k:'herz', was:'Die größte Arterie, die Hauptschlagader. Sie beginnt an der linken Herzkammer.', macht:'Sie bringt sauerstoffreiches Blut vom Herzen in den ganzen Körper.'},
  {t:'Hohlvene', k:'herz', was:'Die große Vene, die in den rechten Vorhof mündet (obere und untere Hohlvene).', macht:'Sie bringt sauerstoffarmes Blut aus dem Körper zurück zum Herzen.'},
  {t:'Lungenarterie', k:'herz', was:'Das Blutgefäß, das an der rechten Herzkammer beginnt.', macht:'Sie bringt sauerstoffarmes Blut vom Herzen zur Lunge.'},
  {t:'Lungenvene', k:'herz', was:'Das Blutgefäß, das in den linken Vorhof mündet.', macht:'Sie bringt sauerstoffreiches Blut von der Lunge zum Herzen.'},
  {t:'Puls', k:'herz', was:'Das Klopfen, das man am Handgelenk oder Hals fühlen kann.', macht:'Er zeigt jeden Herzschlag an. So kann man zählen, wie oft das Herz in der Minute schlägt.'},
  // Blutkreislauf
  {t:'Lungenkreislauf (kleiner Kreislauf)', k:'kreis', was:'Der Weg des Blutes vom Herzen zur Lunge und zurück.', macht:'Rechte Herzkammer → Lungenarterie → Lunge → Lungenvene → linker Vorhof. In der Lunge nimmt das Blut Sauerstoff auf.'},
  {t:'Körperkreislauf (großer Kreislauf)', k:'kreis', was:'Der Weg des Blutes vom Herzen durch den Körper und zurück.', macht:'Linke Herzkammer → Aorta → Organe → Hohlvene → rechter Vorhof. Die Organe bekommen Sauerstoff und Nährstoffe.'},
  {t:'Doppelter Blutkreislauf', k:'kreis', was:'Lungenkreislauf und Körperkreislauf zusammen, beide gehen durch das Herz.', macht:'Das Blut fließt auf einer Runde zweimal durch das Herz: einmal durch die rechte und einmal durch die linke Hälfte.'},
  {t:'Sauerstoffreiches Blut', k:'kreis', was:'Blut mit viel Sauerstoff, hellrot. Auf Bildern meist rot gezeichnet.', macht:'Es fließt von der Lunge über das linke Herz in den Körper zu den Zellen.'},
  {t:'Sauerstoffarmes Blut', k:'kreis', was:'Blut mit wenig Sauerstoff und viel Kohlenstoffdioxid, dunkelrot. Auf Bildern meist blau gezeichnet.', macht:'Es fließt vom Körper über das rechte Herz zur Lunge.'},
  // Arterien, Venen, Kapillaren
  {t:'Arterie (Schlagader)', k:'gefaess', was:'Ein Blutgefäß mit dicker, elastischer, muskulöser Wand.', macht:'Sie führt das Blut vom Herzen weg. Sie hält den hohen Druck aus, mit dem das Herz pumpt.'},
  {t:'Vene', k:'gefaess', was:'Ein Blutgefäß mit dünnerer Wand und Venenklappen.', macht:'Sie führt das Blut zum Herzen hin.'},
  {t:'Venenklappen', k:'gefaess', was:'Kleine Ventile innen in den Venen.', macht:'Sie lassen das Blut nur in Richtung Herz fließen und verhindern, dass es zurückfließt, zum Beispiel in den Beinen.'},
  {t:'Muskelpumpe', k:'gefaess', was:'Die Muskeln neben den Venen, zum Beispiel in den Beinen.', macht:'Wenn sie sich anspannen, drücken sie die Venen zusammen. Zusammen mit den Venenklappen wird das Blut so zum Herzen geschoben.'},
  // Das Blut
  {t:'Blutplasma', k:'blut', was:'Der flüssige, gelbliche Teil des Blutes, etwa 55 %. Es besteht vor allem aus Wasser.', macht:'Es transportiert Nährstoffe wie Traubenzucker, Abfallstoffe, Kohlenstoffdioxid und Wärme.'},
  {t:'Rote Blutzellen (Erythrozyten)', k:'blut', was:'Scheibenförmige Blutzellen ohne Zellkern. Sie enthalten den roten Blutfarbstoff Hämoglobin.', macht:'Sie transportieren Sauerstoff von der Lunge zu den Zellen.'},
  {t:'Hämoglobin', k:'blut', was:'Der rote Blutfarbstoff in den roten Blutzellen. Er enthält Eisen.', macht:'Er bindet Sauerstoff in der Lunge und gibt ihn in den Organen wieder ab.'},
  {t:'Weiße Blutzellen (Leukozyten)', k:'blut', was:'Blutzellen mit Zellkern, die „Polizei des Körpers“.', macht:'Sie wehren Krankheitserreger wie Bakterien und Viren ab.'},
  {t:'Blutplättchen (Thrombozyten)', k:'blut', was:'Sehr kleine Zellteilchen im Blut.', macht:'Sie sorgen bei einer Wunde für die Blutgerinnung und verschließen sie.'},
  {t:'Blutgerinnung', k:'blut', was:'Das Verschließen einer Wunde durch das Blut selbst.', macht:'Blutplättchen verkleben, Fibrin-Fäden bilden ein Netz, darin bleiben Blutzellen hängen. Es entsteht Schorf.'},
  {t:'Fibrin', k:'blut', was:'Ein Eiweiß, das bei der Blutgerinnung lange Fäden bildet.', macht:'Die Fäden bilden ein Netz über der Wunde, in dem sich Blutzellen verfangen. So wird die Wunde dicht.'},
  {t:'Zentrifuge', k:'blut', was:'Ein Gerät, das Röhrchen sehr schnell im Kreis dreht.', macht:'Sie trennt das Blut in seine Bestandteile: unten die schweren Blutzellen, oben das Blutplasma.'},
];

// Notenschlüssel (wie im Englisch-Test).
function naviGrade(pct){
  if(pct>=0.95) return 1; if(pct>=0.85) return 2; if(pct>=0.70) return 3;
  if(pct>=0.55) return 4; if(pct>=0.40) return 5; return 6;
}

// ─── Fortschritt ─────────────────────────────────────────────────────────────
// ─── Lernkarten (Karteikasten) ───────────────────────────────────────────────
// f = Vorderseite (Frage/Begriff), b = Rückseite. box 0–3, ab box 2 „sicher".
var NAVI_CARDS = [
  // Luft
  {id:'c-l1', topic:'luft', f:'Woraus besteht die Luft, die wir einatmen?', b:'≈ 78 % Stickstoff\n≈ 21 % Sauerstoff\n≈ 0,04 % Kohlenstoffdioxid\n(Rest: Edelgase wie Argon)'},
  {id:'c-l2', topic:'luft', f:'Wie ändert sich die Luft beim Atmen?', b:'Eingeatmet: 21 % O₂, 0,04 % CO₂\nAusgeatmet: ≈ 16 % O₂, ≈ 4 % CO₂\n→ 100-mal so viel CO₂!'},
  {id:'c-l3', topic:'luft', f:'Wie heißen die beiden Atemgase?', b:'Sauerstoff (O₂) — wird aufgenommen\nKohlenstoffdioxid (CO₂) — wird abgegeben'},
  {id:'c-l4', topic:'luft', f:'Kalkwasser-Versuch: Was zeigt er?', b:'Kalkwasser wird durch CO₂ milchig-trüb.\nAusgeatmete Luft trübt es schnell → sie enthält viel CO₂.'},
  {id:'c-l5', topic:'luft', f:'Eigenschaften von Sauerstoff', b:'Farblos, geruchlos. Brennt NICHT selbst, fördert aber die Verbrennung (Glimmspanprobe: glimmender Span flammt auf). Lebensnotwendig für die Zellatmung.'},
  {id:'c-l6', topic:'luft', f:'Eigenschaften von Kohlenstoffdioxid', b:'Farblos, geruchlos, nicht brennbar, erstickt Flammen, schwerer als Luft, trübt Kalkwasser. Entsteht bei der Zellatmung.'},
  // Weg der Luft
  {id:'c-w1', topic:'weg', f:'Weg der Luft beim Einatmen?', b:'Nase → Rachen → Luftröhre → Bronchien → Bronchiolen → Lungenbläschen (Alveolen)'},
  {id:'c-w2', topic:'weg', f:'Was macht die Nase mit der Luft?', b:'Sie erwärmt, befeuchtet und reinigt die Luft (Härchen + Schleim).'},
  {id:'c-w3', topic:'weg', f:'Bronchien', b:'Die zwei Äste, in die sich die Luftröhre teilt — je einer pro Lungenflügel. Sie verzweigen sich zu Bronchiolen.'},
  {id:'c-w4', topic:'weg', f:'Alveolen', b:'= Lungenbläschen. ≈ 300 Millionen, zusammen ≈ 100 m² Oberfläche (ein halber Tennisplatz). Hier findet der Gasaustausch statt.'},
  {id:'c-w5', topic:'weg', f:'Warum ist eine große Oberfläche der Lunge wichtig?', b:'Je größer die Oberfläche, desto mehr Sauerstoff kann gleichzeitig ins Blut übergehen.'},
  {id:'c-w6', topic:'weg', f:'Luftröhre und Speiseröhre — was verhindert Verschlucken?', b:'Der Kehldeckel verschließt beim Schlucken die Luftröhre.'},
  // Atmung
  {id:'c-a1', topic:'atmung', f:'Hat die Lunge eigene Muskeln?', b:'Nein! Zwerchfell und Zwischenrippenmuskeln bewegen sie. Die Lunge folgt nur dem Brustraum.'},
  {id:'c-a2', topic:'atmung', f:'Brustatmung — Einatmen', b:'Zwischenrippenmuskeln ziehen sich zusammen → Rippen heben sich → Brustraum größer → Unterdruck → Luft strömt ein.'},
  {id:'c-a3', topic:'atmung', f:'Bauchatmung — Einatmen', b:'Zwerchfell zieht sich zusammen → senkt sich, wird flach → Brustraum größer → Unterdruck → Luft strömt ein.'},
  {id:'c-a4', topic:'atmung', f:'Ausatmen (beide Atemarten)', b:'Muskeln entspannen sich → Rippen senken sich / Zwerchfell wölbt sich nach oben → Brustraum kleiner → Überdruck → Luft strömt aus.'},
  {id:'c-a5', topic:'atmung', f:'Zwerchfell', b:'Kuppelförmiger Muskel unter der Lunge. Trennt Brust- und Bauchraum. Zuständig für die Bauchatmung.'},
  {id:'c-a6', topic:'atmung', f:'Unterdruck oder Überdruck beim EINatmen?', b:'Unterdruck! Der Brustraum wird größer, der Druck in der Lunge sinkt → Luft wird hineingesaugt.\n(Luft strömt immer von viel Druck zu wenig Druck.)'},
  {id:'c-a7', topic:'atmung', f:'Wann Bauch-, wann Brustatmung?', b:'In Ruhe vor allem Bauchatmung (Zwerchfell). Bei Anstrengung kommt die Brustatmung dazu.'},
  // Gasaustausch
  {id:'c-g1', topic:'gas', f:'Gasaustausch in der Lunge — was passiert?', b:'Sauerstoff wandert aus der Alveole ins Blut der Kapillare.\nKohlenstoffdioxid wandert aus dem Blut in die Alveole und wird ausgeatmet.'},
  {id:'c-g2', topic:'gas', f:'Warum klappt der Gasaustausch so gut?', b:'Hauchdünne Wände (Alveole + Kapillare), riesige Oberfläche, dichtes Kapillarnetz.'},
  {id:'c-g3', topic:'gas', f:'Kapillaren', b:'Haargefäße — winzig dünne Blutgefäße. Hier tauschen Blut und Gewebe/Alveolen Stoffe aus.'},
  {id:'c-g4', topic:'gas', f:'Gasaustausch im Körpergewebe', b:'Umgekehrt wie in der Lunge: O₂ geht aus dem Blut in die Zellen, CO₂ aus den Zellen ins Blut.'},
  {id:'c-g5', topic:'gas', f:'Wer transportiert den Sauerstoff im Blut?', b:'Die roten Blutzellen mit ihrem roten Farbstoff Hämoglobin.'},
  // Zellatmung
  {id:'c-z1', topic:'zell', f:'Wortgleichung der Zellatmung', b:'Glukose + Sauerstoff → Kohlenstoffdioxid + Wasser + Energie (ATP + Wärme)'},
  {id:'c-z2', topic:'zell', f:'Wo findet die Zellatmung statt?', b:'In den Mitochondrien — den „Kraftwerken der Zelle".'},
  {id:'c-z3', topic:'zell', f:'Wofür braucht der Körper die Energie?', b:'Bewegung (Muskeln), Wachstum, Körperwärme, Denken — für alle Lebensvorgänge.'},
  {id:'c-z4', topic:'zell', f:'Warum atmen wir beim Sport schneller?', b:'Muskeln brauchen mehr Energie → mehr Zellatmung → mehr O₂ nötig und mehr CO₂ muss raus. Auch das Herz schlägt schneller.'},
  {id:'c-z5', topic:'zell', f:'Woher kommt die Glukose?', b:'Aus der Nahrung (Verdauung im Darm) — das Blut bringt sie zu den Zellen.'},
  {id:'c-z6', topic:'zell', f:'Fotosynthese und Zellatmung', b:'Genau umgekehrt!\nFotosynthese (Pflanze, mit Licht): CO₂ + Wasser → Glukose + Sauerstoff\nZellatmung: Glukose + Sauerstoff → CO₂ + Wasser + Energie'},
  {id:'c-z7', topic:'zell', f:'Wie oft atmest du in einer Schulstunde?', b:'In Ruhe ca. 15-mal pro Minute → 45 × 15 = 675 Atemzüge. Beim Sport deutlich mehr.'},
  // Herz
  {id:'c-h1', topic:'herz', f:'Die vier Räume des Herzens', b:'Rechter Vorhof, rechte Kammer, linker Vorhof, linke Kammer.'},
  {id:'c-h2', topic:'herz', f:'Rechte Herzhälfte — welches Blut?', b:'Sauerstoffarmes Blut (blau). Kommt aus dem Körper, wird zur Lunge gepumpt.'},
  {id:'c-h3', topic:'herz', f:'Linke Herzhälfte — welches Blut?', b:'Sauerstoffreiches Blut (rot). Kommt aus der Lunge, wird in den Körper gepumpt.'},
  {id:'c-h4', topic:'herz', f:'Herzscheidewand', b:'Trennt rechte und linke Herzhälfte — damit sich sauerstoffarmes und -reiches Blut nicht mischen.'},
  {id:'c-h5', topic:'herz', f:'Segelklappen', b:'Liegen zwischen Vorhof und Kammer. Verhindern, dass Blut in den Vorhof zurückfließt.'},
  {id:'c-h6', topic:'herz', f:'Taschenklappen', b:'Liegen zwischen Kammer und Arterie (Aorta bzw. Lungenarterie). Verhindern Rückfluss in die Kammer.'},
  {id:'c-h7', topic:'herz', f:'Warum hat die linke Kammer die dickste Wand?', b:'Sie pumpt das Blut durch den ganzen Körper — dafür braucht sie am meisten Kraft.'},
  {id:'c-h8', topic:'herz', f:'Abbildung: Wo ist die rechte Herzhälfte?', b:'Auf deiner LINKEN Bildseite! Das Herz schaut dich an (Spiegel-Trick).'},
  {id:'c-h9', topic:'herz', f:'Herzschlag: zwei Phasen', b:'Kammern ziehen sich zusammen → Blut wird in die Arterien gepresst.\nKammern entspannen → füllen sich aus den Vorhöfen.'},
  // Kreislauf
  {id:'c-k1', topic:'kreis', f:'Lungenkreislauf (kleiner Kreislauf)', b:'Rechte Kammer → Lungenarterie → Lunge (CO₂ raus, O₂ rein) → Lungenvene → linker Vorhof.'},
  {id:'c-k2', topic:'kreis', f:'Körperkreislauf (großer Kreislauf)', b:'Linke Kammer → Aorta → Körper (O₂ abgeben, CO₂ aufnehmen) → Hohlvenen → rechter Vorhof.'},
  {id:'c-k3', topic:'kreis', f:'Weg des Blutes ab der linken Herzhälfte', b:'Linker Vorhof → linke Kammer → Aorta → Körper → Hohlvenen → rechter Vorhof → rechte Kammer → Lungenarterie → Lunge → Lungenvene → linker Vorhof'},
  {id:'c-k4', topic:'kreis', f:'Aorta', b:'Die große Körperarterie (Hauptschlagader). Bringt sauerstoffreiches Blut aus der linken Kammer in den Körper.'},
  {id:'c-k5', topic:'kreis', f:'Lungenarterie — welches Blut?', b:'Sauerstoffarmes Blut! Sie heißt Arterie, weil sie VOM Herzen wegführt (zur Lunge).'},
  {id:'c-k6', topic:'kreis', f:'Lungenvene — welches Blut?', b:'Sauerstoffreiches Blut! Sie führt ZUM Herzen (in den linken Vorhof).'},
  {id:'c-k7', topic:'kreis', f:'Hohlvenen', b:'Obere und untere Hohlvene bringen sauerstoffarmes Blut aus dem Körper in den rechten Vorhof.'},
  {id:'c-k8', topic:'kreis', f:'Warum „doppelter Kreislauf"?', b:'Das Blut fließt bei einer Runde zweimal durchs Herz: einmal durch die rechte, einmal durch die linke Hälfte.'},
  // Gefäße
  {id:'c-v1', topic:'gefaess', f:'Arterien', b:'Führen das Blut VOM Herzen weg. Dicke, elastische, muskulöse Wand (hoher Druck). Hier fühlt man den Puls.'},
  {id:'c-v2', topic:'gefaess', f:'Venen', b:'Führen das Blut ZUM Herzen hin. Dünnere Wand, haben Venenklappen.'},
  {id:'c-v3', topic:'gefaess', f:'Venenklappen', b:'Wie Ventile: lassen das Blut nur Richtung Herz fließen, verhindern das Zurückfließen (z. B. in den Beinen).'},
  {id:'c-v4', topic:'gefaess', f:'Was hilft dem Blut in den Venen zurück zum Herzen?', b:'Venenklappen + Muskelpumpe: Bewegte Muskeln drücken die Venen zusammen.'},
  {id:'c-v5', topic:'gefaess', f:'Puls', b:'Die Druckwelle in den Arterien bei jedem Herzschlag. Fühlbar am Handgelenk oder Hals. Ruhe: ca. 70–90 Schläge pro Minute.'},
  // Blut
  {id:'c-b1', topic:'blut', f:'Bestandteile des Blutes', b:'Blutplasma ≈ 55 %\nrote Blutzellen ≈ 42 %\nweiße Blutzellen + Blutplättchen ≈ 3 %'},
  {id:'c-b2', topic:'blut', f:'Rote Blutzellen (Erythrozyten)', b:'Transportieren Sauerstoff mit Hämoglobin. Haben keinen Zellkern, leben ca. 4 Monate, Form: eingedellte Scheibe.'},
  {id:'c-b3', topic:'blut', f:'Weiße Blutzellen', b:'Die Abwehr („Polizei"): machen Krankheitserreger unschädlich.'},
  {id:'c-b4', topic:'blut', f:'Blutplättchen', b:'Sorgen für die Blutgerinnung — verschließen Wunden (Schorf).'},
  {id:'c-b5', topic:'blut', f:'Blutplasma', b:'Der flüssige, gelbliche Teil. Transportiert Nährstoffe (Glukose), CO₂, Wärme, Hormone, Abfallstoffe.'},
  {id:'c-b6', topic:'blut', f:'Hämoglobin', b:'Roter Blutfarbstoff in den roten Blutzellen. Enthält Eisen und bindet den Sauerstoff.'},
  {id:'c-b7', topic:'blut', f:'Wie viel Blut hat ein Erwachsener?', b:'Etwa 5–6 Liter.'},
  {id:'c-b8', topic:'blut', f:'Weiße Blutzellen — Merkmale', b:'Farblos, unregelmäßig geformt, HABEN einen Zellkern, können ihre Form ändern. 4–10 Millionen pro ml Blut.'},
  {id:'c-b9', topic:'blut', f:'Blutplättchen — Merkmale', b:'Kleinste Bestandteile, kein Zellkern. 150–450 Millionen pro ml, leben 8–13 Tage.'},
  {id:'c-b10', topic:'blut', f:'Wie schließt sich eine Wunde?', b:'Blutplättchen verkleben → Fibrinfäden bilden ein Netz → Blutzellen verfangen sich → Pfropf → trocknet zu Schorf.'},
  {id:'c-b11', topic:'blut', f:'Eisenmangel: Warum blass und schlapp?', b:'Eisen steckt im Hämoglobin. Weniger Hämoglobin → weniger roter Farbstoff (blass) und weniger Sauerstoff in den Zellen → weniger Energie (müde).'},
  {id:'c-b12', topic:'blut', f:'Zu wenige Blutplättchen — was passiert?', b:'Das Blut gerinnt schlecht: Wunden bluten länger, schnell blaue Flecken, öfter Nasenbluten.'},
  {id:'c-b13', topic:'blut', f:'Wie viele rote Blutzellen?', b:'4–5 Milliarden pro ml Blut, 24–30 Billionen im ganzen Körper. Sie leben ca. 4 Monate.'},
];
function cardBox(p, id){ return ((p.cards||{})[id]||{}).box || 0; }
// Stapel für eine Runde: zuerst nie gesehen/niedrige Box, dann lange nicht gesehen.
function pickCards(p, n, topic){
  var pool = NAVI_CARDS.filter(function(c){ return !topic || c.topic===topic; });
  return pool.map(function(c){ var s=(p.cards||{})[c.id]||{}; return {c:c, k:(s.box||0)*10 + (s.last||0)/1e12 + Math.random()*4}; })
    .sort(function(a,b){ return a.k-b.k; }).slice(0, n).map(function(x){ return x.c; });
}
function recordCard(p, id, known){
  var cards = Object.assign({}, p.cards);
  var cur = Object.assign({box:0}, cards[id]);
  cur.box = known ? Math.min(3, (cur.box||0)+1) : 0;
  cur.up = cur.box > (cur.max||0);          // neue Höchst-Box → gibt Punkte
  cur.max = Math.max(cur.max||0, cur.box);
  cur.last = Date.now(); cur.n = (cur.n||0)+1;
  cards[id] = cur;
  return Object.assign({}, p, {cards:cards});
}

var NAVI_FIGURES = ['atemwege','atmung','gasaustausch','herz','herz_profi','kreislauf'];
var DRAG_NEEDED = 2;   // erfolgreiche Schiebe-Runden, dann wird getippt
var TYPE_NEEDED = 2;   // erfolgreiche Tipp-Runden = ⭐ gemeistert
var UNLOCK_PCT = 75;

function emptyProgress(){ return {v:1, ts:0, fig:{}, st:{}, q:{}, games:{}, cards:{}, test:{unlocked:false, attempts:[]}, bonus:{}}; }

function figState(p, id){ return (p.fig && p.fig[id]) || {drag:0, type:0, weak:{}}; }
function figMode(p, id){ var f=figState(p,id); return f.drag>=DRAG_NEEDED ? 'type' : 'drag'; }
function figMastered(p, id){ return figState(p,id).type>=TYPE_NEEDED; }

// Gesamtfortschritt in Prozent (0–100) mit Aufschlüsselung.
//   Geschichte  40 %  — 8 Stationen
//   Bilder      40 %  — je Bild: 2 Schiebe-Runden (40 %) + 2 Tipp-Runden (60 %)
//   Wissen      20 %  — jede Frage zweimal richtig
function naviProgress(p){
  p = p || emptyProgress();
  var st = NAVI_STATIONS.filter(function(s){ return p.st && p.st[s.n] && p.st[s.n].done; }).length / NAVI_STATIONS.length;
  var figs = NAVI_FIGURES.reduce(function(sum, id){
    var f = figState(p, id);
    return sum + (Math.min(f.drag,DRAG_NEEDED)/DRAG_NEEDED)*0.4 + (Math.min(f.type,TYPE_NEEDED)/TYPE_NEEDED)*0.6;
  }, 0) / NAVI_FIGURES.length;
  var qKnow = NAVI_QUESTIONS.reduce(function(sum, q){
    var s = (p.q && p.q[q.id]) || {ok:0};
    return sum + Math.min(s.ok||0, 2)/2;
  }, 0) / NAVI_QUESTIONS.length;
  // Wissen = Fragen (60 %) + Lernkarten (40 %, Karte ab Box 2 sicher)
  var cKnow = NAVI_CARDS.reduce(function(sum, c){ return sum + Math.min(cardBox(p, c.id), 2)/2; }, 0) / NAVI_CARDS.length;
  var know = qKnow*0.6 + cKnow*0.4;
  var pct = Math.round(st*40 + figs*40 + know*20);
  return {pct:pct, story:Math.round(st*100), figures:Math.round(figs*100), knowledge:Math.round(know*100),
          unlocked: true, // Probe-Arbeit seit 07.12.2026 immer offen; die 100 Bonuspunkte gibt es weiter erst ab UNLOCK_PCT
          reached: !!(p.test && p.test.unlocked) || pct>=UNLOCK_PCT};
}

// Schwächste Fragen zuerst: nie richtig < oft falsch < lange her.
function pickQuestions(p, n, topic){
  var pool = NAVI_QUESTIONS.filter(function(q){ return !topic || q.topic===topic; });
  var scored = pool.map(function(q){
    var s = (p.q && p.q[q.id]) || {ok:0, bad:0, last:0};
    var score = Math.min(s.ok||0,3)*10 - (s.bad||0)*3 + ((s.last||0)/1e12) + Math.random()*6;
    return {q:q, score:score};
  });
  scored.sort(function(a,b){ return a.score-b.score; });
  return scored.slice(0, n).map(function(x){ return x.q; });
}

function recordQuestion(p, id, ok){
  var q = Object.assign({}, p.q || {});
  var s = Object.assign({ok:0, bad:0}, q[id] || {});
  if(ok) s.ok++; else s.bad++;
  s.last = Date.now();
  q[id] = s;
  return Object.assign({}, p, {q:q});
}

// ─── Laden / Speichern ───────────────────────────────────────────────────────
function lsKey(pid){ return 'navi_progress_'+pid; }
function loadLocal(pid){
  try { var j = JSON.parse(localStorage.getItem(lsKey(pid))||'null'); return j && j.v ? j : null; } catch(e){ return null; }
}
function naviLoad(pid){
  var local = loadLocal(pid);
  return sbGet('settings', 'key=eq.'+lsKey(pid)+'&select=value').then(function(d){
    var remote = null;
    if(Array.isArray(d) && d[0]){ try { remote = JSON.parse(d[0].value); } catch(e){} }
    var best = (remote && (!local || (remote.ts||0) >= (local.ts||0))) ? remote : local;
    return Object.assign(emptyProgress(), best || {});
  }).catch(function(){ return Object.assign(emptyProgress(), local || {}); });
}
function naviSave(pid, p, keepalive){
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

function shuffled(a){
  var x = a.slice();
  for(var i=x.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=x[i]; x[i]=x[j]; x[j]=t; }
  return x;
}
// ─── Schriftliche Abfrage statt Auswahl ──────────────────────────────────────
// Hat Emma eine Multiple-Choice-Frage TYPED_AFTER-mal richtig beantwortet,
// kommt sie danach zum Eintippen (ohne die Antworten zu sehen). Pro Frage:
//   a    = erlaubte Antworten (wie bei 'type', Tippfehler werden toleriert)
//   kw   = Stichwortgruppen für Antworten in ganzen Sätzen: aus JEDER Gruppe
//          muss ein Wortstamm vorkommen (naviKeywords)
//   exact = keine Tippfehler-Toleranz (Zahlen, Gegensatzpaare wie Über-/Unterdruck)
//   show = Musterantwort, die bei einem Fehler angezeigt wird
var TYPED_AFTER = 2;
var NAVI_TYPED = {
  l1:{a:['Stickstoff']},
  l2:{a:['21 %','rund 21 %','21','21 Prozent','20,95 %'], exact:true},
  l3:{a:['4 %','rund 4 %','4','4 Prozent'], exact:true},
  w2:{kw:[['feucht'],['waerm'],['reinig']], show:'Sie wird angefeuchtet, erwärmt und gereinigt'},
  w4:{a:['100 m²','100 m2','100 Quadratmeter','100','etwa 100 m²','ein halber Tennisplatz','halber Tennisplatz','etwa 100 m² (ein halber Tennisplatz)'], show:'etwa 100 m² (ein halber Tennisplatz)', exact:true},
  w5:{a:['2','zwei','2 Bronchien','zwei Bronchien','in 2 Bronchien'], exact:true},
  a1:{a:['Zwischenrippenmuskeln','die Zwischenrippenmuskeln','Zwischenrippenmuskulatur']},
  a2:{a:['Zwerchfell','das Zwerchfell']},
  a4:{kw:[['zusammen','anspann','kontrahier'],['senk','flach']], show:'Es zieht sich zusammen und wird flacher (senkt sich)'},
  a5:{kw:[['heb','hoben','hoch','oben'],['weit','gross','groess']], show:'Sie werden angehoben, der Brustkorb wird weiter'},
  a6:{a:['Überdruck','Uberdruck'], exact:true},  // exact: „Unterdruck“ ist nur 2 Buchstaben entfernt
  a7:{kw:[['sport','anstreng','belast','bewegung']], show:'beim Sport / bei Anstrengung'},
  g1:{kw:[['lungenblaeschen','alveol'],['kapillar']], show:'zwischen Lungenbläschen und Kapillaren'},
  g2:{a:['Sauerstoff','O2']},
  g3:{a:['Kohlenstoffdioxid','Kohlendioxid','CO2']},
  g4:{a:['die roten Blutzellen','rote Blutzellen','Erythrozyten','Erythrozyt']},
  z2:{kw:[['kohlenstoffdioxid','kohlendioxid','co2'],['wasser','h2o'],['energie','atp']], show:'Kohlenstoffdioxid + Wasser + Energie'},
  z4:{a:['ATP']},
  z6:{kw:[['nahrung','essen']], show:'aus der Nahrung (im Magen-Darm zerlegt)'},
  z8:{a:['675','675-mal','675 mal','675 Atemzüge'], exact:true},
  h1:{a:['wie eine Faust','Faust','faustgroß']},
  h2:{a:['die rechte','rechte','rechts','rechte Herzhälfte','die rechte Herzhälfte']},
  h4:{a:['Segelklappen','Segelklappe']},
  h5:{kw:[['ventil','richtung','rueckfluss']], show:'Sie wirken wie Ventile: Blut fließt nur in eine Richtung'},
  h7:{kw:[['vorhof'],['kammer']], show:'einem Vorhof und einer Kammer'},
  h8:{a:['rechter Vorhof','der rechte Vorhof','rechten Vorhof','in den rechten Vorhof']},
  h9:{kw:[['kammer'],['arteri','aorta']], show:'zwischen den Kammern und den Arterien (Lungenarterie/Aorta)'},
  k2:{kw:[['recht'],['lunge'],['link']], show:'der rechten Herzhälfte durch die Lunge zur linken'},
  k3:{a:['linken Kammer','linke Kammer','der linken Kammer','in der linken Kammer']},
  k4:{kw:[['link']], show:'in die linke Herzhälfte (linker Vorhof)'},
  v1:{kw:[['weg','vom herzen']], show:'vom Herzen weg'},
  v2:{a:['Venen','Vene','die Venen']},
  v3:{a:['Arterien','Arterie','die Arterien']},
  v4:{a:['in den Kapillaren','Kapillaren','Kapillare','die Kapillaren']},
  v6:{kw:[['weg']], show:'Weil sie das Blut vom Herzen WEG führt'},
  v7:{a:['Kapillaren','Kapillare']},
  b1:{a:['Blutplasma','Plasma']},
  b4:{a:['Eisen']},
  b5:{kw:[['kern'],['scheib','delle','gedellt','donut']], show:'Sie haben keinen Zellkern und sind eingedellte Scheiben'},
  b6:{kw:[['krankheit','erreger','abwehr','bakteri','viren','schadstoff','unschaedlich']], show:'Krankheitserreger und Schadstoffe unschädlich machen'},
  b7:{kw:[['gerinn','verschliess','wunde','schorf']], show:'Blutgerinnung — Wunden verschließen'},
  b8:{kw:[['4 monat','vier monat','4monat']], show:'etwa 4 Monate'},
  b9:{kw:[['naehrstoff','co2','kohlen','waerme','hormon','salze','eiweiss','abfall','fluessig']], show:'Nährstoffe, CO₂, Wärme, Hormone — es ist der flüssige Teil'},
  b10:{kw:[['zentri']], show:'mit einer Zentrifuge'},
  b12:{kw:[['milliarde']], show:'4–5 Milliarden'},
  b13:{kw:[['laenger','staerker','blaue flecken','gerinn','bluten','blutet']], show:'Wunden bluten länger, schnell blaue Flecken'},
  b14:{kw:[['haemoglobin'],['sauerstoff']], show:'Weniger Hämoglobin → weniger Sauerstoff in den Zellen → weniger Energie'},
  b15:{kw:[['plaettchen','fibrin','pfropf','netz']], show:'Blutplättchen verkleben, Fibrinfäden bilden ein Netz → Pfropf → Schorf'},
};
// Liefert die Frage so, wie sie JETZT gestellt wird: bei Auswahlfragen, die
// schon oft genug richtig waren, als Tipp-Frage.
function typedVariant(p, q){
  if(!q || q.t!=='mc') return q;
  var t = NAVI_TYPED[q.id], s = p && p.q && p.q[q.id];
  if(!t || !s || (s.ok||0) < TYPED_AFTER) return q;
  var show = t.show || q.o[q.a];
  return Object.assign({}, q, {t:'type', a: t.a || [show], kw: t.kw || null, exact: !!t.exact, show: show, fromMc: true});
}
// Prüft eine getippte Antwort: 'ok' | 'typo' | false.
function checkTyped(q, input){
  if(q.kw) return naviKeywords(input, q.kw).count === q.kw.length ? 'ok' : false;
  if(q.exact){
    var x = naviNorm(input).replace(/ /g,'');
    return x && q.a.some(function(a){ return naviNorm(a).replace(/ /g,'')===x; }) ? 'ok' : false;
  }
  return naviCheck(input, q.a);
}

function questionById(id){ for(var i=0;i<NAVI_QUESTIONS.length;i++) if(NAVI_QUESTIONS[i].id===id) return NAVI_QUESTIONS[i]; return null; }

export {
  NAVI_TEST_DATE, NAVI_PLAYERS, naviAllowed, daysUntilTest,
  naviNorm, naviCheck, naviKeywords,
  NAVI_TOPICS, NAVI_QUESTIONS, NAVI_STATIONS, NAVI_TIPS,
  NAVI_RACE, NAVI_RACE_SHORT, NAVI_MEMORY, NAVI_DETECTIVE, parseDetective,
  NAVI_EXPLAIN, NAVI_MATCH, NAVI_TABLE, NAVI_CLOZE, NAVI_BREATH_SORT, NAVI_BLOOD, naviGrade,
  NAVI_TERMS2, NAVI_CLOZE2, parseCloze2, NAVI_FIX, NAVI_WHY, NAVI_GLOSSARY,
  NAVI_FIGURES, DRAG_NEEDED, TYPE_NEEDED, UNLOCK_PCT, NAVI_TYPED, TYPED_AFTER, typedVariant, checkTyped,
  emptyProgress, figState, figMode, figMastered, naviProgress, pickQuestions, recordQuestion,
  naviLoad, naviSave, shuffled, questionById,
  NAVI_CARDS, cardBox, pickCards, recordCard, NAVI_BREATH_TABLE,
};
