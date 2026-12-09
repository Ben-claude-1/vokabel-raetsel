// Geschichte (Klasse 6) — 1. Lernkontrolle „Frühzeit des Menschen“.
// Nach der Checkliste (Foto vom 05.12.2026):
//   1  Unterschied zwischen Quellen und Darstellungen erklären
//   2  Bedeutung des Feuers für die Menschen erklären
//   3  Lebensweise der Menschen in der Altsteinzeit beschreiben
//   4  Lebensweise in der Jungsteinzeit von der Altsteinzeit unterscheiden
//   5  Ursachen der Neolithischen Revolution erklären
//   6  erklären, was sich in der Metallzeit änderte
//
// Roter Faden wie bei NaWi und Musik: „Funke“, die kleine Flamme, reist mit dem
// Kind durch die Zeit (7 Stationen, Fragen nach jedem Absatz). Dazu Lernkarten,
// Wissens-Check, 5 Spiele, Merk-Tricks und eine Probe-Klassenarbeit ab 75 %.
//
// Inhalte stammen aus den fotografierten Arbeitsblättern (Chauvet-Höhle, Feuer,
// Jungsteinzeit M1–M7, Kelten). Goethe ist seit 09.12.2026 raus. Die Sicherungsdateien auf dem
// Schulportal (Tabelle Quellen/Darstellungen, AB2, Sicherung Neolithische
// Revolution) lagen nicht vor — dort ist das Standardwissen eingebaut.
//
// Fortschritt: settings-Zeile `geschichte_progress_<playerId>` (JSON-Text) plus
// localStorage; neuerer `ts` gewinnt. Punkte nur additiv über onUpdateScore.
import { HW_POST, SB_URL } from './config.js';
import { sbGet } from './api.js';

// ─── Antworten prüfen ────────────────────────────────────────────────────────
function gNorm(s){
  return String(s||'').toLowerCase()
    .replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss')
    .replace(/[-–—_/.,;:!?"“„()]/g,' ').replace(/\s+/g,' ').trim();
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
function gCheck(input, answers){
  var x = gNorm(input); if(!x) return false;
  var list = Array.isArray(answers) ? answers : [answers];
  var best = false;
  for(var i=0;i<list.length;i++){
    var a = gNorm(list[i]);
    if(x===a || x.replace(/ /g,'')===a.replace(/ /g,'')) return 'ok';
    if(lev(x.replace(/ /g,''), a.replace(/ /g,'')) <= tolerance(a.length)) best = 'typo';
  }
  return best;
}
function gKeywords(input, groups){
  var x = ' '+gNorm(input)+' ';
  var hits = groups.map(function(g){ return g.some(function(w){ return x.indexOf(gNorm(w))>=0; }); });
  return {hits:hits, count:hits.filter(Boolean).length};
}
// q.kw = Stichwortgruppen (alle nötig, oder q.need Stück), q.exact = nur genaue Treffer.
function checkTyped(q, input){
  if(q.kw){ var k = gKeywords(input, q.kw).count; return k >= (q.need || q.kw.length) ? 'ok' : false; }
  if(q.exact){
    var x = gNorm(input).replace(/ /g,'');
    return x && q.a.some(function(a){ return gNorm(a).replace(/ /g,'')===x; }) ? 'ok' : false;
  }
  return gCheck(input, q.a);
}
function gGrade(pct){
  if(pct>=0.95) return 1; if(pct>=0.85) return 2; if(pct>=0.70) return 3;
  if(pct>=0.55) return 4; if(pct>=0.40) return 5; return 6;
}
function shuffled(a){
  var x = a.slice();
  for(var i=x.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=x[i]; x[i]=x[j]; x[j]=t; }
  return x;
}
function pick(a){ return a[Math.floor(Math.random()*a.length)]; }

// ─── Themen (= Zeilen der Checkliste) ────────────────────────────────────────
var G_TOPICS = {
  quelle:{icon:'🔍', label:'Quellen & Darstellungen'},
  feuer: {icon:'🔥', label:'Das Feuer'},
  alt:   {icon:'🏹', label:'Altsteinzeit'},
  jung:  {icon:'🌾', label:'Jungsteinzeit & Neolithische Revolution'},
  metall:{icon:'⚒️', label:'Metallzeit & Kelten'},
  zeit:  {icon:'⏳', label:'Zeitstrahl'},
};

// ─── Fragen ──────────────────────────────────────────────────────────────────
// t: 'mc' | 'tf' | 'type' | 'order'.  x = Erklärung.  ty = Eintipp-Variante einer
// Auswahlfrage (kommt nach 2× richtig): {a:[…]} oder {kw:[[…],…], need}, show = Musterantwort.
var G_QUESTIONS = [
  // ── Quellen und Darstellungen ──
  {id:'q1', topic:'quelle', t:'mc', q:'Was ist eine historische Quelle?', o:['Etwas, das aus der Zeit selbst stammt, zum Beispiel ein Werkzeug oder eine Malerei','Ein Buch, das Historiker später über die Zeit geschrieben haben','Ein Film über das Leben früher','Eine nachgespielte Szene im Museum'], a:0,
    x:'Quellen sind Überreste und Zeugnisse aus der Zeit selbst. Man findet sie, man macht sie nicht nachträglich.',
    ty:{kw:[['aus der zeit','damals','selbst','original','ueberrest','zeugnis','stammt']], show:'Etwas, das aus der Zeit selbst stammt'}},
  {id:'q2', topic:'quelle', t:'mc', q:'Was ist eine historische Darstellung?', o:['Etwas, das später über die Vergangenheit erzählt oder zeigt, zum Beispiel ein Geschichtsbuch','Ein Fundstück aus einem Grab','Eine Höhlenmalerei','Ein Werkzeug aus Stein'], a:0,
    x:'Darstellungen entstehen später. Jemand hat sich Gedanken gemacht und zeigt oder erzählt die Vergangenheit — Bücher, Filme, Rekonstruktionszeichnungen.',
    ty:{kw:[['spaeter','nachtraeglich','heute','erzaehlt','zeigt','rekonstru','nachgestellt','nachgespielt','historiker','buch']], show:'Etwas, das später über die Vergangenheit erzählt oder zeigt'}},
  {id:'q3', topic:'quelle', t:'mc', q:'Welches Beispiel ist eine Quelle?', o:['Ein Faustkeil, der in der Erde gefunden wurde','Ein Film über die Steinzeit','Eine Rekonstruktionszeichnung von einem Dorf','Das Geschichtsbuch von Seite 19'], a:0, x:'Der Faustkeil ist ein echter Überrest aus der Steinzeit — eine Sachquelle.',
    ty:{kw:[['faustkeil','werkzeug','fund','knochen','malerei','schaedel']], show:'Der gefundene Faustkeil'}},
  {id:'q4', topic:'quelle', t:'mc', q:'Welches Beispiel ist eine Darstellung?', o:['Eine Rekonstruktionszeichnung vom Leben in der Jungsteinzeit','Der Bärenschädel in der Höhle','Ein keltischer Halsring aus Gold','Ein Tongefäß aus dem Boden'], a:0, x:'Eine Rekonstruktionszeichnung malt jemand heute, nach dem, was man weiß. Sie ist eine Darstellung.',
    ty:{kw:[['rekonstru','zeichnung','gemalt','bild']], show:'Die Rekonstruktionszeichnung'}},
  {id:'q5', topic:'quelle', t:'tf', q:'Der Bärenschädel aus der Grotte Chauvet ist eine Quelle.', a:true, x:'Richtig: Er liegt seit der Steinzeit dort. Der Text des Paläontologen darüber ist dagegen eine Darstellung.'},
  {id:'q6', topic:'quelle', t:'tf', q:'Ein Geschichtsbuch ist eine Quelle aus der Steinzeit.', a:false, x:'Falsch: Ein Geschichtsbuch wurde viel später geschrieben. Es ist eine Darstellung.'},
  {id:'q7', topic:'quelle', t:'mc', q:'Welche drei Arten von Quellen gibt es?', o:['Textquellen, Bildquellen, Sachquellen','Buchquellen, Filmquellen, Tonquellen','Alte, neue und moderne Quellen','Große, kleine und mittlere Quellen'], a:0, x:'Text (Briefe, Urkunden), Bild (Malereien, Fotos) und Sachquellen (Gegenstände, Knochen, Bauten).',
    ty:{kw:[['text','schrift'],['bild','mal'],['sach','gegenstand','objekt']], show:'Textquellen, Bildquellen, Sachquellen'}},
  {id:'q8', topic:'quelle', t:'mc', q:'Warum sind Darstellungen oft unterschiedlich, selbst wenn sie dasselbe beschreiben?', o:['Jede Darstellung zeigt nur einen Ausschnitt und betont andere Seiten','Weil einige davon gelogen haben','Weil es das Beschriebene gar nicht gab','Weil Darstellungen immer falsch sind'], a:0, x:'Darstellungen wählen aus. Clottes und White sehen dieselbe Höhle Chauvet und deuten sie verschieden. Kein Bild ist vollständig.',
    ty:{kw:[['ausschnitt','blickwinkel','perspektive','seite','betont','teil','sicht']], show:'Jede zeigt nur einen Ausschnitt / Blickwinkel'}},
  {id:'q9', topic:'quelle', t:'tf', q:'Eine Darstellung zeigt immer das ganze Bild der Vergangenheit.', a:false, x:'Falsch: Es entsteht „nie das ganze Bild, sondern immer nur ein Ausschnitt“.'},
  {id:'q11', topic:'quelle', t:'tf', q:'Wenn man etwas über die Steinzeit herausfinden will, hilft man sich mit Quellen und mit Darstellungen.', a:true, x:'Richtig: Quellen sind das Beweismaterial, Darstellungen erklären und deuten es.'},
  {id:'q12', topic:'quelle', t:'type', q:'Die Zeichnung „Steinzeitmensch am Feuer“ von heute: Quelle oder Darstellung?', a:['Darstellung','eine Darstellung'], x:'Sie wurde heute gezeichnet, niemand hat das Feuer damals gemalt. Also Darstellung.'},
  {id:'q13', topic:'quelle', t:'type', q:'Eine Höhlenmalerei, die vor 36 000 Jahren entstand: Quelle oder Darstellung?', a:['Quelle','eine Quelle','Bildquelle'], x:'Sie stammt aus der Zeit selbst. Sie ist eine Bildquelle.'},
  {id:'q14', topic:'quelle', t:'tf', q:'Die Rekonstruktion eines Webstuhls im Museum zeigt, wie man sich die Steinzeit vorstellt. Sie ist eine Darstellung.', a:true, x:'Richtig: Sie wurde nachgebaut, sie ist nicht original. Nachgebautes und Nachgespieltes sind Darstellungen.'},
  {id:'q15', topic:'quelle', t:'mc', q:'Was gehört auf deinem Blatt zusammen? Die Buchstaben Q und M bei den Bildern und Texten.', o:['Q = Quelle, M = Material (Darstellungstext)','Q = Quatsch, M = Mist','Q = Quiz, M = Merksatz','Beide heißen Quelle'], a:0, x:'Auf den Blättern stehen Q-Zahlen für Quellen (Q1–Q3) und M-Zahlen für Darstellungstexte (M1–M7).'},

  // ── Feuer ──
  {id:'f1', topic:'feuer', t:'mc', q:'Wozu nutzten die Menschen in der Steinzeit das Feuer?', o:['Zum Kochen und um Tongefäße durch Brennen fest zu machen','Nur zum Aufwärmen der Hände','Um Strom zu erzeugen','Um Metall zu pressen'], a:0, x:'Feuer wurde zum Kochen der Nahrung und zum Brennen von Gefäßen aus Ton benutzt (und gab Wärme und Licht).',
    ty:{kw:[['koch','erhitz','gebraten','essen','nahrung'],['gefaess','ton','brenn']], need:1, show:'Zum Kochen (und zum Brennen von Tongefäßen)'}},
  {id:'f2', topic:'feuer', t:'mc', q:'Warum war gekochtes Essen ein großer Vorteil?', o:['Vieles wurde bekömmlicher, leichter zu verdauen, und manche Wurzeln wurden erst so genießbar','Es schmeckte besser, sonst nichts','Es hielt ewig','Man brauchte keine Zähne mehr'], a:0, x:'Magen und Darm hatten weniger Arbeit. Die Menschen konnten mehr Energie aufnehmen.',
    ty:{kw:[['verdau','bekoemm','geniessbar','verdaulich','leichter','energie','weicher']], show:'Es ist leichter zu verdauen / bekömmlicher'}},
  {id:'f3', topic:'feuer', t:'mc', q:'Welches Organ wuchs laut Text über viele Jahrtausende, weil die Menschen mehr Energie aufnehmen konnten?', o:['Das Gehirn','Das Herz','Die Lunge','Der Magen'], a:0, x:'Das Gehirn wurde „im Laufe der folgenden Jahrtausende immer größer“.',
    ty:{a:['Gehirn','das Gehirn','Hirn'], exact:true}},
  {id:'f4', topic:'feuer', t:'mc', q:'Wann wurde laut Text das erste Feuerzeug erfunden?', o:['Vor etwa 32 000 Jahren','Vor etwa 3 000 Jahren','Vor etwa 300 Jahren','Vor etwa 300 000 Jahren'], a:0, x:'Vor etwa 32 000 Jahren — zwei Steine, die man aufeinanderschlägt.',
    ty:{kw:[['32']], show:'Vor etwa 32 000 Jahren'}},
  {id:'f5', topic:'feuer', t:'mc', q:'Aus welchen zwei Steinen bestand das erste Feuerzeug?', o:['Pyrit und Feuerstein','Granit und Marmor','Kreide und Sandstein','Gold und Silber'], a:0, x:'Pyrit (Schwefelkies) und Feuerstein. Schlägt man sie aufeinander, entsteht ein Funke.',
    ty:{kw:[['pyrit','schwefelkies'],['feuerstein','flint']], show:'Pyrit und Feuerstein'}},
  {id:'f6', topic:'feuer', t:'mc', q:'Was ist ein Zunderschwamm?', o:['Ein Pilz an Baumstämmen, der den Funken zum Glimmen bringt','Ein Schwamm zum Putzen','Ein Tier im Wasser','Ein Werkzeug aus Knochen'], a:0, x:'Der Zunderschwamm ist ein Pilz. Daher kommt „Das brennt wie Zunder“.',
    ty:{kw:[['pilz']], show:'Ein Pilz (an Baumstämmen)'}},
  {id:'f7', topic:'feuer', t:'tf', q:'Feuer entsteht auf natürlichem Weg zum Beispiel durch einen Blitz.', a:true, x:'Richtig: Blitzschlag in Bäume oder trockenes Gras kann Feuer auslösen. Die Menschen lernten später, es selbst zu machen.'},
  {id:'f8', topic:'feuer', t:'tf', q:'Durch das Kochen mussten Magen und Darm mehr arbeiten.', a:false, x:'Falsch: Gekochtes ist leichter zu verdauen. Magen und Darm hatten weniger Arbeit.'},
  {id:'f9', topic:'feuer', t:'type', q:'Nenne eine Wirkung des Feuers auf die Entwicklung des Menschen.', kw:[['gehirn','kochen','verdau','waerme','schutz','licht','energie','tiere','abschreck','gefaess']], need:1, show:'z. B.: Gekochtes Essen gab mehr Energie, das Gehirn wurde größer', x:'Mehr Energie durch Kochen → das Gehirn wuchs. Dazu: Wärme, Licht, Schutz vor wilden Tieren, Brennen von Tongefäßen.'},
  {id:'f10', topic:'feuer', t:'mc', q:'Welche Vorteile hatte das Feuer außer dem Kochen?', o:['Wärme, Licht und Schutz vor wilden Tieren','Mehr Zähne','Es hat Häuser gebaut','Es hat die Eiszeit beendet'], a:0, x:'Feuer wärmt in der Eiszeit, macht die Nacht hell und hält wilde Tiere fern.',
    ty:{kw:[['waerm'],['licht','hell','schutz','tiere']], need:2, show:'Wärme, Licht und Schutz'}},
  {id:'f11', topic:'feuer', t:'order', q:'Bringe in die Reihenfolge: Wie wurde Feuer genutzt?', a:['Funken mit Pyrit und Feuerstein schlagen','Zunderschwamm zum Glimmen bringen','Reisig anzünden','Essen garen'], x:'Erst der Funke, dann der Zunder, dann das Reisig — und dann kann man kochen.'},
  {id:'f12', topic:'feuer', t:'mc', q:'Wie konnte Feuer in der Natur entstehen, bevor die Menschen es selbst machen konnten?', o:['Durch Blitzeinschlag, Vulkanausbruch oder Waldbrand','Durch Regen und Schnee','Durch das Reiben von Blättern im Wind','Durch Mondlicht'], a:0, x:'Blitze, Vulkane und Wald- oder Steppenbrände entzündeten Feuer. Die Menschen nahmen die Glut mit und hielten sie am Brennen.',
    ty:{kw:[['blitz','gewitter'],['vulkan','waldbrand','steppenbrand','brand','lava']], need:1, show:'Blitzeinschlag, Vulkanausbruch, Waldbrand'}},

  // ── Altsteinzeit ──
  {id:'a1', topic:'alt', t:'mc', q:'Wie lebten die Menschen in der Altsteinzeit?', o:['Als Jäger, Sammler und Wildbeuter, sie zogen umher','Als Bauern in festen Dörfern','Als Händler in Städten','Als Schmiede in Werkstätten'], a:0, x:'Sie nahmen, was die Natur bot: Tiere jagen, Beeren und Wurzeln sammeln, Fische fangen.',
    ty:{kw:[['jaeger','jagen','sammler','sammeln','wildbeuter','nomade','umher']], show:'Als Jäger und Sammler (Wildbeuter)'}},
  {id:'a2', topic:'alt', t:'mc', q:'Wie nennt man Menschen, die ständig umherziehen und keinen festen Wohnort haben?', o:['Nomaden','Sesshafte','Bauern','Handwerker'], a:0, x:'Nomaden ziehen der Nahrung hinterher. Sesshaft = fester Wohnort.',
    ty:{a:['Nomaden','Nomade'], exact:true}},
  {id:'a3', topic:'alt', t:'mc', q:'Wo wohnten die Menschen der Altsteinzeit?', o:['In Höhlen, Zelten und Hütten','In Dörfern aus Lehmziegeln','In Steinhäusern mit Ziegeldach','In Burgen'], a:0, x:'Höhlen, Zelte aus Fell und Hütten aus Ästen oder Stroh — leicht auf- und abzubauen.',
    ty:{kw:[['hoehle','zelt','huette','iglu']], show:'In Höhlen, Zelten und Hütten'}},
  {id:'a4', topic:'alt', t:'mc', q:'Welche Waffen und Werkzeuge hatten sie?', o:['Speer, Faustkeil, Bogen und Pfeil, Messer aus Stein','Pflug und Sichel','Eisenschwert und Helm','Webstuhl und Spindel'], a:0, x:'Pflug, Sichel und Webstuhl gab es erst in der Jungsteinzeit.',
    ty:{kw:[['speer','faustkeil','bogen','pfeil','messer','stein','harpune']], show:'Speer, Faustkeil, Bogen und Pfeil, Messer'}},
  {id:'a5', topic:'alt', t:'mc', q:'Woraus machten die Menschen ihre Kleidung?', o:['Aus Leder und Fellen','Aus gewebter Wolle','Aus Baumwolle','Aus Metall'], a:0, x:'Gewebte Stoffe kamen erst mit Spinnen und Weben in der Jungsteinzeit.',
    ty:{kw:[['leder','fell']], show:'Aus Leder und Fellen'}},
  {id:'a6', topic:'alt', t:'mc', q:'Wie sah die Landschaft in der Altsteinzeit aus?', o:['Naturlandschaft','Kulturlandschaft','Stadtlandschaft','Wüste'], a:0, x:'Die Menschen veränderten die Natur noch kaum. Kulturlandschaft kam mit Feldern und Dörfern.',
    ty:{a:['Naturlandschaft','Natur'], exact:true}},
  {id:'a7', topic:'alt', t:'mc', q:'Wie nannte man die Zeit, in der der Homo sapiens nach Europa kam, vom Klima her?', o:['Eiszeit','Warmzeit','Regenzeit','Trockenzeit'], a:0, x:'Vor etwa 36 000 Jahren war es kalt: „Die Lebensbedingungen waren hart — es herrschte eine Eiszeit.“',
    ty:{a:['Eiszeit','die Eiszeit'], exact:true}},
  {id:'a8', topic:'alt', t:'mc', q:'Was bedeutet „Homo sapiens“ laut Fußnote?', o:['Wissenschaftlicher Begriff für den heutigen Menschen','Eine Menschenart der Urzeit','Eine Höhle in Frankreich','Ein Werkzeug'], a:0, x:'Der Neandertaler war dagegen „eine Menschenart der Urzeit“.',
    ty:{kw:[['heutig','jetzig','unser','moderne']], show:'Der heutige Mensch'}},
  {id:'a9', topic:'alt', t:'mc', q:'Wie lange lebten die Neandertaler schon in Europa, als der Homo sapiens kam?', o:['Seit etwa 300 000 Jahren','Seit etwa 3 000 Jahren','Seit etwa 36 Jahren','Gar nicht'], a:0, x:'Der Homo sapiens kam vor etwa 36 000 Jahren aus Zentralasien und traf auf die Neandertaler.',
    ty:{kw:[['300']], show:'Seit etwa 300 000 Jahren'}},
  {id:'a10', topic:'alt', t:'tf', q:'Die Menschen der Altsteinzeit bauten Getreide an.', a:false, x:'Falsch: Ackerbau gab es erst ab der Jungsteinzeit.'},
  {id:'a11', topic:'alt', t:'tf', q:'Die Altsteinzeit war die Zeit der Wildbeuter.', a:true, x:'Richtig: Wildbeuter nehmen, was die Natur von selbst hervorbringt.'},
  // Chauvet
  {id:'a12', topic:'alt', t:'mc', q:'In welchem Land liegt die Grotte Chauvet?', o:['Frankreich','Spanien','Deutschland','Italien'], a:0, x:'Südfrankreich, an der Ardèche. Die Höhle wurde 1994 von drei Höhlenforschern entdeckt.',
    ty:{a:['Frankreich','Südfrankreich'], exact:true}},
  {id:'a13', topic:'alt', t:'mc', q:'Wie alt sind die Malereien in der Grotte Chauvet?', o:['Etwa 36 000 Jahre','Etwa 3 600 Jahre','Etwa 360 Jahre','Etwa 36 Jahre'], a:0, x:'Vor etwa 36 000 Jahren — in der Altsteinzeit.',
    ty:{kw:[['36']], show:'Etwa 36 000 Jahre'}},
  {id:'a14', topic:'alt', t:'mc', q:'Was ist auf den Wänden der Grotte Chauvet vor allem zu sehen?', o:['Etwa 420 Bilder meist wilder Tiere','Menschen beim Ackerbau','Landkarten','Sterne'], a:0, x:'Nashörner, Löwen, Pferde, Leoparden, Mammuts … mit Perspektive und Schattierung — sehr früh!',
    ty:{kw:[['tier']], show:'Tiere (etwa 420 Bilder wilder Tiere)'}},
  {id:'a15', topic:'alt', t:'mc', q:'Was ist die Stundenfrage zu den Höhlenmalereien?', o:['Warum wurde dieses Bild gemalt?','Wer hat die Höhle gebaut?','Wie viele Tiere gab es?','Wann wurde Farbe erfunden?'], a:0, x:'Das ist die Frage, über die die Forscher streiten.',
    ty:{kw:[['warum'],['bild','gemalt','malerei']], show:'Warum wurde dieses Bild gemalt?'}},
  {id:'a16', topic:'alt', t:'mc', q:'Was meint der Paläontologe Jean Clottes, warum die Bilder gemalt wurden?', o:['Die Höhle war ein heiliger Ort, Priester bereiteten sich dort auf den Übergang in eine andere Welt vor','Die Menschen wollten Platz an den Wänden füllen','Die Bilder waren eine Speisekarte','Es war ein Klassenzimmer'], a:0, x:'Clottes: „Zweifellos war die Höhle ein sakraler (heiliger) Ort.“',
    ty:{kw:[['heilig','sakral','priester','religi','jenseits','kult','altar']], show:'Die Höhle war ein heiliger Ort'}},
  {id:'a17', topic:'alt', t:'mc', q:'Welche Hinweise (Indizien) sieht der Paläontologe für einen heiligen Ort?', o:['Wenige Fußspuren, nicht genutzte Feuerstelle, heilige Tiere, Bärenschädel auf einem Stein wie ein Altar','Viele Fußspuren und eine große Küche','Werkzeuge und Betten','Ein Eingangstor'], a:0, x:'Die Höhle wurde nicht bewohnt: nur wenige Spuren im Lehm, die Feuerstelle war unbenutzt.',
    ty:{kw:[['fussspur','feuerstelle','baer','altar','schaedel','tier']], need:2, show:'Wenige Fußspuren, ungenutzte Feuerstelle, Bärenschädel als Altar'}},
  {id:'a18', topic:'alt', t:'mc', q:'Was fand man in der Höhle auf einem großen Stein?', o:['Einen Bärenschädel','Einen Faustkeil','Ein Schwert','Eine Tonschale'], a:0, x:'Er wurde offensichtlich von Menschenhand platziert. Die Experten halten ihn für eine Art Altar.',
    ty:{kw:[['baer','schaedel']], show:'Einen Bärenschädel'}},
  {id:'a19', topic:'alt', t:'mc', q:'Wer widerspricht Clottes? („Das ist viel zu spekulativ“)', o:['Forscher aus den USA und Großbritannien, z. B. Randall White','Alle französischen Forscher','Die Höhlenforscher','Niemand'], a:0, x:'Nicht jede Höhlenmalerei muss aus spirituellen Motiven entstanden sein. Spekulativ = nicht auf Tatsachen beruhend.',
    ty:{kw:[['white','usa','amerika','grossbritannien','england','randall']], show:'Randall White und andere Forscher aus den USA/Großbritannien'}},
  {id:'a20', topic:'alt', t:'tf', q:'Alle Forscher sind sich einig, warum die Bilder gemalt wurden.', a:false, x:'Falsch: Nur bei einem Punkt sind sie einig: Für die Maler war der Bär ein heiliges Tier. Sonst gibt es Streit.'},
  {id:'a21', topic:'alt', t:'mc', q:'Was bedeutet „spekulativ“?', o:['Nicht auf Tatsachen beruhend','Besonders teuer','Sehr genau','Gemalt'], a:0, x:'Fußnote 9 auf dem Blatt: „Nicht auf Tatsachen beruhend.“',
    ty:{kw:[['tatsache','beweis','vermut','geraten','nicht belegt']], show:'Nicht auf Tatsachen beruhend'}},
  {id:'a22', topic:'alt', t:'tf', q:'Ein Paläontologe beschäftigt sich mit den Lebewesen der Vergangenheit.', a:true, x:'Richtig. Paläontologie = Wissenschaft von den Lebewesen der Vergangenheit.'},
  {id:'a23', topic:'alt', t:'type', q:'Nenne ein Tier, das in der Grotte Chauvet gemalt wurde.', kw:[['nashorn','loewe','pferd','leopard','mammut','baer','hoehlenloewe','bison','auerochs']], need:1, show:'z. B. Löwe, Nashorn, Pferd, Leopard, Mammut, Bär', x:'Nashörner, Löwen, Pferde, Leoparden, Mammuts und Bären.'},

  // ── Jungsteinzeit / Neolithische Revolution ──
  {id:'j1', topic:'jung', t:'mc', q:'Wann begann etwa die Jungsteinzeit?', o:['Um 9000 v. Chr.','Um 900 v. Chr.','Um 2200 v. Chr.','Um 36 000 v. Chr.'], a:0, x:'Um 9000 v. Chr. setzte der Wandel ein, zuerst in Vorderasien.',
    ty:{kw:[['9000','9 000','neuntausend']], show:'Um 9000 v. Chr.'}},
  {id:'j2', topic:'jung', t:'mc', q:'Wo begann die neue Lebensweise?', o:['In Vorderasien, im heutigen Irak an Euphrat und Tigris','In Südamerika','Am Nordpol','In Deutschland'], a:0, x:'In der besonders fruchtbaren Region zwischen Euphrat und Tigris. Von dort breitete sie sich aus.',
    ty:{kw:[['vorderasien','irak','euphrat','tigris','orient','mesopotamien']], show:'In Vorderasien (Irak, Euphrat und Tigris)'}},
  {id:'j3', topic:'jung', t:'mc', q:'Was bedeutet „sesshaft“?', o:['Dauerhaft an einem Ort leben','Viel sitzen','Auf dem Pferd reisen','In Höhlen wohnen'], a:0, x:'Sesshaft heißt, ein festes Zuhause zu haben. Das Gegenteil von Nomaden.',
    ty:{kw:[['dauerhaft','fest','ein ort','einem ort','nicht umher','bleib','wohnort']], show:'Dauerhaft an einem Ort leben'}},
  {id:'j4', topic:'jung', t:'mc', q:'Welche Tiere hielten und züchteten die Menschen?', o:['Schafe, Ziegen, Schweine und Rinder','Löwen und Bären','Mammuts','Wölfe und Adler'], a:0, x:'Erst als Fleischquelle, bald auch für Milch und Wolle. Ab etwa 5000 v. Chr. auch Esel und Pferde zum Ziehen, Tragen und Reiten.',
    ty:{kw:[['schaf','ziege','schwein','rind','kuh']], need:2, show:'Schafe, Ziegen, Schweine, Rinder'}},
  {id:'j5', topic:'jung', t:'mc', q:'Wofür wurden die Tiere neben dem Fleisch geschätzt?', o:['Für Milch und Wolle','Für Strom','Für Papier','Für Kleber'], a:0, x:'Aus der Wolle entstanden Stoffe für Kleidung und Decken — dafür brauchte man neue Techniken: Spinnen und Weben.',
    ty:{kw:[['milch','wolle']], need:1, show:'Milch und Wolle'}},
  {id:'j6', topic:'jung', t:'mc', q:'Welche neuen Techniken entstanden aus der Wolle?', o:['Spinnen und Weben','Schmieden und Gießen','Malen und Zeichnen','Jagen und Sammeln'], a:0, x:'Mit Spindel und Webstuhl machte man Garn und Stoff.',
    ty:{kw:[['spinn','web']], need:1, show:'Spinnen und Weben'}},
  {id:'j40', topic:'jung', t:'mc', q:'Wofür war der Wagen in der Jungsteinzeit besonders wichtig?', o:['Mit Zugtieren schwere Lasten wie Ernte und Holz transportieren','Um schneller zu jagen','Um Vorräte vor Mäusen zu schützen','Um Stoffe zu weben'], a:0, x:'Wagen + Zugtiere (Rinder) = schwere Lasten über weitere Strecken. Vorräte schützte man mit Keramik, Stoffe machte der Webstuhl.',
    ty:{kw:[['transport','last','tragen','ziehen','ernte','holz','befoerder']], show:'Schwere Lasten mit Zugtieren transportieren'}},
  {id:'j41', topic:'jung', t:'mc', q:'Warum war Keramik (Tongefäße) für die sesshaften Bauern so wichtig?', o:['Man konnte Vorräte sicher lagern und darin kochen','Man konnte damit Felder pflügen','Sie diente als Geld','Man baute damit Wagen'], a:0, x:'In Tongefäßen blieben Getreide und andere Vorräte trocken und sicher vor Mäusen. Man konnte darin auch kochen.',
    ty:{kw:[['vorrat','lager','aufbewahr','speicher','kochen']], show:'Vorräte sicher lagern (und darin kochen)'}},
  {id:'j7', topic:'jung', t:'mc', q:'Welche Geräte brauchte man für den Ackerbau?', o:['Pflug und Hacke (und die Sichel)','Faustkeil und Speer','Schwert und Schild','Bogen und Pfeil'], a:0, x:'Pflug und Hacke zum Bearbeiten des Bodens, Sichel zum Ernten.',
    ty:{kw:[['pflug','hacke','sichel']], need:1, show:'Pflug und Hacke'}},
  {id:'j8', topic:'jung', t:'mc', q:'Was machten die Menschen jetzt mit dem Getreide?', o:['Gezielt aussäen, ernten, Vorräte anlegen und Getreide züchten','Es nur aufsammeln','Es wegwerfen','Es verbrennen'], a:0, x:'Ackerbau heißt säen und ernten. Der Vorrat half durch den Winter.',
    ty:{kw:[['saeen','aussaeen','ernte','vorrat','anbau','zuecht']], show:'Aussäen, ernten, Vorräte anlegen'}},
  {id:'j9', topic:'jung', t:'mc', q:'Wie sahen die ersten Häuser aus?', o:['Gerüst aus Stämmen mit Flechtwänden, mit Lehm verputzt (später Lehmziegel)','Stein auf Stein mit Beton','Zelte aus Fell','Hochhäuser'], a:0, x:'Die Häuser waren größer und stabiler und boten Platz für Vorräte.',
    ty:{kw:[['lehm','holz','flecht','staemme','stroh','reet']], show:'Aus Holz, Flechtwänden und Lehm'}},
  {id:'j10', topic:'jung', t:'mc', q:'Warum entstanden Berufe und Arbeitsteilung?', o:['Für neue Werkzeuge und Gefäße brauchte man besonderes Wissen — Fachleute entwickelten sich','Weil die Menschen faul waren','Weil es die Schule gab','Weil sie Geld hatten'], a:0, x:'M3: Das Handwerk entsteht. Viele Neuerungen gehen auf Frauen zurück.',
    ty:{kw:[['wissen','fertigkeit','fachleute','spezial','werkzeug','gefaess','besonder']], show:'Man brauchte besonderes Wissen, Fachleute entwickelten sich'}},
  {id:'j11', topic:'jung', t:'mc', q:'Warum wurden die Dörfer befestigt?', o:['Unterschiedlicher Besitz führte zu Konflikten und Überfällen','Wegen der Kälte','Damit die Tiere nicht weglaufen','Aus Langeweile'], a:0, x:'Wo mehr Besitz ist, wird gestritten. Außerdem mussten neue Regeln für das Miteinander entstehen.',
    ty:{kw:[['besitz','konflikt','ueberfall','streit','raub','verteidig','schutz']], show:'Wegen Besitz, Konflikten und Überfällen'}},
  {id:'j12', topic:'jung', t:'mc', q:'Was ist die „Neolithische Revolution“?', o:['Der Übergang von Jagen und Sammeln zu Ackerbau und Viehzucht','Eine Schlacht um 9000 v. Chr.','Der Beginn der Eisenzeit','Die Entdeckung des Feuers'], a:0, x:'Neolithisch = jungsteinzeitlich (griechisch). Es war ein großer Umbruch in der Lebensweise.',
    ty:{kw:[['ackerbau','viehzucht','bauer','sesshaft','landwirtschaft'],['uebergang','wandel','umbruch','jagen','sammeln','veraender','neue lebensweise','lebensweise']], need:1, show:'Der Wandel von Jagen/Sammeln zu Ackerbau und Viehzucht'}},
  {id:'j13', topic:'jung', t:'mc', q:'Warum nennt man es „Revolution“, obwohl es nicht plötzlich passierte?', o:['Es war ein tiefgreifender Umbruch, aber er dauerte Jahrhunderte bis Jahrtausende','Weil es eine Schlacht gab','Weil es nur einen Tag dauerte','Weil alle gleichzeitig umzogen'], a:0, x:'Alte und neue Lebensform bestanden lange nebeneinander, teils in Mischformen (M7).',
    ty:{kw:[['langsam','jahrhundert','jahrtausend','allmaehlich','lange','nebeneinander','mischform']], show:'Der Umbruch war riesig, dauerte aber sehr lange'}},
  {id:'j14', topic:'jung', t:'tf', q:'Die neolithische Revolution geschah innerhalb weniger Jahre.', a:false, x:'Falsch: Sie dauerte viele Jahrhunderte und Jahrtausende.'},
  {id:'j15', topic:'jung', t:'mc', q:'Welche Ursache hatte die Neolithische Revolution (M5) vor allem?', o:['Klimaveränderungen nach der Eiszeit','Der Bau der Pyramiden','Die Erfindung des Eisens','Ein Krieg mit den Kelten'], a:0, x:'Die letzte Eiszeit endete: Gletscher zogen sich zurück, es wurde wärmer, Wälder wuchsen, der Boden wurde fruchtbarer — die Jagd wurde schwieriger.',
    ty:{kw:[['klima','eiszeit','waerm','temperatur','gletscher']], show:'Das Klima änderte sich, die Eiszeit endete'}},
  {id:'j16', topic:'jung', t:'mc', q:'Was geschah nach dem Ende der letzten Eiszeit?', o:['Gletscher zogen sich zurück, es wurde wärmer, Wälder breiteten sich aus','Es wurde kälter','Die Flüsse trockneten aus','Alle Tiere starben'], a:0, x:'Der Boden wurde fruchtbarer, die Jagd aber schwieriger.',
    ty:{kw:[['waerm','gletscher','wald','fruchtbar']], need:2, show:'Gletscher zogen sich zurück, es wurde wärmer, der Boden fruchtbarer'}},
  {id:'j17', topic:'jung', t:'mc', q:'Welche weitere mögliche Ursache nennt der Text?', o:['Die herkömmliche Ernährung reichte für die wachsende Bevölkerung nicht mehr','Zu viele Löwen','Zu wenig Wasser zum Trinken','Neue Gesetze'], a:0, x:'Möglich ist außerdem, dass die alten Ernährungsweisen die wachsende Bevölkerung nicht mehr satt machten.',
    ty:{kw:[['bevoelker','nahrung','ernaehr','hunger','satt','mehr menschen','versorg']], show:'Es wurden mehr Menschen und die Nahrung reichte nicht'}},
  {id:'j18', topic:'jung', t:'mc', q:'Was erkannten die Menschen, als sie die Natur genauer beobachteten?', o:['Wo sie im Vorjahr Körner gelagert hatten, wuchs besonders viel neues Getreide','Dass Steine schwimmen','Dass Feuer heiß ist','Dass es im Winter schneit'], a:0, x:'Daraus lernten sie, gezielt auszusäen.',
    ty:{kw:[['koerner','getreide','saat','saeen','sprie','wachs','sprossen']], show:'Wo Körner lagen, wuchs neues Getreide'}},
  {id:'j19', topic:'jung', t:'type', q:'Nenne zwei Ursachen der Neolithischen Revolution.', kw:[['klima','eiszeit','waerm','gletscher'],['bevoelker','nahrung','ernaehr','hunger'],['beobacht','koerner','saat','sprie','natur'],['fruchtbar','wald','boden']], need:2, show:'z. B.: Klimawandel nach der Eiszeit; die Bevölkerung wuchs und brauchte mehr Nahrung', x:'Ursachen: Klima, mehr Menschen/Hunger, genaue Naturbeobachtung (Körner sprießen).'},
  {id:'j20', topic:'jung', t:'mc', q:'Was heißt „Kulturlandschaft“?', o:['Von Menschen geformte Landschaft mit Feldern und Siedlungen','Eine unberührte Wildnis','Ein Museum','Eine Insel'], a:0, x:'Die Menschen veränderten ihre Umgebung (M6): Wälder wurden gerodet, Felder angelegt.',
    ty:{kw:[['mensch','felder','siedlung','geformt','veraender','gemacht','gestalt']], show:'Von Menschen geformte Landschaft (Felder, Siedlungen)'}},
  {id:'j21', topic:'jung', t:'mc', q:'Wie gewann man Platz für Felder und Siedlungen?', o:['Wälder wurden mit Feuer gerodet (Brandrodung)','Man baute Berge ab','Man trocknete das Meer','Man kaufte Land'], a:0, x:'Brandrodung. Zu intensive Nutzung konnte den Boden unfruchtbar machen. Das Weiden im Wald schadete durch „Viehverbiss“.',
    ty:{a:['Brandrodung','Roden','Rodung','Wälder roden','mit Feuer roden'], kw:null}},
  {id:'j22', topic:'jung', t:'mc', q:'Wo wohnten die Menschen der Jungsteinzeit?', o:['In Dörfern in Häusern aus Holz, Lehm und Stroh','Nur in Höhlen','In Zelten, immer woanders','In Burgen'], a:0, x:'Dörfer mit größeren, stabilen Häusern. Sie boten Platz für Vorratsspeicherung.',
    ty:{kw:[['dorf','haus','holz','lehm','stroh','reet']], show:'In Dörfern in Häusern aus Holz, Lehm und Stroh'}},
  {id:'j23', topic:'jung', t:'mc', q:'Worin bewahrten die Menschen ihre Vorräte auf?', o:['In selbst getöpferten Tongefäßen und Körben','In Kühlschränken','In Dosen aus Metall','Gar nicht'], a:0, x:'Tongefäße (Keramik, Q3) wurden durch Brennen im Feuer fest.',
    ty:{kw:[['ton','gefaess','topf','korb','keramik']], show:'In Tongefäßen und Körben'}},
  {id:'j25', topic:'jung', t:'order', q:'Bringe die Ursachen und Folgen in eine Reihenfolge: Von der Eiszeit zum Dorf.', a:['Die Eiszeit endet, es wird wärmer','Der Boden wird fruchtbarer, Getreide wächst','Die Menschen säen gezielt aus','Sie bleiben am Feld: sesshaft','Dörfer mit Vorräten entstehen'], x:'Klima → Boden → Säen → Sesshaftigkeit → Dorf.'},

  // ── Metallzeit & Kelten ──
  {id:'m1', topic:'metall', t:'mc', q:'Wann begann etwa die Metallzeit in Europa?', o:['Um 2200 v. Chr.','Um 9000 v. Chr.','Um 500 n. Chr.','Um 36 000 v. Chr.'], a:0, x:'Ab etwa 2200 v. Chr. gewannen Metalle an Bedeutung.',
    ty:{kw:[['2200','2 200']], show:'Um 2200 v. Chr.'}},
  {id:'m2', topic:'metall', t:'mc', q:'Welches Metall nutzten die Menschen als erstes (schon im 6. Jahrtausend v. Chr. im Vorderen Orient)?', o:['Kupfer','Eisen','Gold','Stahl'], a:0, x:'Kupfer war aber recht weich. Man suchte nach festeren Materialien.',
    ty:{a:['Kupfer'], exact:true}},
  {id:'m3', topic:'metall', t:'mc', q:'Woraus besteht Bronze?', o:['Kupfer und Zinn (im Verhältnis 9:1)','Eisen und Kohle','Gold und Silber','Zinn und Blei'], a:0, x:'Bronze = Legierung aus Kupfer und Zinn im Verhältnis 9:1. Sie war deutlich widerstandsfähiger als Kupfer.',
    ty:{kw:[['kupfer'],['zinn']], show:'Kupfer und Zinn'}},
  {id:'m4', topic:'metall', t:'mc', q:'Was ist eine Legierung?', o:['Eine Mischung aus Metallen','Ein Erz in der Erde','Ein Werkzeug','Eine Höhle'], a:0, x:'Mischt man Metalle, entsteht eine Legierung. Bronze ist eine.',
    ty:{kw:[['mischung','gemisch','mischt','mehrere metall','verbindung']], show:'Eine Mischung aus Metallen'}},
  {id:'m5', topic:'metall', t:'mc', q:'Welches Metall ist noch robuster als Bronze und leitete die Eisenzeit ein?', o:['Eisen','Kupfer','Zinn','Gold'], a:0, x:'Die Verarbeitung von Eisen leitete in Mitteleuropa um 800 v. Chr. die Eisenzeit ein.',
    ty:{a:['Eisen'], exact:true}},
  {id:'m6', topic:'metall', t:'mc', q:'Wann begann die Eisenzeit in Mitteleuropa?', o:['Um 800 v. Chr.','Um 2200 v. Chr.','Um 9000 v. Chr.','Um 1000 n. Chr.'], a:0, x:'Um 800 v. Chr.',
    ty:{kw:[['800']], show:'Um 800 v. Chr.'}},
  {id:'m7', topic:'metall', t:'mc', q:'Woraus gewinnt man Metalle?', o:['Aus Erzen in Gesteinsschichten, die im Bergwerk abgebaut werden','Aus Pflanzen','Aus Wasser','Aus Tierknochen'], a:0, x:'Durch Erhitzen auf hohe Temperaturen schmilzt das Metall aus dem Erz.',
    ty:{kw:[['erz']], show:'Aus Erzen (im Bergwerk)'}},
  {id:'m8', topic:'metall', t:'mc', q:'Wie wird Metall geformt?', o:['Gegossen, geschmiedet, gewalzt','Geklebt und gefaltet','Gewebt und gestrickt','Gemalt'], a:0, x:'Metall lässt sich schmelzen und gießen, schmieden und walzen.',
    ty:{kw:[['giess','gegossen','schmied','geschmied','walz']], need:2, show:'Gegossen, geschmiedet, gewalzt'}},
  {id:'m9', topic:'metall', t:'mc', q:'Welche Eigenschaften hat Metall für Werkzeuge?', o:['Sehr robust, bei hoher Hitze aus Erz zu gewinnen, formbar, stabiler als Holz','Es schwimmt','Es ist weicher als Holz','Es verrottet schnell'], a:0, x:'Stein ist hart, aber schwer zu bearbeiten und unhandlich; Holz ist leicht zu bearbeiten, aber nicht stabil. Metall verbindet beides.',
    ty:{kw:[['robust','stabil','haltbar','fest','widerstand','hart','formbar','schmelz']], show:'Robust, stabil, formbar'}},
  {id:'m10', topic:'metall', t:'mc', q:'Welche Vor- und Nachteile hatte Stein (Infobox)?', o:['Sehr hart und langlebig, aber schwer zu bearbeiten und unhandlich beim Transport','Weich und leicht','Rostete schnell','Er war nicht verfügbar'], a:0, x:'Holz: leicht zu bearbeiten und gut verfügbar, aber vergänglich und nicht so stabil.',
    ty:{kw:[['hart','langlebig','haltbar'],['schwer','unhandlich','bearbeit','transport']], need:1, show:'Hart und langlebig, aber schwer zu bearbeiten'}},
  {id:'m11', topic:'metall', t:'mc', q:'Wer waren die Kelten?', o:['Ein Volk, das geschickt mit Metall umging und um 500 v. Chr. weite Gebiete Europas besiedelte','Ein Volk der Steinzeit','Ein römischer Stamm','Ein Volk in Amerika'], a:0, x:'Die Römer nannten sie Gallier. Eine Gallier-Figur: der Schmied (D1).',
    ty:{kw:[['metall','schmied','europa','gallier','stamm','volk']], show:'Ein Volk, das gut mit Metall umgehen konnte (Gallier)'}},
  {id:'m12', topic:'metall', t:'mc', q:'Wie nannten die Römer die Kelten?', o:['Gallier','Germanen','Wikinger','Griechen'], a:0, x:'Gallier.', ty:{a:['Gallier'], exact:true}},
  {id:'m13', topic:'metall', t:'mc', q:'Woher stammt unser Wissen über die Kelten, obwohl sie nichts Schriftliches hinterließen?', o:['Aus Berichten griechischer und römischer Autoren (und aus Funden)','Aus ihren Tagebüchern','Aus Handyvideos','Aus Märchen'], a:0, x:'Die Kelten selbst haben keine schriftlichen Aufzeichnungen hinterlassen.',
    ty:{kw:[['roemer','grieche','autor','bericht','fund','archaeolog']], show:'Aus Berichten von Griechen und Römern'}},
  {id:'m14', topic:'metall', t:'mc', q:'Was ist ein Oppidum?', o:['Ein größeres befestigtes Zentrum der Kelten, das einer Stadt ähnelt','Ein Schwert','Ein Grab','Ein Gewürz'], a:0, x:'Im 3. und 2. Jh. v. Chr. entstanden befestigte Zentren mit Wällen. Ein Beispiel liegt bei Oberursel im Taunus (Hessen).',
    ty:{kw:[['befestigt','wall','stadt','siedlung','zentrum']], show:'Eine befestigte, stadtähnliche Siedlung der Kelten'}},
  {id:'m15', topic:'metall', t:'mc', q:'Welche neuen Berufe entstanden bei den Kelten (Arbeitsteilung)?', o:['Schmied, Töpfer, Bergmann, Steinmetz und Händler','Lehrer und Ärzte','Polizisten','Programmierer'], a:0, x:'Durch Spezialisierung stieg die Produktion. Die Menschen hatten weniger Zeit für Landwirtschaft.',
    ty:{kw:[['schmied','toepfer','bergmann','steinmetz','haendler']], need:2, show:'Schmied, Töpfer, Bergmann, Steinmetz, Händler'}},
  {id:'m16', topic:'metall', t:'mc', q:'Was machten die Händler?', o:['Sie brachten Rohstoffe und Waren über große Entfernungen und ermöglichten weiträumigen Austausch','Sie bauten Häuser','Sie malten Bilder','Sie jagten Mammuts'], a:0, x:'Fernhandel wurde wichtig. Mit zunehmendem Tauschhandel konnten Einzelne Reichtum ansammeln.',
    ty:{kw:[['rohstoff','ware','handel','austausch','tausch','entfern']], show:'Sie brachten Rohstoffe und Waren weit weg (Austausch)'}},
  {id:'m17', topic:'metall', t:'mc', q:'Was änderte sich in der Gesellschaft durch Reichtum und Handel?', o:['Es bildete sich eine Hierarchie mit „oben“ und „unten“','Alle waren gleich','Es gab keine Berufe mehr','Alle zogen weg'], a:0, x:'An der Spitze standen mächtige Fürsten oder Häuptlinge. In der Jungsteinzeit gab es das noch nicht so ausgeprägt.',
    ty:{kw:[['hierarchie','oben','unten','fuerst','haeuptling','reich','arm','unterschied','schicht']], show:'Es entstand eine Hierarchie (oben und unten)'}},
  {id:'m18', topic:'metall', t:'mc', q:'Wer stand an der Spitze der Gesellschaft?', o:['Mächtige Fürsten oder Häuptlinge','Die Bauern','Die Händler','Die Kinder'], a:0, x:'Sie herrschten über die Stämme und kontrollierten den Fernhandel. Sie wurden in prunkvollen Hügelgräbern bestattet.',
    ty:{kw:[['fuerst','haeuptling']], show:'Fürsten oder Häuptlinge'}},
  {id:'m19', topic:'metall', t:'mc', q:'Wer waren die Druiden?', o:['Religiöse Autoritäten, die keine Steuern zahlten und nicht in den Krieg zogen','Keltische Schmiede','Händler','Bauern'], a:0, x:'Eine besondere gesellschaftliche Stellung hatten die Druiden.',
    ty:{kw:[['religi','priester','glaub','autoritaet']], show:'Religiöse Autoritäten (Priester)'}},
  {id:'m20', topic:'metall', t:'mc', q:'Wo wurden mächtige Kelten begraben?', o:['In auffälligen Hügelgräbern mit prunkvollen Beigaben','In Höhlen','In Pyramiden','Gar nicht'], a:0, x:'Hügelgräber.', ty:{kw:[['huegel']], show:'In Hügelgräbern'}},
  {id:'m21', topic:'metall', t:'tf', q:'Bronze ist weicher als Kupfer.', a:false, x:'Falsch: Bronze ist härter und widerstandsfähiger. Darum wurde sie erfunden.'},
  {id:'m22', topic:'metall', t:'tf', q:'Die Kelten fertigten aus Metall nur Waffen.', a:false, x:'Falsch: Auch zahlreiche Alltagsgegenstände.'},
  {id:'m23', topic:'metall', t:'tf', q:'Die Kelten lebten in Stämmen.', a:true, x:'Richtig. Sie verbreiteten sich durch Wanderungen und kriegerische Unternehmungen über große Teile Europas.'},
  {id:'m24', topic:'metall', t:'tf', q:'Keltische Sprachen werden heute noch gesprochen, zum Beispiel in Irland, Schottland, Wales und der Bretagne.', a:true, x:'Richtig.'},
  {id:'m25', topic:'metall', t:'type', q:'Nenne zwei Veränderungen in der Metallzeit.', kw:[['metall','bronze','eisen','schmied'],['beruf','arbeitsteilung','spezial','haendler','toepfer'],['hierarchie','oben','fuerst','reich'],['handel','austausch','fernhandel'],['wall','oppidum','befestig']], need:2, show:'z. B.: neue Berufe (Schmied, Händler), Hierarchie mit Fürsten, Fernhandel', x:'Metall (Bronze, Eisen), Arbeitsteilung mit neuen Berufen, Handel, Reichtum und eine Hierarchie.'},
  {id:'m26', topic:'metall', t:'mc', q:'Was entwickelte sich in der Metallzeit, um beim Handel zu bezahlen?', o:['Währungen (Bezahlmittel)','Kreditkarten','Banknoten aus Papier','Nichts, man tauschte nur'], a:0, x:'Auf deinem Blatt: „Es entwickelten sich Währungen (Bezahlmittel).“',
    ty:{kw:[['waehrung','bezahl','geld','zahlungsmittel']], show:'Währungen (Bezahlmittel)'}},
  {id:'m27', topic:'metall', t:'mc', q:'Was entwickelte sich in der Metallzeit, um an das Erz zu kommen?', o:['Der Bergbau','Die Fischerei','Der Pflug','Das Feuermachen'], a:0, x:'Metalle werden aus Erz gewonnen, das im Boden und in Steinen vorkommt. Dafür entwickelte sich der Bergbau.',
    ty:{kw:[['bergbau','bergwerk','bergmann']], show:'Der Bergbau'}},
  {id:'m28', topic:'metall', t:'mc', q:'Wie ist Gold als Metall?', o:['Weich, man kann es gut bearbeiten','Härter als Eisen','Es rostet schnell','Man kann es nicht formen'], a:0, x:'Gold ist ein weiches Metall, das man gut bearbeiten kann.',
    ty:{kw:[['weich','bearbeit','formbar']], show:'Weich und gut zu bearbeiten'}},
  {id:'m29', topic:'metall', t:'mc', q:'Was ist ein Nachteil von Kupfer?', o:['Es ist sehr weich und kann schnell kaputtgehen','Es ist zu hart zum Bearbeiten','Es schmilzt nie','Es ist zu schwer zu finden'], a:0, x:'Kupfer lässt sich leichter bearbeiten, geht aber schnell kaputt. Darum erfand man Bronze.',
    ty:{kw:[['weich','kaputt']], show:'Sehr weich, geht schnell kaputt'}},
  {id:'m30', topic:'metall', t:'tf', q:'In der Metallzeit lebten die Menschen immer noch sesshaft in Dörfern.', a:true, x:'Richtig: Das ist eine Gemeinsamkeit mit der Jungsteinzeit.'},
  {id:'m31', topic:'metall', t:'tf', q:'In der Metallzeit gab es keine Viehzucht und keinen Ackerbau mehr.', a:false, x:'Falsch: Viehzucht und Ackerbau gab es weiter, genauso wie die Jagd.'},
  {id:'m32', topic:'metall', t:'mc', q:'Was ist eine Gemeinsamkeit von Jungsteinzeit und Metallzeit?', o:['Sesshaft in Dörfern, Jagd, Viehzucht und Ackerbau, Fernhandel','Hierarchie mit Fürsten','Währungen','Oppida mit Mauern'], a:0, x:'Gemeinsam: sesshaft in Dörfern, noch Jagd, Viehzucht und Ackerbau, Fernhandel und Austausch. Hierarchie, Währungen und Oppida sind neu.',
    ty:{kw:[['sesshaft','dorf','jagd','viehzucht','ackerbau','fernhandel','austausch']], need:2, show:'Sesshaft in Dörfern, Jagd, Viehzucht und Ackerbau, Fernhandel'}},
  {id:'m33', topic:'metall', t:'mc', q:'Was ist ein Unterschied zur Jungsteinzeit?', o:['Es entwickelten sich Hierarchie, Berufe, Bergbau, Währungen und Oppida','Die Menschen wurden wieder Nomaden','Es gab keinen Handel mehr','Man kannte kein Feuer'], a:0, x:'Neu in der Metallzeit: Hierarchie (Fürsten/Häuptlinge), Berufe und Arbeitsteilung, Bergbau, reiche und arme Menschen durch Tauschhandel, Oppida, Währungen und kriegerische Bestrebungen.',
    ty:{kw:[['hierarchie','beruf','arbeitsteilung','bergbau','waehrung','oppid','krieg','reich']], need:2, show:'Hierarchie, Berufe, Bergbau, Währungen, Oppida, Krieg'}},
  {id:'m34', topic:'metall', t:'tf', q:'Durch Tauschhandel konnten in der Metallzeit manche Menschen reicher werden als andere.', a:true, x:'Richtig: So entstand der Unterschied zwischen oben und unten.'},
  {id:'m35', topic:'metall', t:'tf', q:'In der Metallzeit entwickelten sich auch kriegerische Bestrebungen.', a:true, x:'Richtig: Das steht als Unterschied zur Jungsteinzeit auf deinem Blatt.'},
  {id:'m36', topic:'metall', t:'mc', q:'Wie kann man Metall in Form bringen?', o:['Gießen, schmieden und walzen','Nur schnitzen wie Holz','Brennen wie Ton','Gar nicht, Metall bleibt wie es ist'], a:0, x:'Metall wird erhitzt und dann gegossen (von gießen!), geschmiedet (vom Schmied!) oder gewalzt.',
    ty:{kw:[['giess','gegossen','goss'],['schmied'],['walz']], need:2, show:'gießen, schmieden, walzen'}},
  {id:'m37', topic:'metall', t:'mc', q:'Wo lebten die Kelten ursprünglich?', o:['In Süddeutschland, der Schweiz, Ostfrankreich und Österreich/Böhmen','In Skandinavien','In Nordafrika','Im Fruchtbaren Halbmond'], a:0, x:'Von dort breiteten sie sich durch Wanderungen und Kriege bis nach Irland, Spanien und in die Türkei aus.',
    ty:{kw:[['sueddeutsch','deutschland','schweiz','ostfrankreich','frankreich','oesterreich','boehmen','alpen']], need:1, show:'Süddeutschland, Schweiz, Ostfrankreich, Österreich/Böhmen'}},
  {id:'m38', topic:'metall', t:'mc', q:'In welchen Gegenden spricht man heute noch keltische Sprachen?', o:['Irland, Schottland, Wales und Bretagne','Italien und Griechenland','Polen und Russland','Spanien und Portugal'], a:0, x:'Irisch, Schottisch-Gälisch, Walisisch und Bretonisch sind keltische Sprachen.',
    ty:{kw:[['irland','schottland','wales','bretagne']], need:2, show:'Irland, Schottland, Wales, Bretagne'}},
  {id:'m39', topic:'metall', t:'tf', q:'Gemeinsamkeit von Jungsteinzeit und Kelten: Beide lebten ab dem 3. Jahrhundert v. Chr. in großen befestigten Siedlungen.', a:false, x:'Falsch: Die Jungsteinzeit war da längst vorbei. Große befestigte Oppida gab es nur bei den Kelten — das ist ein Unterschied.'},

  // ── Zeitstrahl ──
  {id:'z1', topic:'zeit', t:'order', q:'Bringe die Zeiten in die richtige Reihenfolge — von früh nach spät.', a:['Altsteinzeit','Jungsteinzeit','Metallzeit'], x:'Altsteinzeit (Jäger und Sammler) → Jungsteinzeit (Bauern, ab ca. 9000 v. Chr.) → Metallzeit (ab ca. 2200 v. Chr.).'},
  {id:'z2', topic:'zeit', t:'order', q:'Ordne die Metalle: Welches kam wann in Gebrauch?', a:['Kupfer','Bronze','Eisen'], x:'Erst weiches Kupfer, dann die Legierung Bronze (Kupfer + Zinn), dann noch robusteres Eisen.'},
  {id:'z3', topic:'zeit', t:'order', q:'Ordne diese Ereignisse von früh nach spät.', a:['Erstes Feuerzeug (vor 32 000 Jahren)','Beginn der Jungsteinzeit (um 9000 v. Chr.)','Beginn der Metallzeit (um 2200 v. Chr.)','Beginn der Eisenzeit (um 800 v. Chr.)','Die Kelten (um 500 v. Chr.)'], x:'Je kleiner die Zahl bei „v. Chr.“, desto später!'},
  {id:'z4', topic:'zeit', t:'mc', q:'Was ist später: 2200 v. Chr. oder 800 v. Chr.?', o:['800 v. Chr.','2200 v. Chr.','Beides ist gleich','Das lässt sich nicht sagen'], a:0, x:'Bei v. Chr. wird rückwärts gezählt. 800 liegt näher an Christi Geburt, also später als 2200.',
    ty:{kw:[['800']], show:'800 v. Chr.'}},
  {id:'z5', topic:'zeit', t:'tf', q:'Ein Zeitstrahl zeigt den Ablauf von Ereignissen in der Reihenfolge ihrer Zeit.', a:true, x:'Richtig. Auf deinem Zeitstrahl hast du 2015 „Geburt“, 2018 „Umzug“, 2025 „Gymnasium“ eingetragen — genauso kann man die Epochen eintragen.'},
];

// Ist eine Auswahlfrage so oft richtig beantwortet, kommt sie als Tipp-Frage (wie NaWi).
var TYPED_AFTER = 2;
function typedVariant(p, q){
  if(!q || q.t!=='mc' || !q.ty) return q;
  var s = p && p.q && p.q[q.id];
  if(!s || (s.ok||0) < TYPED_AFTER) return q;
  var show = q.ty.show || q.o[q.a];
  return Object.assign({}, q, {t:'type', a:q.ty.a || [show], kw:q.ty.kw || null, need:q.ty.need || 0, exact:!!q.ty.exact, show:show, fromMc:true});
}
function questionById(id){ for(var i=0;i<G_QUESTIONS.length;i++) if(G_QUESTIONS[i].id===id) return G_QUESTIONS[i]; return null; }

// ─── Zeitreise mit Funke (7 Stationen) ───────────────────────────────────────
// text = Absätze, ask[i] = Fragen nach Absatz i.
var G_STATIONS = [
  {n:1, icon:'🔍', title:'Funke und die Spurensuche',
    text:[
      'Es ist Abend. Du sitzt mit deinem Geschichtsordner am Tisch und blätterst lustlos durch die Blätter, als im Kerzenständer etwas flackert. Eine winzige Flamme steht auf dem Docht, hat zwei Augen und winkt dir zu. „Hallo! Ich bin Funke. Ich bin älter als alle Bücher der Welt, denn ich war schon in der Steinzeit dabei. Kommst du mit? Wir reisen zurück zu den ersten Menschen!“',
      '„Aber Achtung: Geschichte ist Detektivarbeit. Niemand von uns war damals dabei. Woher wissen wir also, was vor 36 000 Jahren los war? Wir suchen Spuren. Spuren aus der Zeit selbst nennt man Quellen: ein Faustkeil im Boden, eine Malerei an der Höhlenwand, ein Knochen, ein Brief. Es gibt Textquellen, Bildquellen und Sachquellen, also Gegenstände.“',
      '„Und dann gibt es Leute, die über die Spuren nachdenken und aufschreiben, was sie meinen: Historikerinnen, Autoren, Zeichner. Was später entsteht und die Vergangenheit erzählt oder zeigt, heißt Darstellung: ein Geschichtsbuch, ein Film, eine Rekonstruktionszeichnung, ein nachgebauter Webstuhl im Museum. Merke: Quellen sind Beweise aus der Zeit. Darstellungen sind spätere Erzählungen darüber.“',
      '„Darstellungen können sehr verschieden sein, auch wenn sie dasselbe beschreiben. Jede zeigt nur einen Ausschnitt und betont andere Seiten. Alles kann stimmen, aber das ganze Bild bekommt man nie. Darum muss man immer fragen: Wer hat das aufgeschrieben, und was lässt er weg? In der Höhle Chauvet wirst du gleich sehen, wie zwei Forscher dieselben Bilder ganz verschieden erklären.“',
    ],
    ask:[[], ['q1','q3','q13'], ['q2','q4','q12','q14'], ['q8','q9']]},
  {n:2, icon:'🔥', title:'Das Feuer wird gezähmt',
    text:[
      'Funke strahlt: „Jetzt wird es um mich selbst gehen! Als die ersten Menschen lebten, war ich ein Geschenk des Himmels: Ein Blitz schlug in einen Baum, und plötzlich brannte es. Die Menschen hatten Angst. Aber irgendwann fassten sie Mut, nahmen ein brennendes Stück Holz mit und hielten mich am Leben.“',
      '„Was haben sie mit mir gemacht? Zuerst haben sie gekocht. Das war eine Revolution im Magen! Manche Wurzeln wurden erst durch Kochen genießbar, vieles wurde bekömmlicher und leichter zu verdauen. Magen und Darm hatten weniger Arbeit, die Menschen konnten mehr Energie aufnehmen. Davon hatte vor allem das Gehirn etwas: Es wurde im Laufe der folgenden Jahrtausende immer größer.“',
      '„Ich habe aber noch mehr drauf. Ich gebe Wärme in der Eiszeit, ich mache die Nacht hell, und wilde Tiere halten Abstand. Und die Menschen brannten Tonschalen und Gefäße in mir, damit sie fest wurden.“',
      '„Und dann kam die große Erfindung: das erste Feuerzeug, vor etwa 32 000 Jahren! Man schlug zwei bestimmte Steine aufeinander, das Mineral Pyrit und einen Feuerstein. Dabei springt ein Funke, und mit dem Funken brachte man Reisig oder Zunderschwamm zum Glimmen. Das ist ein Pilz, der an Baumstämmen wächst. Darum sagen wir noch heute: Das brennt wie Zunder!“',
    ],
    ask:[['f7'], ['f1','f2','f3'], ['f10','f8'], ['f4','f5','f6','f11']]},
  {n:3, icon:'🏹', title:'Leben als Wildbeuter: die Altsteinzeit',
    text:[
      'Funke tänzelt von einem Lagerfeuer zum nächsten. „Willkommen in der Altsteinzeit! Es ist kalt, es ist Eiszeit, und die Menschen leben hart. Siehst du den Trupp dort? Sie nehmen nur, was die Natur ihnen gibt: Sie jagen wilde Tiere, sammeln Beeren, Nüsse und Wurzeln und fangen Fische. Man nennt sie Jäger, Sammler und Wildbeuter.“',
      '„Die Nahrung wandert, also wandern sie mit: Wenn es im Tal nichts mehr zu jagen gibt, ziehen sie weiter. Solche Menschen ohne festen Wohnort nennt man Nomaden. Darum bauen sie keine festen Häuser. Sie wohnen in Höhlen, in Zelten aus Fell und in leichten Hütten, die man schnell auf- und abbaut.“',
      '„Die Kleidung? Natürlich aus Leder und Fellen, gewebter Stoff ist noch unbekannt. Werkzeuge und Waffen sind aus Stein, Holz und Knochen: Speer, Faustkeil, Messer, Bogen mit Pfeil, manchmal ein Zweizack zum Fischen. Und weil die Menschen so viel unterwegs sind, besitzen sie nur, was sie tragen können, Taschen aus Fell, vielleicht eine Höhle als Lager.“',
      '„Die Landschaft sieht noch ganz natürlich aus, ohne Felder und Dörfer. Das nennt man Naturlandschaft. Vor etwa 36 000 Jahren kam dann der Homo sapiens, also der Mensch von heute, aus Zentralasien nach Europa. Dort lebten schon seit etwa 300 000 Jahren die Neandertaler. Eine andere Menschenart der Urzeit.“',
    ],
    ask:[['a1','a10'], ['a2','a3'], ['a4','a5'], ['a6','a7','a8','a9']]},
  {n:4, icon:'🎨', title:'Rätsel in der Höhle Chauvet',
    text:[
      'Funke flackert aufgeregt. „Komm, ich zeige dir meinen Lieblingsort! Die Grotte Chauvet in Südfrankreich, an der Ardèche. Sie wurde erst 1994 von drei Höhlenforschern entdeckt, einer hieß Jean-Marie Chauvet, darum der Name. Sieh dir die Wände an!“ Im Schein der Flamme siehst du ungefähr 420 Bilder: Nashörner, Löwen, Pferde, Leoparden, Mammuts. Etwa 36 000 Jahre alt!',
      '„Und stell dir vor: Die Maler konnten schon perspektivisch zeichnen, Schatten malen und ganze Bildgruppen mit klarem Aufbau komponieren. Das hätte niemand erwartet. Kein Wunder, dass der Paläontologe Jean Clottes sagt: Diese Malereien haben unsere Theorien über den Haufen geworfen!“',
      '„Jetzt kommt die Stundenfrage: Warum wurde dieses Bild gemalt? Clottes meint: Die Höhle war ein heiliger Ort. Er sieht Hinweise: Im Lehm sind nur wenige Fußspuren, die Feuerstelle wurde nicht benutzt, also wurde hier nicht gewohnt. Die Priester hätten sich hier vorbereitet, um Kontakt zum Jenseits zu bekommen. Und es gibt einen Bärenschädel auf einem großen Stein, vermutlich eine Art Altar. Für die Maler war der Bär ein heiliges Tier.“',
      '„Aber nicht alle Forscher stimmen zu! Randall White von der New York University findet das ‚viel zu spekulativ‘, also nicht auf Tatsachen beruhend. Nicht jede Höhlenmalerei muss aus spirituellen Gründen entstanden sein. Vielleicht wollten die Menschen auch einfach Kunst schaffen? Weißt du, was das bedeutet? Die Bilder selbst sind Quellen. Die Meinungen der Forscher darüber sind Darstellungen. Und sie können sich widersprechen!“',
    ],
    ask:[['a12','a13','a14'], ['a22'], ['a15','a16','a17','a18'], ['a19','a21','a20','q5','a23']]},
  {n:5, icon:'🌾', title:'Die Revolution: Ackerbau und Viehzucht',
    text:[
      'Funke reibt sich die Augen. „Hui, was ist denn hier passiert? Es ist plötzlich viel wärmer, und seht mal: Da stehen Felder! Wir sind in der Jungsteinzeit, so um 9000 v. Chr. Alles beginnt in Vorderasien, in der fruchtbaren Gegend des heutigen Irak, zwischen Euphrat und Tigris. Hier werden Menschen sesshaft. Sie leben dauerhaft an einem Ort.“',
      '„Sie halten und züchten Schafe, Ziegen, Schweine und Rinder. Erst gibt es Fleisch, dann Milch, und aus Wolle machen sie Stoff. Dafür erfinden sie das Spinnen und das Weben. Später, so um 5000 v. Chr., setzen sie auch Rinder, Esel und Pferde als Zug-, Pack- und Reittiere ein. Und sie bauen Getreide an: Sie säen gezielt aus, ernten und legen Vorräte an. Pflug, Hacke und Sichel helfen dabei.“',
      '„Bei diesem neuen Leben brauchen sie neue Werkzeuge und Gefäße: Tongefäße zum Aufbewahren, die im Feuer gebrannt werden. Wer besonders gut töpfert, webt oder Werkzeuge macht, wird Fachmann: Arbeitsteilung, das Handwerk entsteht. Übrigens gehen viele Neuerungen auf Frauen zurück.“',
      '„Und sie bauen Dörfer: größere, stabilere Häuser aus Holzgerüsten mit Flechtwänden, mit Lehm verputzt, später aus Lehmziegeln. Dort ist Platz für Vorräte. Mehr Nahrung heißt: Die Bevölkerung wächst. Überschüsse werden zu Handelsgütern. Aber wer mehr besitzt als andere, löst auch Streit aus. Es gibt Überfälle, darum werden Dörfer befestigt und müssen neue Regeln für das Miteinander gefunden werden.“',
    ],
    ask:[['j1','j2','j3'], ['j4','j5','j6','j7','j8'], ['j10','j23'], ['j9','j22','j11']]},
  {n:6, icon:'🌡️', title:'Warum eigentlich? Die Ursachen',
    text:[
      'Funke rückt ganz nah: „Eine Frage hat mich lange beschäftigt: Warum wurden die Menschen auf einmal Bauern? Ein Beispiel: Wärst du einfach so eines Tages aufgestanden und hättest beschlossen, einen Acker anzulegen? Wohl kaum. Ganz sicher weiß es niemand, die Forscher können nur Ursachen vermuten.“',
      '„Eine wichtige Rolle haben wohl Klimaveränderungen gespielt. Nach dem Ende der letzten Eiszeit zogen sich die Gletscher zurück, die Temperaturen stiegen, Wälder breiteten sich aus und der Boden wurde fruchtbarer. Gleichzeitig wurde die Jagd schwieriger. Und es kam noch etwas dazu: Möglicherweise reichte die alte Ernährung für die wachsende Bevölkerung nicht mehr aus.“',
      '„Die Menschen beobachteten die Natur immer genauer und probierten vieles aus. Sie bemerkten zum Beispiel, dass dort, wo sie im Vorjahr Körner gelagert hatten, besonders viel neues Getreide sprosste. Und daraus wurde das gezielte Säen. Von der Idee bis zum Dorf dauerte es aber lange.“',
      '„Jetzt wird es wichtig für die Arbeit: Man nennt diesen Wandel die Neolithische Revolution. Neolithisch ist griechisch und heißt jungsteinzeitlich. Aber Vorsicht: Revolution heißt hier nicht, dass alles plötzlich passierte! Die bäuerliche Lebensweise entwickelte sich über viele Jahrhunderte und Jahrtausende. Alte und neue Lebensform existierten lange nebeneinander, teils in Mischformen. Und die Menschen veränderten ihre Umwelt: Sie rodeten Wälder mit Feuer, die Brandrodung. So entstand eine Kulturlandschaft. Zu intensive Nutzung konnte den Boden allerdings unfruchtbar machen.“',
    ],
    ask:[[], ['j15','j16','j17'], ['j18','j19'], ['j12','j13','j14','j20','j21','j25']]},
  {n:7, icon:'⚒️', title:'Metall verändert alles: Bronze, Eisen und die Kelten',
    text:[
      'Funke funkelt heller als je zuvor. „Wir sind in der Metallzeit, ab etwa 2200 v. Chr.! Und rate, wer hier mein bester Freund ist: der Schmied. Ohne mich geht beim Metall gar nichts. Metalle stecken als Erze in der Erde, in Gesteinsschichten. Man holt sie im Bergwerk heraus. Durch Erhitzen auf hohe Temperaturen schmilzt das Metall aus dem Erz. Dann kann man es gießen, schmieden, walzen oder anders formen.“',
      '„Das erste Metall war Kupfer, schon vor 8000 Jahren im Vorderen Orient. Aber Kupfer ist recht weich. Darum mischte man Kupfer und Zinn im Verhältnis 9 zu 1, und es entstand Bronze, eine Legierung, die viel widerstandsfähiger ist. Noch robuster ist Eisen. Seine Verarbeitung leitete um 800 v. Chr. in Mitteleuropa die Eisenzeit ein. Zum Vergleich: Stein ist hart und langlebig, aber schwer zu bearbeiten und unhandlich. Holz ist leicht zu bearbeiten, aber nicht stabil.“',
      '„Besonders geschickt mit Metall waren die Kelten, die um 500 v. Chr. weite Gebiete Europas besiedelten. Die Römer nannten sie Gallier. Sie lebten in Stämmen, zuerst in kleinen Siedlungen und Einzelhöfen, später in großen befestigten Zentren mit Wällen: den Oppida (Einzahl: Oppidum). Eines wurde bei Oberursel im Taunus entdeckt. Die Kelten haben nichts Schriftliches hinterlassen. Was wir wissen, stammt vor allem von griechischen und römischen Autoren.“',
      '„Und jetzt zur Gesellschaft: Es entstand eine ausgeprägte Arbeitsteilung mit Schmied, Töpfer, Bergmann, Steinmetz und Händler. Die Händler brachten Rohstoffe und Waren über weite Entfernungen. Je mehr getauscht wurde, desto reicher wurden einzelne. Es entstand eine Hierarchie, ein Oben und ein Unten. Ganz oben: mächtige Fürsten und Häuptlinge, die Prunk-Hügelgräber bekamen. Eine besondere Stellung hatten die Druiden, religiöse Autoritäten, die keine Steuern zahlten und nicht in den Krieg zogen. Wohlstand durch Metall? Ja, aber nur für manche.“',
    ],
    ask:[['m7','m8'], ['m2','m3','m4','m5','m6','m10'], ['m11','m12','m14','m13'], ['m15','m16','m17','m18','m19','m25']]},
];

// ─── Merk-Tricks ─────────────────────────────────────────────────────────────
var G_TIPS = [
  {icon:'🔍', title:'Quelle oder Darstellung?', text:'Quelle = aus der Zeit selbst (Faustkeil, Höhlenmalerei, Brief).\nDarstellung = später gemacht (Buch, Film, Rekonstruktion).\nFrage dich: „Stammt das aus der Zeit — oder wurde es später erzählt?“'},
  {icon:'📚', title:'Drei Arten von Quellen', text:'Text · Bild · Sache\nTextquelle (Brief), Bildquelle (Malerei), Sachquelle (Gegenstand).'},
  {icon:'🔥', title:'Feuer: die Kette', text:'Kochen → leichter zu verdauen → mehr Energie → größeres Gehirn.\nDazu: Wärme, Licht, Schutz, Tongefäße brennen.'},
  {icon:'⚡', title:'Feuerzeug', text:'Pyrit + Feuerstein → Funke → Zunderschwamm (Pilz) glimmt → Reisig brennt.\nVor etwa 32 000 Jahren.'},
  {icon:'🏹', title:'Altsteinzeit in drei Wörtern', text:'Jäger · Sammler · Nomaden\nHöhle/Zelt · Fell/Leder · Speer/Faustkeil · Naturlandschaft.'},
  {icon:'🌾', title:'Jungsteinzeit in drei Wörtern', text:'Bauern · Sesshaft · Dorf\nHaus aus Holz und Lehm · Stoff aus Wolle · Pflug/Sichel · Tongefäße · Kulturlandschaft.'},
  {icon:'↔️', title:'Alt – Jung: der Merksatz', text:'„Wild gegen Zahm“: Alt = nehmen, was da ist. Jung = anbauen, züchten, bleiben.\nFolgen: Besitz, Arbeitsteilung, Streit, Regeln.'},
  {icon:'🌡️', title:'Ursachen der Neolithischen Revolution', text:'K–B–N\nKlima wird wärmer · Bevölkerung wächst · Natur genau beobachten (Körner sprießen).'},
  {icon:'⏳', title:'Revolution ≠ plötzlich', text:'Neolithisch = jungsteinzeitlich.\nDie Umstellung dauerte Jahrhunderte bis Jahrtausende — alt und neu lebten lange nebeneinander.'},
  {icon:'⚒️', title:'Die Metalle in der Reihenfolge', text:'Kupfer (weich) → Bronze (Kupfer + Zinn, 9:1) → Eisen (am robustesten, ca. 800 v. Chr.)'},
  {icon:'👑', title:'Kelten: Wohlstand durch Metall?', text:'Spezialisierte Berufe + Fernhandel → Reichtum → Hierarchie (oben/unten).\nFürsten in Hügelgräbern, Druiden als Priester, Oppida mit Wällen.'},
  {icon:'📅', title:'v. Chr. rückwärts zählen!', text:'9000 v. Chr. kommt VOR 2200 v. Chr., und das VOR 800 v. Chr.\nJe kleiner die Zahl, desto näher an Christi Geburt — also später.'},
  {icon:'🔑', title:'Operatoren: was die Aufgabe will', text:'Beschreibe = sagen, wie es war.\nErkläre = sagen, warum (weil …).\nErläutere = erklären + Beispiel/Beleg aus dem Material.\nVergleiche = Gemeinsamkeiten UND Unterschiede.\nBeurteile = eigenes Urteil mit Begründung.\nStelle dar = Meinung eines anderen mit eigenen Worten.'},
  {icon:'📝', title:'Die Arbeit schreiben', text:'Antworte in ganzen Sätzen. Bei „Erkläre“: erst die Aussage, dann ein „weil“ mit Beispiel aus dem Material.'},
];

// ─── Lernkarten ──────────────────────────────────────────────────────────────
var G_CARDS = [
  {id:'c-q1', topic:'quelle', f:'Quelle', b:'Etwas aus der Zeit selbst: Überrest oder Zeugnis.\nz. B. Faustkeil, Höhlenmalerei, Brief.'},
  {id:'c-q2', topic:'quelle', f:'Darstellung', b:'Entsteht später. Erzählt oder zeigt die Vergangenheit.\nz. B. Geschichtsbuch, Film, Rekonstruktionszeichnung.'},
  {id:'c-q3', topic:'quelle', f:'Drei Quellenarten', b:'Textquellen · Bildquellen · Sachquellen'},
  {id:'c-q4', topic:'quelle', f:'Warum sind Darstellungen verschieden?', b:'Jede zeigt nur einen Ausschnitt und betont andere Seiten.\nBeispiel: Clottes und White deuten die Höhle Chauvet verschieden.'},
  {id:'c-f1', topic:'feuer', f:'Wozu nutzten die Menschen das Feuer?', b:'Kochen · Wärme · Licht · Schutz\nTongefäße brennen'},
  {id:'c-f2', topic:'feuer', f:'Was brachte das Kochen?', b:'Leichter zu verdauen, mehr Energie → das Gehirn wurde größer.'},
  {id:'c-f3', topic:'feuer', f:'Das erste Feuerzeug', b:'Vor etwa 32 000 Jahren.\nPyrit + Feuerstein schlagen einen Funken.'},
  {id:'c-f4', topic:'feuer', f:'Zunderschwamm', b:'Ein Pilz an Baumstämmen, der einen Funken zum Glimmen bringt.\n„Das brennt wie Zunder.“'},
  {id:'c-a1', topic:'alt', f:'Lebensweise in der Altsteinzeit', b:'Jäger, Sammler, Wildbeuter · Nomaden\nNehmen, was die Natur bietet.'},
  {id:'c-a2', topic:'alt', f:'Wohnen in der Altsteinzeit', b:'Höhlen, Zelte, Hütten (leicht umzuziehen)'},
  {id:'c-a3', topic:'alt', f:'Werkzeuge der Altsteinzeit', b:'Speer, Faustkeil, Messer, Bogen und Pfeil, Zweizack\n(aus Stein, Holz, Knochen)'},
  {id:'c-a4', topic:'alt', f:'Kleidung und Landschaft (Altsteinzeit)', b:'Leder und Felle · Naturlandschaft'},
  {id:'c-a5', topic:'alt', f:'Homo sapiens und Neandertaler', b:'Homo sapiens = heutiger Mensch, kam vor ca. 36 000 Jahren nach Europa.\nNeandertaler lebten dort seit ca. 300 000 Jahren.'},
  {id:'c-a6', topic:'alt', f:'Grotte Chauvet', b:'Südfrankreich (Ardèche), 1994 entdeckt\nca. 420 Tierbilder, ca. 36 000 Jahre alt.'},
  {id:'c-a7', topic:'alt', f:'Jean Clottes: Warum wurde gemalt?', b:'Heiliger Ort: Priester, Kontakt zum Jenseits.\nHinweise: wenig Fußspuren, Feuerstelle ungenutzt, Bärenschädel als Altar.'},
  {id:'c-a8', topic:'alt', f:'Randall White', b:'Widerspricht: „Viel zu spekulativ.“\nMöglich auch: Kunst aus Freude.'},
  {id:'c-j1', topic:'jung', f:'Beginn der Jungsteinzeit', b:'Um 9000 v. Chr.\nAnfang in Vorderasien (Euphrat und Tigris).'},
  {id:'c-j2', topic:'jung', f:'Sesshaft', b:'Dauerhaft an einem Ort leben (Dorf, Felder).'},
  {id:'c-j3', topic:'jung', f:'Ackerbau und Viehzucht', b:'Säen, ernten, Vorräte · Schafe, Ziegen, Schweine, Rinder\nAb ca. 5000 v. Chr. Esel und Pferde.'},
  {id:'c-j4', topic:'jung', f:'Neue Techniken der Jungsteinzeit', b:'Spinnen und Weben · Töpfern · Pflug, Hacke, Sichel'},
  {id:'c-j5', topic:'jung', f:'Wohnen in der Jungsteinzeit', b:'Dörfer, Häuser aus Holzgerüst, Flechtwand und Lehm (später Lehmziegel), Platz für Vorräte.'},
  {id:'c-j6', topic:'jung', f:'Folgen der Sesshaftigkeit', b:'Arbeitsteilung · Handwerk · Überschüsse/Handel · mehr Besitz → Streit → befestigte Dörfer, neue Regeln.'},
  {id:'c-j7', topic:'jung', f:'Neolithische Revolution', b:'Übergang zu Ackerbau und Viehzucht (Sesshaftigkeit).\n„Neolithisch“ = jungsteinzeitlich.'},
  {id:'c-j8', topic:'jung', f:'Ursachen der Neolithischen Revolution', b:'Klima wird wärmer (Ende der Eiszeit) · Bevölkerung wächst · Natur genau beobachten (Körner sprießen).'},
  {id:'c-j9', topic:'jung', f:'Warum „Revolution“?', b:'Tiefgreifender Umbruch, aber langsam: Jahrhunderte bis Jahrtausende, Mischformen.'},
  {id:'c-j10', topic:'jung', f:'Kulturlandschaft', b:'Vom Menschen geformte Landschaft (Felder, Siedlungen).\nBrandrodung · Viehverbiss.'},
  {id:'c-v1', topic:'jung', f:'Alt- und Jungsteinzeit: Nahrung', b:'Alt: Fleisch, Beeren, Fisch\nJung: Getreide, Gemüse, Milch, Fisch, Fleisch, Gekochtes'},
  {id:'c-v2', topic:'jung', f:'Alt- und Jungsteinzeit: Kleidung', b:'Alt: Leder, Felle\nJung: Stoffe aus Wolle (Garn), Gürtel, teils gefärbt, Leder, Fell'},
  {id:'c-v3', topic:'jung', f:'Alt- und Jungsteinzeit: Wohnen', b:'Alt: Höhlen, Zelte, Hütten\nJung: Dörfer, Häuser aus Holz, Lehm, Stroh'},
  {id:'c-v4', topic:'jung', f:'Alt- und Jungsteinzeit: Werkzeuge', b:'Alt: Speer, Faustkeil, Bogen, Messer\nJung: Pflug, Hacke, Sichel, Webstuhl, Spindel, Nadel, Boot'},
  {id:'c-v5', topic:'jung', f:'Alt- und Jungsteinzeit: Aufbewahrung', b:'Alt: Tasche, Höhle\nJung: Tongefäße, Körbe, Vorratsspeicher'},
  {id:'c-v6', topic:'jung', f:'Alt- und Jungsteinzeit: Landschaft', b:'Alt: Naturlandschaft\nJung: Kulturlandschaft (Felder, Wiesen)'},
  {id:'c-m1', topic:'metall', f:'Beginn der Metallzeit', b:'Um 2200 v. Chr.\nEisenzeit in Mitteleuropa um 800 v. Chr.'},
  {id:'c-m2', topic:'metall', f:'Die Metalle in der Reihenfolge', b:'Kupfer (weich) → Bronze (Kupfer + Zinn 9:1) → Eisen (am robustesten)'},
  {id:'c-m3', topic:'metall', f:'Metallgewinnung', b:'Erz aus dem Bergwerk → hohe Hitze, Metall schmilzt → gießen, schmieden, walzen.'},
  {id:'c-m4', topic:'metall', f:'Eigenschaften von Metall(-werkzeugen)', b:'Robust, stabiler als Holz, widerstandsfähig, formbar, durch Erhitzen aus Erz zu gewinnen.'},
  {id:'c-m5', topic:'metall', f:'Stein und Holz im Vergleich', b:'Stein: hart und langlebig, schwer zu bearbeiten, unhandlich.\nHolz: leicht zu bearbeiten, verfügbar, vergänglich, nicht stabil.'},
  {id:'c-m6', topic:'metall', f:'Die Kelten', b:'Um 500 v. Chr. weite Gebiete Europas, von den Römern „Gallier“ genannt. Geschickt mit Metall. Lebten in Stämmen.'},
  {id:'c-m7', topic:'metall', f:'Oppidum', b:'Befestigtes, stadtähnliches Zentrum der Kelten (3./2. Jh. v. Chr.), mit Wall. Beispiel: Oberursel im Taunus.'},
  {id:'c-m8', topic:'metall', f:'Neue Berufe in der Metallzeit', b:'Schmied, Töpfer, Bergmann, Steinmetz, Händler (Arbeitsteilung).'},
  {id:'c-m9', topic:'metall', f:'Hierarchie bei den Kelten', b:'Oben: Fürsten/Häuptlinge (Hügelgräber), Druiden (religiöse Autoritäten). Unten: übrige Stammesmitglieder.'},
  {id:'c-m10', topic:'metall', f:'Jungsteinzeit – Metallzeit: Unterschiede', b:'Hierarchie (Fürsten/Häuptlinge) mit oben/unten · Berufe und Arbeitsteilung · Bergbau · Tauschhandel macht manche reicher · Oppida (Siedlung mit Mauer) · Währungen (Bezahlmittel) · kriegerische Bestrebungen · Metall statt Stein.'},
  {id:'c-m11', topic:'metall', f:'Jungsteinzeit – Metallzeit: Gemeinsamkeiten', b:'Immer noch sesshaft in Dörfern · weiter Jagd · Viehzucht und Ackerbau · Fernhandel und Austausch.'},
  {id:'c-m12', topic:'metall', f:'Eigenschaften der Metalle', b:'Metall ist stabiler als Holz.\nKupfer: sehr weich, leicht zu bearbeiten, geht schnell kaputt.\nBronze: Kupfer + Zinn (9:1), widerstandsfähiger.\nEisen: robust, leitete die Eisenzeit ein.\nGold: weich, gut zu bearbeiten.\nMetalle werden aus Erz gewonnen (herausgeschmolzen).'},
  {id:'c-z1', topic:'zeit', f:'Zeitstrahl der Frühzeit', b:'Altsteinzeit → Jungsteinzeit (ab ca. 9000 v. Chr.) → Metallzeit (ab ca. 2200 v. Chr.) → Eisenzeit (ca. 800 v. Chr.) → Kelten (ca. 500 v. Chr.)'},
];
function cardBox(p, id){ return ((p.cards||{})[id]||{}).box || 0; }
function pickCards(p, n, topic){
  var pool = G_CARDS.filter(function(c){ return !topic || c.topic===topic; });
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

// ─── Spiele: Material ────────────────────────────────────────────────────────
// Sortier-Spiel: Karten in zwei oder drei Körbe legen.
var G_SORTS = {
  qd: {title:'Quelle oder Darstellung?', buckets:[{id:'q', label:'Quelle', icon:'🏺'}, {id:'d', label:'Darstellung', icon:'📖'}], items:[
    ['Ein Faustkeil, der im Boden gefunden wurde','q'],['Die Malerei an der Wand der Grotte Chauvet','q'],['Der Bärenschädel auf dem Stein in der Höhle','q'],
    ['Ein goldener Halsring der Kelten, im Grab gefunden','q'],['Ein Tongefäß aus der Jungsteinzeit','q'],['Eine Knochennadel aus einer Siedlung','q'],
    ['Ein Wagen aus der Jungsteinzeit (Fund)','q'],['Eine Bronzeaxt aus einem Hügelgrab','q'],
    ['Ein Geschichtsbuch über die Steinzeit','d'],['Eine Rekonstruktionszeichnung vom Leben in der Jungsteinzeit','d'],['Ein Film über die Kelten','d'],
    ['Der Text des Paläontologen über die Höhle','d'],['Die Zeichnung „Steinzeitmensch am Feuer“ von heute','d'],['Ein nachgebauter Webstuhl im Museum','d'],
    ['Eine nachgespielte Szene aus der Steinzeit','d'],['Ein Lexikonartikel über die Kelten','d']]},
  era: {title:'Welche Zeit?', buckets:[{id:'a', label:'Altsteinzeit', icon:'🏹'}, {id:'j', label:'Jungsteinzeit', icon:'🌾'}, {id:'m', label:'Metallzeit', icon:'⚒️'}], items:[
    ['Jagen und Sammeln','a'],['Faustkeil','a'],['Wohnen in Höhlen und Zelten','a'],['Nomaden ziehen umher','a'],['Malerei in der Grotte Chauvet','a'],['Erstes Feuerzeug aus Pyrit und Feuerstein','a'],
    ['Ackerbau und Viehzucht','j'],['Pflug und Hacke','j'],['Sesshafte Dörfer mit Lehmhäusern','j'],['Spinnen und Weben','j'],['Tongefäße für Vorräte','j'],['Brandrodung','j'],
    ['Bronze aus Kupfer und Zinn','m'],['Der Schmied','m'],['Eisen wird verarbeitet','m'],['Die Kelten','m'],['Fürsten in Hügelgräbern','m'],['Oppidum mit Wall','m'],['Fernhandel mit Rohstoffen','m'],['Hierarchie mit oben und unten','m']]},
  vergl: {title:'Alt oder Jung?', buckets:[{id:'a', label:'Altsteinzeit', icon:'🏹'}, {id:'j', label:'Jungsteinzeit', icon:'🌾'}], items:[
    ['Fleisch, Beeren, Fisch','a'],['Höhlen, Zelte, Hütten','a'],['Leder und Felle','a'],['Naturlandschaft','a'],['Speer, Faustkeil, Messer','a'],['Taschen aus Fell','a'],['Nomaden','a'],
    ['Getreide und Gemüse vom Feld','j'],['Dorf aus Holz und Lehm','j'],['Stoffe aus Wolle','j'],['Kulturlandschaft','j'],['Pflug, Sichel, Webstuhl','j'],['Tongefäße und Körbe','j'],['Sesshafte Bauern','j']]},
};

// ─── Drei Zeiten im Vergleich ────────────────────────────────────────────────
// Grundlage: Arbeitsblatt „Leben in der Altsteinzeit und Jungsteinzeit im
// Vergleich“ (Nahrung, Kleidung, Wohnen, Werkzeuge, Aufbewahrung, Landschaft),
// erweitert um die Metallzeit (Blatt vom 03.12.: Gemeinsamkeiten/Unterschiede).
var G_ERAS = [
  {id:'a', label:'Altsteinzeit', icon:'🏹', color:'#0369a1', light:'#e0f2fe', when:'bis ca. 9000 v. Chr.'},
  {id:'j', label:'Jungsteinzeit', icon:'🌾', color:'#15803d', light:'#dcfce7', when:'ab ca. 9000 v. Chr.'},
  {id:'m', label:'Metallzeit', icon:'⚒️', color:'#b45309', light:'#fef3c7', when:'ab ca. 2200 v. Chr.'},
];
var G_COMPARE = [
  {key:'zeit', icon:'📅', label:'Wann?',
    a:'Vor über 2 Millionen Jahren bis ca. 9000 v. Chr. — es ist Eiszeit',
    j:'Ab ca. 9000 v. Chr., zuerst in Vorderasien (Euphrat und Tigris)',
    m:'Ab ca. 2200 v. Chr. (Bronze), Eisenzeit ab ca. 800 v. Chr., Kelten um 500 v. Chr.'},
  {key:'leben', icon:'🧑‍🤝‍🧑', label:'Lebensweise',
    a:'Jäger, Sammler, Wildbeuter · Nomaden ziehen der Nahrung hinterher',
    j:'Sesshafte Bauern · Ackerbau und Viehzucht',
    m:'Sesshaft · Bauern, dazu Handwerker mit Berufen und Händler'},
  {key:'essen', icon:'🍖', label:'Nahrung',
    a:'Fleisch von der Jagd, Beeren, Nüsse, Wurzeln, Fisch',
    j:'Getreide, Gemüse, Milch, Fleisch, Fisch, Gekochtes · Vorräte für den Winter',
    m:'Wie in der Jungsteinzeit (Ackerbau, Viehzucht, Jagd) · dazu Waren aus dem Fernhandel'},
  {key:'kleid', icon:'👕', label:'Kleidung',
    a:'Leder und Felle',
    j:'Stoffe aus Wolle (Spinnen und Weben), Gürtel, teils gefärbt · Leder, Fell',
    m:'Gewebte Kleidung · Schmuck aus Metall: Halsringe aus Gold, Gewandnadeln aus Bronze'},
  {key:'wohnen', icon:'🏠', label:'Wohnen',
    a:'Höhlen, Zelte aus Fell, leichte Hütten',
    j:'Dörfer · Häuser aus Holz, Lehm und Stroh',
    m:'Dörfer und Einzelhöfe · später Oppida: befestigte Zentren mit Wall'},
  {key:'werkzeug', icon:'🛠️', label:'Werkzeuge',
    a:'Speer, Faustkeil, Messer, Bogen und Pfeil · aus Stein, Holz und Knochen',
    j:'Pflug, Hacke, Sichel, Webstuhl, Spindel, Nadel, Boot',
    m:'Werkzeuge und Waffen aus Kupfer, Bronze und Eisen: Schwert, Axt, Schmiedehammer'},
  {key:'tiere', icon:'🐑', label:'Tiere',
    a:'Wilde Tiere werden gejagt (Mammut, Rentier, Wildpferd)',
    j:'Gezähmt: Schafe, Ziegen, Schweine, Rinder · ab ca. 5000 v. Chr. Esel und Pferde',
    m:'Haustiere wie in der Jungsteinzeit · Pferde zum Reiten und Ziehen'},
  {key:'vorrat', icon:'🏺', label:'Aufbewahrung',
    a:'Taschen aus Fell, die Höhle als Lager · nur, was man tragen kann',
    j:'Tongefäße, Körbe, Vorratsspeicher',
    m:'Tongefäße, Gefäße aus Metall · Währungen (Bezahlmittel) für den Handel'},
  {key:'land', icon:'🌄', label:'Landschaft',
    a:'Naturlandschaft',
    j:'Kulturlandschaft: Felder, Wiesen, Brandrodung',
    m:'Kulturlandschaft · dazu Bergwerke für das Erz'},
  {key:'gesell', icon:'👑', label:'Zusammenleben',
    a:'Kleine Gruppen · niemand hat viel Besitz',
    j:'Dorfgemeinschaft · erste Arbeitsteilung · Besitz führt zu Streit, Dörfer werden befestigt',
    m:'Hierarchie: oben Fürsten, Häuptlinge und Druiden, unten die anderen · Reiche und Arme · Krieg'},
];
// Zuordnen-Spiel: Kärtchen in die richtige Zeit schieben.
var G_DREI = [
  ['Mammut jagen','a'],['Beeren und Wurzeln sammeln','a'],['Zelt aus Fell','a'],['Wohnen in Höhlen','a'],['Kleidung aus Fell und Leder','a'],
  ['Faustkeil','a'],['Speer','a'],['Nomaden','a'],['Naturlandschaft','a'],['Eiszeit','a'],['Höhlenmalerei','a'],['Taschen aus Fell','a'],
  ['Getreide säen und ernten','j'],['Schafe und Ziegen halten','j'],['Haus aus Holz und Lehm','j'],['Kleidung aus Wolle','j'],['Spinnen und Weben','j'],
  ['Pflug und Sichel','j'],['Tongefäße für Vorräte','j'],['Sesshafte Bauern','j'],['Brandrodung','j'],['Erste Dörfer','j'],['Milch trinken','j'],['Webstuhl','j'],
  ['Bronze aus Kupfer und Zinn','m'],['Schwert aus Eisen','m'],['Halsring aus Gold','m'],['Der Schmied','m'],['Bergbau für Erz','m'],['Oppidum mit Wall','m'],
  ['Fürsten und Häuptlinge','m'],['Druiden','m'],['Währungen (Bezahlmittel)','m'],['Die Kelten','m'],['Hügelgrab mit Schätzen','m'],['Händler mit Pferdewagen','m'],
];
// Der kleine Film: Szenen mit Bild (scene) und Text.
var G_FILM = [
  {era:'a', scene:'eis', year:'vor 36 000 Jahren', title:'Die Altsteinzeit',
    text:'Es ist Eiszeit. Eine kleine Gruppe lebt als Jäger und Sammler. Sie tragen Felle und Leder, wohnen in Zelten aus Fell und jagen mit dem Speer das Mammut. Das Feuer wärmt sie.'},
  {era:'a', scene:'wandern', year:'vor über 10 000 Jahren', title:'Immer unterwegs',
    text:'Wenn es nichts mehr zu jagen gibt, ziehen sie weiter. Sie sind Nomaden und besitzen nur, was sie tragen können. Die Landschaft ist noch eine Naturlandschaft.'},
  {era:'j', scene:'tauwetter', year:'um 9000 v. Chr.', title:'Die Eiszeit endet',
    text:'Das Klima wird wärmer. Die Gletscher schmelzen, Wälder wachsen und der Boden wird fruchtbar. Die Menschen bemerken: Wo Körner liegen, wächst neues Getreide.'},
  {era:'j', scene:'dorf', year:'ab ca. 5500 v. Chr. bei uns', title:'Die Menschen werden Bauern',
    text:'Die Menschen werden sesshaft. Sie bauen Häuser aus Holz und Lehm, säen Getreide und halten Schafe, Ziegen und Rinder. Aus Wolle weben sie Stoff, in Tongefäßen lagern sie Vorräte. Das ist die Neolithische Revolution.'},
  {era:'m', scene:'schmied', year:'ab 2200 v. Chr.', title:'Die Metallzeit beginnt',
    text:'Im Bergwerk holen die Menschen Erz aus dem Boden. Der Schmied schmilzt es im heißen Feuer. Aus Kupfer und Zinn wird Bronze, später kommt das noch härtere Eisen.'},
  {era:'m', scene:'kelten', year:'um 500 v. Chr.', title:'Die Kelten',
    text:'Die Kelten leben in Stämmen, später in Oppida mit Wall. Es gibt Berufe wie Schmied, Töpfer und Händler. Ganz oben stehen Fürsten mit goldenem Halsring. Es gibt jetzt Reiche und Arme.'},
];

// Lückentext (Funkes Tagebuch): Zahlen = Lücken, words = Auswahl (richtige zuerst nummeriert, plus Ablenker)
var G_CLOZE = [
  {id:'fk', title:'Feuer', parts:['Das Feuer nutzten die Menschen zum ', 0, ' und um ', 1, ' zu brennen. Gekochtes Essen ist leichter zu ', 2, ', darum wuchs das ', 3, '. Das erste Feuerzeug bestand aus ', 4, ' und Feuerstein.'], answers:['Kochen','Tongefäße','verdauen','Gehirn','Pyrit'], extra:['Fliegen','Waschen','Herz']},
  {id:'an', title:'Altsteinzeit', parts:['In der Altsteinzeit lebten die Menschen als ', 0, ' und Sammler. Sie waren ', 1, ' ohne festen Wohnort und wohnten in ', 2, ', Zelten und Hütten. Die Landschaft war eine ', 3, '.'], answers:['Jäger','Nomaden','Höhlen','Naturlandschaft'], extra:['Bauern','Händler','Kulturlandschaft']},
  {id:'nr', title:'Neolithische Revolution', parts:['Um ', 0, ' v. Chr. begann in ', 1, ' die Jungsteinzeit. Die Menschen wurden ', 2, ' und betrieben Ackerbau und ', 3, '. Ursachen waren das wärmere ', 4, ' und die wachsende Bevölkerung.'], answers:['9000','Vorderasien','sesshaft','Viehzucht','Klima'], extra:['2200','Amerika','Handwerk']},
  {id:'me', title:'Metallzeit', parts:['Bronze besteht aus Kupfer und ', 0, '. Noch robuster ist ', 1, '. Die ', 2, ' wurden von den Römern Gallier genannt. Es entstanden neue Berufe wie ', 3, ' und eine ', 4, ' mit oben und unten.'], answers:['Zinn','Eisen','Kelten','Schmied','Hierarchie'], extra:['Gold','Wikinger','Gleichheit']},
];

// Memory-Paare
var G_MEMORY = [
  ['Quelle','aus der Zeit selbst'],['Darstellung','später gemacht'],['Nomaden','ziehen umher'],['sesshaft','dauerhaft an einem Ort'],
  ['Pyrit','Feuerzeug-Stein'],['Zunder','Pilz am Baum'],['Bronze','Kupfer + Zinn'],['Oppidum','befestigtes Zentrum'],
  ['Druiden','keltische Priester'],['Brandrodung','Wald mit Feuer roden'],['Neolithisch','jungsteinzeitlich'],['Chauvet','Höhle in Frankreich'],
];

// ─── Fortschritt ─────────────────────────────────────────────────────────────
var UNLOCK_PCT = 75;
var G_GAME_IDS = ['qd','era','cloze','memory','blitz','zeit'];
function emptyProgress(){ return {v:1, ts:0, st:{}, q:{}, games:{}, cards:{}, test:{unlocked:false, attempts:[]}, bonus:{}, auf:{}}; }
//   Geschichte 40 % · Spiele 20 % · Wissen 40 % (Fragen 60 / Karten 40)
function gProgress(p){
  p = p || emptyProgress();
  var st = G_STATIONS.filter(function(s){ return p.st && p.st[s.n] && p.st[s.n].done; }).length / G_STATIONS.length;
  var gm = G_GAME_IDS.reduce(function(sum, id){ return sum + Math.min(((p.games||{})[id]||{}).plays||0, 2)/2; }, 0) / G_GAME_IDS.length;
  var qk = G_QUESTIONS.reduce(function(sum, q){ var s = (p.q && p.q[q.id]) || {}; return sum + Math.min(s.ok||0, 2)/2; }, 0) / G_QUESTIONS.length;
  var ck = G_CARDS.reduce(function(sum, c){ return sum + Math.min(cardBox(p, c.id), 2)/2; }, 0) / G_CARDS.length;
  var know = qk*0.6 + ck*0.4;
  var pct = Math.round(st*40 + gm*20 + know*40);
  return {pct:pct, story:Math.round(st*100), games:Math.round(gm*100), knowledge:Math.round(know*100),
    unlocked: true, // Probe-Arbeit seit 07.12.2026 immer offen; die 100 Bonuspunkte gibt es weiter erst ab UNLOCK_PCT
          reached: !!(p.test && p.test.unlocked) || pct>=UNLOCK_PCT};
}
function pickQuestions(p, n, topic){
  var pool = G_QUESTIONS.filter(function(q){ return (!topic || q.topic===topic); });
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

function lsKey(pid){ return 'geschichte_progress_'+pid; }
function loadLocal(pid){ try { var j = JSON.parse(localStorage.getItem(lsKey(pid))||'null'); return j && j.v ? j : null; } catch(e){ return null; } }
function gLoad(pid){
  var local = loadLocal(pid);
  return sbGet('settings', 'key=eq.'+lsKey(pid)+'&select=value').then(function(d){
    var remote = null;
    if(Array.isArray(d) && d[0]){ try { remote = JSON.parse(d[0].value); } catch(e){} }
    var best = (remote && (!local || (remote.ts||0) >= (local.ts||0))) ? remote : local;
    return Object.assign(emptyProgress(), best || {});
  }).catch(function(){ return Object.assign(emptyProgress(), local || {}); });
}
function gSave(pid, p, keepalive){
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
  gNorm, gCheck, checkTyped, gGrade, shuffled, pick,
  G_TOPICS, G_QUESTIONS, TYPED_AFTER, typedVariant, questionById, G_STATIONS, G_TIPS,
  G_CARDS, cardBox, pickCards, recordCard, G_SORTS, G_CLOZE, G_MEMORY, G_GAME_IDS,
  G_ERAS, G_COMPARE, G_DREI, G_FILM,
  UNLOCK_PCT, emptyProgress, gProgress, pickQuestions, recordQuestion, gLoad, gSave,
};
