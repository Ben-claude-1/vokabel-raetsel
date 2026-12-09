// Geschichte — Arbeitsaufträge von den Blättern (Fotos ge-fotos/01–10, 09.12.2026).
//
// Die Aufgaben stehen wörtlich (leicht gekürzt) so auf den Arbeitsblättern und
// der Checkliste. Gut möglich, dass sie genau so in der Lernkontrolle kommen.
// Ablauf je Auftrag: Operator verstehen → selbst antworten (Stichpunkte reichen)
// → mit den Kernpunkten vergleichen und abhaken → Musterantwort lesen/hören.
//
// pts[i].kw = Stichwort-Stämme (nach gNorm: ä→ae, klein). Steht eins davon im
// eigenen Text, ist der Punkt schon vorab angehakt. Das Kind kann alles selbst
// an- und abhaken — es ist eine Selbstkontrolle, keine Benotung.
// Fortschritt: p.auf[id] = {n, best, day, txt}. Nur additiv.

// ─── Operatoren ──────────────────────────────────────────────────────────────
var G_OPS = {
  beschreiben:   {label:'Beschreibe', was:'Sag genau und geordnet, wie etwas war — ohne es zu bewerten.', wie:'Stichworte: Wer? Wo? Wie? Womit? In ganzen Sätzen, Schritt für Schritt.'},
  erklaeren:     {label:'Erkläre', was:'Sag, WARUM etwas so ist oder war: Grund und Folge.', wie:'Satzbau: „…, weil …“ oder „…, deshalb …“. Ein Beispiel macht es noch besser.'},
  erlaeutern:    {label:'Erläutere', was:'Erklären PLUS mit Beispielen oder Belegen aus dem Material zeigen.', wie:'Aussage → weil … → Beleg: „(M3, Z. 5)“ oder ein Beispiel aus dem Text.'},
  herausarbeiten:{label:'Arbeite heraus', was:'Aus Text und Bildern die wichtigen Informationen heraussuchen und geordnet aufschreiben.', wie:'Erst unterstreichen, dann Stichpunkte nach Merkmalen ordnen.'},
  vergleichen:   {label:'Vergleiche', was:'Gemeinsamkeiten UND Unterschiede nennen — nach Merkmalen geordnet.', wie:'Tabelle oder: „Beide …“ (gleich) und „Während …, …“ (verschieden). Immer beide Seiten!'},
  unterscheiden: {label:'Unterscheide', was:'Zeig, worin sich zwei Dinge unterscheiden.', wie:'Merkmal für Merkmal: „In der Altsteinzeit …, in der Jungsteinzeit dagegen …“'},
  beurteilen:    {label:'Beurteile', was:'Ein eigenes Urteil fällen und begründen: Wie wichtig war das?', wie:'1. Was brachte es? 2. Urteil: „Ich finde … besonders wichtig, weil …“'},
  darstellen:    {label:'Stelle dar', was:'Die Meinung oder Position eines anderen mit eigenen Worten wiedergeben.', wie:'„Der Paläontologe meint, dass … Als Beweis nennt er …“'},
  beantworten:   {label:'Beantworte', was:'Die Frage kurz und klar beantworten, mit Begründung.', wie:'1–2 Sätze: Antwort + „weil …“.'},
  schreiben:     {label:'Schreibe einen Text', was:'Einen zusammenhängenden Text in ganzen Sätzen, der alle Teilfragen beantwortet.', wie:'Jede Teilfrage bekommt 1–3 Sätze. Verbinde mit „zuerst, dann, dadurch, deshalb“.'},
};

// ─── Die Aufträge ────────────────────────────────────────────────────────────
var G_SHEETS = [
  {id:'check',   icon:'✅', label:'Checkliste „Ich kann …“', sub:'Das sind die Ziele der Lernkontrolle'},
  {id:'feuer',   icon:'🔥', label:'Blatt „Nutzung des Feuers“'},
  {id:'chauvet', icon:'🐎', label:'Blatt „Höhlenmalereien – Grotte Chauvet“'},
  {id:'jung',    icon:'🌾', label:'Blatt „Jungsteinzeit – Bauern und Viehzüchter“'},
  {id:'kelten',  icon:'⚒️', label:'Blatt „Kelten – Wohlstand durch Metall?“'},
];

var G_AUFTRAEGE = [
  // ── Checkliste ──
  {id:'a-k1', sheet:'check', op:'erklaeren', task:'Erkläre den Unterschied zwischen Quellen und Darstellungen.',
    hint:'Tabelle im Heft und Buch S. 19. Denk an: Wann ist es entstanden? Wer hat es gemacht?',
    pts:[
      {t:'Quelle = stammt aus der Zeit selbst (Überrest, Zeugnis)', kw:['zeit selbst','aus der zeit','damals','stammt','ueberrest','zeugnis','original']},
      {t:'Beispiel für eine Quelle (Faustkeil, Höhlenmalerei, Bärenschädel, Halsring …)', kw:['faustkeil','malerei','schaedel','knochen','werkzeug','halsring','brief','fund']},
      {t:'Darstellung = später gemacht, erzählt oder zeigt die Vergangenheit', kw:['spaeter','heute','nachtraeglich','danach']},
      {t:'Beispiel für eine Darstellung (Schulbuch, Film, Rekonstruktion)', kw:['buch','film','rekonstru','zeichnung','museum','nachgebaut']},
      {t:'Darstellungen deuten und zeigen nur einen Ausschnitt', kw:['ausschnitt','deut','sicht','meinung','unterschiedlich','vorstell']},
    ],
    model:'Eine Quelle stammt aus der Zeit selbst, zum Beispiel ein Faustkeil oder eine Höhlenmalerei. Eine Darstellung wurde erst später gemacht, zum Beispiel ein Schulbuch, ein Film oder eine Rekonstruktionszeichnung. Darstellungen deuten die Quellen und zeigen immer nur einen Ausschnitt der Vergangenheit.'},
  {id:'a-k2', sheet:'check', op:'erklaeren', task:'Erkläre die Bedeutung des Feuers für die Menschen.',
    hint:'Blätter „Erste Begegnung mit dem Feuer“ und „Nutzung des Feuers“.',
    pts:[
      {t:'Wärme und Licht (auch in kalten Eiszeiten und dunklen Höhlen)', kw:['waerm','licht','hell','kalt']},
      {t:'Schutz vor wilden Tieren', kw:['schutz','tiere','vertreib','raubtier']},
      {t:'Kochen: Nahrung leichter zu verdauen, manche Wurzeln erst essbar', kw:['koch','verdau','braten','gegart','bekoemm','wurzel','essbar']},
      {t:'Mehr Energie → das Gehirn wurde größer', kw:['gehirn','hirn','energie']},
      {t:'Tongefäße brennen (fest und haltbar)', kw:['ton','gefaess','brenn','keramik']},
    ],
    model:'Das Feuer war sehr wichtig für die Menschen, weil es Wärme und Licht gab und vor wilden Tieren schützte. Mit Feuer konnten sie kochen. Gekochtes Essen ist leichter zu verdauen, dadurch bekamen die Menschen mehr Energie und ihr Gehirn wurde größer. Später brannten sie damit auch Tongefäße.'},
  {id:'a-k3', sheet:'check', op:'beschreiben', task:'Beschreibe die Lebensweise der Menschen in der Altsteinzeit.',
    pts:[
      {t:'Jäger und Sammler (Wildbeuter)', kw:['jaeger','jagd','jagt','sammler','sammel','wildbeuter']},
      {t:'Nomaden: zogen den Tieren hinterher, nicht sesshaft', kw:['nomad','zogen','umher','wander','nicht sesshaft','herumgezogen']},
      {t:'Wohnen in Höhlen, Zelten oder Hütten', kw:['hoehle','zelt','huette']},
      {t:'Kleidung aus Fell und Leder', kw:['fell','leder','haut']},
      {t:'Werkzeuge aus Stein, Holz, Knochen (Faustkeil, Speer)', kw:['faustkeil','speer','stein','knochen','werkzeug']},
      {t:'Nahmen, was die Natur bot (Naturlandschaft)', kw:['natur','was da','beeren','pilze','nuesse','fruechte']},
    ],
    model:'Die Menschen in der Altsteinzeit waren Jäger und Sammler. Sie lebten als Nomaden und zogen den Tierherden hinterher. Sie wohnten in Höhlen, Zelten oder einfachen Hütten und trugen Kleidung aus Fell und Leder. Ihre Werkzeuge, zum Beispiel Faustkeil und Speer, waren aus Stein, Holz und Knochen. Sie nahmen, was die Natur ihnen bot.'},
  {id:'a-k4', sheet:'check', op:'unterscheiden', task:'Unterscheide die Lebensweise in der Jungsteinzeit von der in der Altsteinzeit.',
    hint:'Immer beide Seiten nennen: „In der Altsteinzeit …, in der Jungsteinzeit dagegen …“',
    pts:[
      {t:'Ernährung: jagen und sammeln ↔ Ackerbau und Viehzucht', kw:['ackerbau','anbau','bauer','viehzucht','zuecht','felder','getreide']},
      {t:'Wohnen: Nomaden ↔ sesshaft im Dorf', kw:['sesshaft','dorf','doerfer','blieben']},
      {t:'Häuser: Höhle/Zelt ↔ Haus aus Holz und Lehm', kw:['lehm','holz','haus','haeuser','flechtwerk']},
      {t:'Kleidung: Fell ↔ Stoff aus Wolle (Spinnen, Weben)', kw:['wolle','stoff','web','spinn','leinen','flachs']},
      {t:'Neue Werkzeuge: Pflug, Sichel, geschliffenes Steinbeil, Tongefäße', kw:['pflug','sichel','beil','tongefaess','keramik','gefaess','topf']},
      {t:'Folgen: Vorräte, Besitz, Arbeitsteilung, Streit und Regeln', kw:['vorrat','besitz','arbeitsteil','streit','regel','handel']},
    ],
    model:'In der Altsteinzeit jagten und sammelten die Menschen, in der Jungsteinzeit betrieben sie dagegen Ackerbau und Viehzucht. Statt als Nomaden umherzuziehen, wurden sie sesshaft und lebten in Dörfern mit Häusern aus Holz und Lehm. Ihre Kleidung webten sie jetzt aus Wolle statt nur Fell zu tragen. Neu waren auch Pflug, Sichel und Tongefäße. Weil man Vorräte und Besitz hatte, gab es Arbeitsteilung, aber auch Streit und Regeln.'},
  {id:'a-k5', sheet:'check', op:'erklaeren', task:'Erkläre die Ursachen der Neolithischen Revolution.',
    hint:'Merk-Trick K–B–N (Blatt Jungsteinzeit, M5).',
    pts:[
      {t:'Klima: nach der Eiszeit wärmer, Gletscher schmolzen', kw:['klima','waermer','eiszeit','gletscher']},
      {t:'Wälder wuchsen, fruchtbarer Boden — die Jagd wurde schwieriger', kw:['wald','waelder','boden','fruchtbar','jagd','jagen','schwierig']},
      {t:'Bevölkerung wuchs → man brauchte mehr Nahrung', kw:['bevoelkerung','mehr menschen','wuchs','wachs']},
      {t:'Natur beobachtet: wo Körner lagen, sprossen neue Pflanzen', kw:['beobacht','koerner','samen','spross','keim']},
    ],
    model:'Nach der Eiszeit wurde das Klima wärmer. Es wuchsen Wälder, der Boden wurde fruchtbar, aber die Jagd wurde schwieriger. Gleichzeitig wuchs die Bevölkerung, deshalb brauchten die Menschen mehr Nahrung. Außerdem beobachteten sie, dass dort, wo Körner gelagert waren, neue Pflanzen wuchsen. So begannen sie, selbst Getreide anzubauen.'},
  {id:'a-k6', sheet:'check', op:'erklaeren', task:'Erkläre, was sich in der Metallzeit veränderte.',
    hint:'Blatt „Kelten – Wohlstand durch Metall?“',
    pts:[
      {t:'Metall (Kupfer → Bronze → Eisen) ersetzt Stein: härter, formbar, transportierbar', kw:['metall','kupfer','bronze','eisen']},
      {t:'Neue Berufe: Bergmann, Schmied, Händler (Arbeitsteilung)', kw:['schmied','bergmann','bergbau','beruf','haendler','toepfer','arbeitsteil']},
      {t:'Fernhandel (Erz und Zinn gab es nicht überall)', kw:['handel','fernhandel','tausch']},
      {t:'Reichtum → Hierarchie: Fürsten oben, andere unten', kw:['reich','wohlstand','hierarch','fuerst','haeuptling','oben']},
      {t:'Große befestigte Siedlungen (Oppida) mit Wall', kw:['oppid','wall','befestig','stadt']},
      {t:'Metallwaffen → mehr Kriege', kw:['waffe','krieg','schwert']},
    ],
    model:'In der Metallzeit benutzten die Menschen Kupfer, später Bronze und Eisen. Metall ist härter als Stein und lässt sich gießen und schmieden. Es entstanden neue Berufe wie Bergmann und Schmied, und weil es Erz nicht überall gab, wurde Fernhandel wichtig. Durch den Handel wurden manche reich, deshalb gab es nun eine Hierarchie mit Fürsten an der Spitze. Die Kelten bauten große befestigte Siedlungen, die Oppida.'},

  // ── Feuer ──
  {id:'a-f1', sheet:'feuer', op:'herausarbeiten', task:'Arbeite die Merkmale der ersten Nutzung des Feuers und die Auswirkungen auf den Menschen heraus.',
    pts:[
      {t:'Zuerst nur natürliches Feuer genutzt und mühsam am Brennen gehalten', kw:['natuerlich','blitz','bewach','am brennen','gehuetet','glut']},
      {t:'Später selbst entzündet: erstes Feuerzeug vor ca. 32 000 Jahren', kw:['32','feuerzeug','entzuend','selbst']},
      {t:'Pyrit + Feuerstein → Funke → Zunderschwamm', kw:['pyrit','feuerstein','funke','zunder']},
      {t:'Auswirkung: Kochen → leichter zu verdauen → mehr Energie', kw:['koch','verdau','energie','bekoemm']},
      {t:'Auswirkung: Das Gehirn wurde größer', kw:['gehirn','hirn']},
      {t:'Auswirkung: Wärme, Licht, Schutz, Tongefäße brennen', kw:['waerm','licht','schutz','ton','gefaess']},
    ],
    model:'Zuerst nutzten die Menschen nur Feuer, das in der Natur entstanden war, und hielten es am Brennen. Vor etwa 32 000 Jahren erfanden sie das erste Feuerzeug: Pyrit und Feuerstein schlagen einen Funken, der Zunderschwamm glimmt. Das Feuer hatte große Auswirkungen: Gekochtes Essen ist leichter zu verdauen, die Menschen bekamen mehr Energie und ihr Gehirn wurde größer. Außerdem gab Feuer Wärme, Licht und Schutz.'},
  {id:'a-f2', sheet:'feuer', op:'schreiben', task:'Schreibe einen Text: Wie entstand Feuer in der Natur, wie nutzten es die Menschen, und welchen Einfluss hatte es auf ihre Entwicklung?',
    hint:'Drei Teile: 1. Entstehung · 2. Nutzung · 3. Einfluss.',
    pts:[
      {t:'Entstehung: Blitzeinschlag', kw:['blitz','gewitter']},
      {t:'Entstehung: Vulkanausbruch oder Wald-/Steppenbrand', kw:['vulkan','waldbrand','steppenbrand','brand','lava','trocken']},
      {t:'Nutzung: Wärme, Licht, Schutz vor Tieren', kw:['waerm','licht','schutz','tier']},
      {t:'Nutzung: Kochen und Tongefäße brennen', kw:['koch','braten','ton','gefaess']},
      {t:'Einfluss: leichter verdaulich → mehr Energie → größeres Gehirn', kw:['gehirn','hirn','energie','verdau']},
    ],
    model:'In der Natur entstand Feuer zum Beispiel durch einen Blitzeinschlag, einen Vulkanausbruch oder einen Waldbrand. Die Menschen nahmen das Feuer mit und hielten es am Brennen. Sie nutzten es für Wärme und Licht, zum Schutz vor wilden Tieren und zum Kochen. Später brannten sie damit auch Tongefäße. Das Feuer veränderte die Entwicklung der Menschen: Gekochtes Essen ist leichter zu verdauen, so bekamen sie mehr Energie und ihr Gehirn wurde größer.'},

  // ── Grotte Chauvet ──
  {id:'a-c1', sheet:'chauvet', op:'beantworten', task:'Stundenfrage: Warum wurden die Bilder in der Grotte Chauvet gemalt? Beantworte die Frage in 1–2 Sätzen.',
    pts:[
      {t:'Laut Clottes: Die Höhle war ein heiliger Ort', kw:['heilig','kult','religi','spirituell','zeremonie']},
      {t:'Priester/Schamanen suchten Kontakt zum Jenseits (Geisterwelt)', kw:['jenseits','geist','goett','priester','schaman']},
      {t:'Aber: Man weiß es nicht sicher — es ist eine Deutung', kw:['nicht sicher','vermut','deutung','vielleicht','wahrscheinlich','white','spekul']},
    ],
    model:'Die Bilder wurden laut dem Paläontologen Jean Clottes wahrscheinlich gemalt, weil die Höhle ein heiliger Ort war, an dem Priester Kontakt zum Jenseits suchten. Ganz sicher weiß man es aber nicht, denn es ist eine Deutung.'},
  {id:'a-c2', sheet:'chauvet', op:'darstellen', task:'Stelle die Position des Paläontologen dar: Warum wurden die Höhlenmalereien gemalt? Welche Hinweise nennt er?',
    hint:'Wichtige Stellen unterstreichen, Stichworte notieren. Position = Meinung + Beweise (Indizien).',
    pts:[
      {t:'Clottes meint: heiliger Ort, Kontakt zum Jenseits', kw:['heilig','jenseits','kult','religi','priester','geist']},
      {t:'Indiz: nur wenige Fußspuren im Lehm — kaum jemand ging hinein', kw:['fussspur','fussabdr','spuren','lehm','wenige']},
      {t:'Indiz: Feuerstelle wurde nicht zum Kochen/Wohnen benutzt', kw:['feuerstelle','nicht gewohnt','nicht benutzt','kein essen','gewohnt']},
      {t:'Indiz: Bärenschädel auf einem Stein wie auf einem Altar; heilige Tiere gemalt', kw:['baer','schaedel','altar','heilige tiere','tiere']},
      {t:'Gegenposition White: zu spekulativ, nicht jedes Bild hat einen religiösen Grund', kw:['white','spekul','nicht jedes','kunst','gegen']},
    ],
    model:'Der Paläontologe Jean Clottes meint, dass die Grotte Chauvet ein heiliger Ort war, an dem Priester Kontakt zum Jenseits suchten. Als Hinweise nennt er, dass es nur wenige Fußspuren im Lehm gibt, dass die Feuerstelle nicht zum Wohnen benutzt wurde und dass ein Bärenschädel auf einem Stein liegt wie auf einem Altar. Randall White hält das für zu spekulativ: Nicht jedes Bild muss einen religiösen Grund haben.'},

  // ── Jungsteinzeit ──
  {id:'a-j1', sheet:'jung', op:'erlaeutern', task:'Erläutere mithilfe von M1–M7, warum man den Übergang zur Jungsteinzeit „Neolithische Revolution“ nennt. Belege mit Textstellen.',
    hint:'Belege so angeben: „Die Menschen wurden sesshaft (M2, Z. 4).“ Schau im Blatt nach der richtigen Zeile.',
    pts:[
      {t:'Neolithisch = jungsteinzeitlich; Revolution = grundlegende Veränderung', kw:['jungsteinzeitlich','grundlegend','alles veraender','ganz veraender','umwaelz','neolithisch']},
      {t:'Aus Jägern und Sammlern wurden sesshafte Bauern und Viehzüchter', kw:['sesshaft','bauer','viehzuecht','ackerbau']},
      {t:'Beginn um 9000 v. Chr. im Fruchtbaren Halbmond', kw:['9000','fruchtbar','halbmond','euphrat','tigris']},
      {t:'Tiere gezähmt (Schaf, Ziege, Schwein, Rind) → Milch, Wolle, Zugtiere', kw:['schaf','ziege','schwein','rind','milch','wolle','zugtier','zaehm']},
      {t:'Neue Erfindungen: Pflug, Hacke, Gefäße, Webstuhl, Häuser aus Lehm', kw:['pflug','hacke','gefaess','webstuhl','lehm','flechtwerk','keramik']},
      {t:'Vorräte, Arbeitsteilung, Handel, Streit → befestigte Dörfer und Regeln', kw:['vorrat','ueberschuss','arbeitsteil','handel','streit','befestig','regel']},
      {t:'Aber nicht plötzlich: dauerte Jahrtausende, mit Mischformen (M7)', kw:['nicht ploetzlich','jahrtausend','jahrhundert','langsam','mischform','lange']},
      {t:'Belege mit Material und Zeile, z. B. (M3, Z. 2)', kw:['m1','m2','m3','m4','m5','m6','m7']},
    ],
    model:'Man spricht von der Neolithischen Revolution, weil sich das Leben der Menschen grundlegend veränderte. Ab etwa 9000 v. Chr. wurden im Fruchtbaren Halbmond aus Jägern und Sammlern sesshafte Bauern und Viehzüchter (M1). Sie hielten Schafe, Ziegen, Schweine und Rinder und bekamen so Milch und Wolle (M2). Mit Pflug und Hacke bauten sie Getreide an und legten Vorräte an (M3). Es entstanden Dörfer, Arbeitsteilung und Handel, aber auch Streit und Regeln (M4). „Revolution“ heißt aber nicht plötzlich: Die Umstellung dauerte Jahrtausende (M7).'},
  {id:'a-j2', sheet:'jung', op:'beurteilen', task:'Beurteile die Bedeutung der Erfindungen Wagen (Q1), Webstuhl (Q2) und Keramik (Q3) für das Leben in der Jungsteinzeit.',
    hint:'Für jede Erfindung: Was wurde damit leichter? Am Ende dein Urteil mit „weil“.',
    pts:[
      {t:'Wagen: schwere Lasten (Ernte, Holz) mit Zugtieren transportieren, Handel', kw:['wagen','transport','last','zugtier','ochse','tragen','handel']},
      {t:'Webstuhl: Stoff aus Wolle/Flachs → Kleidung, nicht mehr nur Fell', kw:['webstuhl','stoff','kleidung','wolle','web','flachs']},
      {t:'Keramik: Vorräte sicher lagern (vor Mäusen, Feuchtigkeit), kochen', kw:['keramik','ton','gefaess','vorrat','lager','aufbewahr','topf','maeuse']},
      {t:'Eigenes Urteil mit Begründung („… am wichtigsten, weil …“)', kw:['wichtig','am meisten','urteil','finde','meiner meinung','weil']},
    ],
    model:'Der Wagen war wichtig, weil man mit Zugtieren schwere Lasten wie die Ernte oder Holz transportieren und Handel treiben konnte. Mit dem Webstuhl konnte man Stoffe aus Wolle herstellen, so hatten die Menschen leichtere Kleidung als aus Fell. Keramikgefäße waren nötig, um Vorräte sicher vor Mäusen und Feuchtigkeit zu lagern und um zu kochen. Ich finde die Keramik am wichtigsten, weil die sesshaften Bauern ohne sichere Vorräte den Winter nicht überstanden hätten.'},

  // ── Kelten ──
  {id:'a-m1', sheet:'kelten', op:'herausarbeiten', task:'Arbeite die Eigenschaften der Metalle heraus, die in der Metallzeit genutzt wurden (Darstellungstext und Q1 Goldhalsring).',
    pts:[
      {t:'Metall kommt aus Erz in Bergwerken und wird durch Erhitzen herausgeschmolzen', kw:['erz','bergwerk','schmelz','erhitz']},
      {t:'Formbar: kann gegossen, geschmiedet und gewalzt werden', kw:['gegossen','giess','geschmiedet','schmied','gewalzt','walz','formbar']},
      {t:'Kupfer: zuerst genutzt, aber weich', kw:['kupfer','weich']},
      {t:'Bronze = Kupfer + Zinn (9 : 1), härter', kw:['bronze','zinn','9']},
      {t:'Eisen: am robustesten (Eisenzeit bei uns ab ca. 800 v. Chr.)', kw:['eisen','robust','800']},
      {t:'Gold (Q1): glänzt, wertvoll, gut formbar → Schmuck zeigt Reichtum', kw:['gold','glaenz','schmuck','wertvoll','halsring','reichtum']},
    ],
    warn:'Achtung, typische Verwechsler: Metall wird „gegossen“ (von gießen) — nicht „gegessen“. Und „geschmiedet“ (vom Schmied) — nicht „geschmiert“.',
    model:'Metalle gewann man aus Erz, das in Bergwerken abgebaut und durch Erhitzen herausgeschmolzen wurde. Metall ist formbar: Man kann es gießen, schmieden und walzen. Zuerst nutzte man Kupfer, das aber weich ist. Bronze aus Kupfer und Zinn (9 : 1) ist härter, Eisen ist am robustesten. Gold glänzt, ist wertvoll und gut formbar, deshalb machte man daraus Schmuck wie den Halsring (Q1), der den Reichtum seines Besitzers zeigte.'},
  {id:'a-m2', sheet:'kelten', op:'vergleichen', task:'Vergleiche das Leben und die Materialien in der Jungsteinzeit mit der Lebensweise der Kelten. Nenne Gemeinsamkeiten und Unterschiede.',
    hint:'Infobox: Stein ist hart und haltbar, aber schwer zu bearbeiten und unpraktisch zu transportieren. Holz ist leicht zu bearbeiten, aber vergänglich und nicht stabil.',
    pts:[
      {t:'Gemeinsam: beide sesshaft, Ackerbau und Viehzucht', kw:['beide','sesshaft','ackerbau','viehzucht','bauern']},
      {t:'Gemeinsam: Arbeitsteilung und Handel gab es schon in der Jungsteinzeit', kw:['arbeitsteil','handel']},
      {t:'Unterschied Material: Stein (schwer zu bearbeiten) und Holz (vergänglich) ↔ Metall (formbar, haltbar, gut zu transportieren)', kw:['stein','holz','vergaengl','haltbar','formbar','metall']},
      {t:'Unterschied Berufe: Kelten hatten Spezialisten (Schmied, Bergmann, Händler) und Fernhandel', kw:['schmied','bergmann','spezial','fernhandel','beruf']},
      {t:'Unterschied Siedlung: kleine Dörfer ↔ Oppida mit Befestigungswall', kw:['oppid','wall','gross','befestig']},
      {t:'Unterschied Gesellschaft: Kelten mit deutlicher Hierarchie (Fürsten, Druiden)', kw:['hierarch','fuerst','druide','haeuptling','oben','unten','reich']},
    ],
    warn:'Vorsicht bei den Gemeinsamkeiten: „Beide lebten ab dem 2. und 3. Jahrhundert v. Chr. in großen Stämmen“ stimmt nicht — die Jungsteinzeit war da längst vorbei. Große befestigte Siedlungen (Oppida) gab es nur bei den Kelten.',
    model:'Gemeinsam ist beiden, dass die Menschen sesshaft waren und Ackerbau und Viehzucht betrieben. Arbeitsteilung und Handel gab es auch schon in der Jungsteinzeit. Unterschiedlich waren die Materialien: In der Jungsteinzeit nutzte man Stein, der hart, aber schwer zu bearbeiten ist, und Holz, das leicht zu bearbeiten, aber vergänglich ist. Die Kelten hatten Metall, das formbar, haltbar und gut zu transportieren ist. Bei den Kelten gab es außerdem Spezialisten wie Schmiede und Bergleute, Fernhandel, große befestigte Oppida und eine deutliche Hierarchie mit Fürsten und Druiden.'},
  {id:'a-m3', sheet:'kelten', op:'erklaeren', task:'Schon fertig? Erkläre mit der Karte M1, wo die Kelten ursprünglich siedelten, wohin sie sich ausbreiteten und welche heutigen Länder im keltischen Kulturraum liegen.',
    pts:[
      {t:'Ursprung: Süddeutschland, Schweiz, Ostfrankreich, Österreich/Böhmen', kw:['sueddeutsch','schweiz','ostfrankreich','oesterreich','boehmen','alpen']},
      {t:'Ausbreitung durch Wanderungen und Kriege', kw:['wander','krieg','zogen','ausgebreitet','ausbreit']},
      {t:'Im Westen: Frankreich, Spanien, Portugal, Belgien, Großbritannien, Irland', kw:['frankreich','spanien','portugal','belgien','britannien','england','irland']},
      {t:'Im Osten/Süden: Italien, Tschechien, Ungarn, Balkan, bis in die Türkei', kw:['italien','tschech','ungarn','balkan','tuerkei','ankara']},
      {t:'Keltische Sprachen heute noch: Irland, Schottland, Wales, Bretagne', kw:['schottland','wales','bretagne','sprache']},
    ],
    model:'Ursprünglich lebten die Kelten im Gebiet von Süddeutschland, der Schweiz, Ostfrankreich und Österreich/Böhmen. Durch Wanderungen und Kriege breiteten sie sich weit aus. Heute liegen zum Beispiel Frankreich, Spanien, Portugal, Belgien, Großbritannien, Irland, Deutschland, Österreich, die Schweiz, Tschechien, Italien und Ungarn im keltischen Kulturraum — sogar bis in die Türkei. In Irland, Schottland, Wales und der Bretagne spricht man noch heute keltische Sprachen.'},
];

function aufKeywordHits(text, pts, norm){
  var x = ' '+norm(text)+' ';
  return pts.map(function(pt){ return (pt.kw||[]).some(function(w){ return x.indexOf(norm(w))>=0; }); });
}
function aufDone(p){ var a = (p && p.auf) || {}; return G_AUFTRAEGE.filter(function(t){ return a[t.id] && a[t.id].n>0; }).length; }

export { G_OPS, G_SHEETS, G_AUFTRAEGE, aufKeywordHits, aufDone };
