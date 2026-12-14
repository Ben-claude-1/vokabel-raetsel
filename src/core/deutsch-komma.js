// Deutsch → Grammatik → Kommaregeln.
//
// Quelle: Arbeitsblätter „Kommata“ (Doktor Didaktikus), S. 11–20, fotografiert
// am 14.12.2026. Die Übungssätze stehen hier wortgleich wie auf den Blättern
// (auch die Schweizer Schreibung „grosser“, „Strasse“, „liess“). Dieselbe Datei
// erzeugt das Druck-PDF (scripts/deutsch/komma_pdf.mjs) – App und Papier
// haben also immer dieselben Aufgaben.
//
// Schreibweise der Sätze (Wörter durch Leerzeichen getrennt):
//   Wort,     hier MUSS ein Komma stehen
//   Wort(,)   Komma darf stehen (beides richtig)
//   Wort!,    Komma ist auf dem Blatt schon gedruckt (nicht Teil der Aufgabe)
//   *Titel*   kursiv (Buch- und Zeitschriftentitel)
// Die Lösung kommt NICHT von Emmas Einträgen auf den Fotos, sondern ist
// neu nach den Regeln gesetzt (ihre Blätter hatten einige Fehler).

var K_RULES = [
  {id:'paar', n:1, icon:'⚖️', title:'Wortpaare, die etwas gegenüberstellen', page:'S. 11',
    box:'Vor dem zweiten Teil eines entgegensetzenden oder vergleichenden Wortpaars steht ein Komma.',
    text:'Typische Paare: nicht nur … , sondern auch · je … , desto / umso · einerseits … , andererseits · teils … , teils · halb … , halb · zum einen … , zum anderen · ob … , ob.',
    ex:['Nicht nur Glück, sondern auch Können ist gefragt.', 'Je länger der Film, desto müder die Kinder.', 'Einerseits regnet es, andererseits ist es warm.'],
    tip:'Merke: Das Komma kommt immer vor das ZWEITE Wort des Paars (sondern, desto, andererseits, teils, halb …).'},
  {id:'anrede', n:2, icon:'👋', title:'Anreden', page:'S. 12',
    box:'Das Komma steht nach Anreden. Eingeschobene Anreden werden durch ein Komma davor und danach abgegrenzt. Ist die Anrede nachgestellt, steht das Komma vor der Anrede.',
    text:'Auch Ausrufe wie „Hallo“ werden mit Komma abgetrennt. Wenn das Komma bei Anreden fehlt, kann sich die Bedeutung ändern: „Wir essen jetzt Opa.“ macht uns zu Kannibalen – „Wir essen jetzt, Opa.“ sagt Opa nur, dass das Essen fertig ist.',
    ex:['Herr Elsener, ich bin gut vorbereitet.', 'Dir, liebe Schwester, gratuliere ich zum Geburtstag.', 'Ich liebe dich, Julia.', 'Wir essen jetzt, Opa.'],
    tip:'Frag dich: Wird hier jemand angesprochen? Dann kommt der Name mit Kommas „eingepackt“.'},
  {id:'angabe', n:3, icon:'📅', title:'Mehrteilige Datums-, Wohnungs- und Literaturangaben', page:'S. 14',
    box:'Das Komma setzt man bei mehrteiligen Datums-, Wohnungs- und Literaturangaben.',
    text:'Ist die Angabe eingeschoben, ist das zweite Komma freiwillig. Werden die Teile durch eine Präposition (an, auf, in …) angeschlossen, entfällt das Komma.',
    ex:['Die Redaktion befindet sich in Zürich, Falkenstrasse 11.', 'Der Brief wird am Dienstag, dem 7. April(,) ausgeliefert.', 'Die Redaktion befindet sich in Zürich an der Falkenstrasse 11.'],
    tip:'„in Worms, Hauptstrasse 6“ → Komma. „in Worms an der Hauptstrasse 6“ → kein Komma, weil „an“ die Teile verbindet.'},
  {id:'teil', n:4, icon:'🧩', title:'Teilsätze (Haupt- und Nebensätze)', page:'S. 16–18',
    box:'Das Komma trennt Teilsätze voneinander ab.',
    text:'Ein Teilsatz hat ein eigenes konjugiertes Verb. Nebensätze beginnen oft mit weil, dass, ob, wenn, als, nachdem, bevor, obwohl, damit, indem, bis, wo, was oder einem Relativpronomen (der, die, das …). Ein eingeschobener Nebensatz bekommt ein Komma davor UND danach.',
    ex:['Lukas schreibt, Herr Thommen lektoriert.', 'Dass er hustet, ist alarmierend.', 'Weil es heiss ist, öffnet der Lehrer die Fenster.', 'Er fragt, ob du in München wohnst.', 'Der Hund, der so gut gehorcht, gehört mir.'],
    tip:'Bei Hauptsätzen mit „und“ / „oder“ darf ein Komma stehen, muss aber nicht: „Du kannst gehen(,) oder du kannst bleiben.“'},
  {id:'kein', n:5, icon:'🚫', title:'Vorsicht: Adverbiale bekommen kein Komma', page:'S. 17',
    box:'Satzglieder ohne eigenes konjugiertes Verb (wie? wo? wann? warum?) werden NICHT mit Komma abgetrennt – egal wie lang sie sind.',
    text:'„Wegen des Regens“, „trotz seiner gesunden Lebensweise“, „durch ständiges Wiederholen“ sind keine Teilsätze. Erst wenn ein konjugiertes Verb dazukommt („Da es regnete, …“), braucht es ein Komma.',
    ex:['Nach endlosen Debatten verliessen die Parlamentarier den Saal.', 'Im Gegensatz zu Mozart war Beethoven taub.', 'Wegen des Regens blieben sie zu Hause.'],
    tip:'Test: Steckt ein Verb mit Person drin (war, hat, regnete …)? Nein → kein Komma.'},
];

var K_SHEETS = [
  {id:'s11', page:11, rule:'paar', title:'Wortpaare', task:'Setze die Kommas an der richtigen Stelle.', write:3, items:[
    'Nicht nur Glück, sondern auch Können ist gefragt.',
    'Je höher das Einkommen, desto mehr Steuern zahlt man.',
    'Es ist zum einen eine gute Idee, zum anderen ein grosser Aufwand.',
    'Der Unterricht besteht teils aus Konversation, teils aus Grammatikübungen.',
    'Einerseits ist es ein harter Job, andererseits wird er gut bezahlt.',
    'Ob grün, ob gelb(,) spielt für mich keine Rolle.',
    'Je länger der Unterricht dauert, umso unkonzentrierter sind die Schüler.',
    'Der Kuchen ist halb Kirsche, halb Pfirsich.',
    'Ob er gewinnt, ob er verliert!, seine Fans unterstützen ihn.',
    'Sein Kommentar war halb ernst, halb lustig.',
    'Einerseits ist das Wetter gut, andererseits ist es zu windig zum Segeln.',
    'Die Ergebnisse sind teils ermutigend, teils besorgniserregend.',
  ]},
  {id:'s13', page:13, rule:'anrede', title:'Anreden', task:'Setze die Kommas an der richtigen Stelle.', write:3, items:[
    'Mortimer, komm doch zu meinem Geburtstag.',
    'Ich wünsche Ihnen, Herr Schneider, alles Gute zum Geburtstag.',
    'Frau Hildebrand, können wir die Kommaregeln repetieren?',
    'Ich habe dir das schon hundert Mal gesagt, Walter!',
    'Du und ich, mein lieber Freund, werden uns noch prächtig amüsieren.',
    'Schau, Klaus, so sollten wir das auch machen.',
    'Hallo, ist da jemand?',
    'Meine Herren, was kann ich für Sie tun?',
    'Hallo(,) Martin, kannst du mir bitte kurz helfen?',
    'Auf Wiedersehen, Herr Müller.',
    'Wir denken, Lisa, dass deine Idee ausgezeichnet ist.',
    'Markus, hast du die Unterlagen bereits geprüft?',
  ]},
  {id:'s15', page:15, rule:'angabe', title:'Datums-, Wohnungs- und Literaturangaben', task:'Setze die Kommas an der richtigen Stelle.', write:3, items:[
    'Was sagte Daja in *Nathan der Weise*, 1. Akt?',
    'Die Meldung wird in der Neuen Zürcher Zeitung, Seite 13(,) erscheinen.',
    'Ich treffe ihn am Dienstag, dem 12. März(,) im Sitzungssaal 3.',
    'Wir trafen uns gestern um 15 Uhr.',
    'Das Hotel liegt in Worms, Hauptstrasse 6.',
    'Das Hotel liegt in Worms an der Hauptstrasse 6.',
    'Schau im Duden, Auflage 21, Seite 78(,) nach.',
    'Herr Gutjahr aus dem Thurgau, Zilandweg 3(,) erhielt jeden Tag zahlreiche Mahnbriefe.',
    'Pauls Gedichte sind im *Falter*, Heft 03/2020(,) als Beispiel für moderne Lyrik erschienen.',
    'Die Anwaltskanzlei befindet sich in Zürich an der Lagerstrasse 23.',
    'Ich schicke das Buch am Donnerstag, dem 12. Mai(,) ab.',
    'Am Freitag, dem 24. Juni(,) feiere ich meinen Geburtstag.',
  ]},
  {id:'s19', page:'19–20', rule:'teil', title:'Teilsätze', task:'Setze die Kommas an der richtigen Stelle.', write:0, items:[
    'Weil mir langweilig war, rief ich meinen Freund an.',
    'Er schlug vor, dass ich zu ihm kommen solle.',
    'Ich fragte meine Mutter, die gerade kochte, ob ich gehen könne. Sie war einverstanden, sie wollte nur, dass ich um 6 wieder nach Hause komme.',
    'Nachdem ich an Adams Wohnungstür geklingelt hatte, ging sie auf(,) und sein Hund sprang auf mich zu.',
    'Wenn er mich so stürmisch begrüsst, ist mir immer etwas mulmig zumute.',
    'Bevor er mich fressen konnte, rief Adam ihn zurück.',
    'Nachdem Struppi sich beruhigt hatte, liess er sich von mir hinter den Schlappohren kraulen.',
    'Dann fragte mich Adam, ob ich das neueste Kunststück sehen wollte, das sie einstudiert hatten.',
    'Bevor ich etwas sagen konnte, brachte Struppi in seinem Maul drei kleine Bälle und legte sie vor Adams Füssen ab.',
    'Dieser nahm sie und begann(,) damit zu jonglieren. Als er zwischendurch immer einen Ball auf sein angezogenes Knie fallen liess und ihn von dort wieder nach oben kicken wollte, schnappte sich Struppi diesen Ball. Ich applaudierte.',
    'Nachdem er dieses Kunststück, das sehr beeindruckend war, zehnmal wiederholt hatte, wurde er müde und legte sich freiwillig in sein Körbchen.',
    'Wir verzogen uns in Adams Bastelkeller, weil wir noch etwas sägen und hämmern wollten.',
    'Als ich auf die Uhr sah, war es schon 5 vor 6. Ich beeilte mich, weil ich möglichst pünktlich nach Hause kommen wollte.',
    'Sein Husten ist alarmierend.',
    'Dass er hustet, ist alarmierend.',
    'Seinen Erfolg finde ich höchst erfreulich.',
    'Ich finde es höchst erfreulich, dass er Erfolg hat.',
    'Er nimmt alles, was er will, nach Hause.',
    'Wegen des Regens blieben sie zu Hause.',
    'Da es regnete, blieben sie zu Hause.',
    'Ich bleibe da, wo ich bin.',
    'Ich bleibe hier.',
    'Er ist sich der Tragweite seiner Fehler bewusst.',
    'Er ist sich bewusst, dass er Fehler von grosser Tragweite gemacht hat.',
    'Ich stelle mir bei diesem Anblick mehrere Fragen.',
    'Wir warten auf ein Wunder.',
    'Wir warten, bis du alles aufgeräumt hast.',
    'Obwohl Frank nie geraucht hat, ist er an einem Herzinfarkt gestorben.',
    'Trotz seiner gesunden Lebensweise starb Frank an einem Herzinfarkt.',
    'Die Kommaregeln, die wir bisher besprochen haben, sollte ich beherrschen.',
    'Kommaregeln lernt man am besten durch ständiges Wiederholen.',
    'Kommaregeln lernt man am besten, indem man sie ständig wiederholt.',
    'Man kann das tun, indem man sich mit Freunden zusammensetzt.',
    'Damit es funktioniert, müssen alle motiviert sein.',
    'Die Freunde, die einen abfragen und mit kommalosen Texten beliefern, korrigieren einen dann auch.',
    'Jede Korrektur wird mit einer Regel, die man bei Dr. Didaktikus gelernt hat, verteidigt.',
  ]},
];

// ─── Zusatzübungen (nicht von den Blättern) ─────────────────────────────────
// Neue Sätze zu denselben Regeln, damit Emma nicht nur die bekannten Sätze
// wiederholt. Hier mit deutscher Schreibung (ß). Eintrag = Text oder
// [Text, Erklärung, Regel-ID (falls abweichend vom Blatt)].
// Nicht im Druck-PDF (das enthält nur die Blätter).
var K_EXTRA = [
  {id:'xpaar', extra:true, page:'Extra', rule:'paar', title:'Wortpaare – neue Sätze', task:'Setze die Kommas an der richtigen Stelle.', items:[
    'Nicht nur Emma, sondern auch ihr Bruder spielt gern Fußball.',
    'Je mehr ich übe, desto besser werde ich.',
    'Einerseits habe ich Hunger, andererseits ist das Essen noch nicht fertig.',
    'Die Hausaufgaben waren teils leicht, teils schwer.',
    'Der Pulli ist halb rot, halb blau.',
    'Zum einen ist der Weg weit, zum anderen regnet es.',
    'Je später der Abend, desto müder die Kinder.',
    'Ob Regen, ob Sonne(,) ist mir egal.',
    'Wir fahren nicht nur ans Meer, sondern auch in die Berge.',
    'Je länger ich lese, umso spannender wird das Buch.',
    'Einerseits mag ich Katzen, andererseits bin ich allergisch gegen sie.',
    'Die Kinder waren teils begeistert, teils gelangweilt.',
  ]},
  {id:'xanrede', extra:true, page:'Extra', rule:'anrede', title:'Anreden – neue Sätze', task:'Setze die Kommas an der richtigen Stelle.', items:[
    'Emma, kommst du bitte zum Essen?',
    ['Kommst du bitte zum Essen, Emma?', 'Die Anrede steht am Ende – das Komma kommt davor.'],
    ['Weißt du, Henry, wo meine Schuhe sind?', 'Die Anrede „Henry“ ist eingeschoben: Komma davor und danach.'],
    'Liebe Oma, vielen Dank für das Geschenk!',
    ['Hallo(,) Frau Weber, wie geht es Ihnen?', 'Nach „Hallo“ darf ein Komma stehen. Nach der Anrede „Frau Weber“ muss eins stehen.'],
    'Ich habe dich lieb, Mama.',
    'Papa, kannst du mir bei den Hausaufgaben helfen?',
    'Wir müssen jetzt los, Kinder!',
    ['Das, liebe Klasse, war eine tolle Leistung.', 'Die Anrede „liebe Klasse“ ist eingeschoben: Komma davor und danach.'],
    'Herr Becker, darf ich das Fenster öffnen?',
    ['Ich glaube, Lena, du hast recht.', 'Die Anrede „Lena“ ist eingeschoben und wird mit zwei Kommas abgetrennt.'],
    ['Wir essen jetzt Kuchen.', 'Kein Komma: Der Kuchen wird nicht angesprochen, er wird gegessen.'],
  ]},
  {id:'xangabe', extra:true, page:'Extra', rule:'angabe', title:'Datum, Adresse, Buch – neue Sätze', task:'Setze die Kommas an der richtigen Stelle.', items:[
    'Wir wohnen in Frankfurt, Gartenstraße 12.',
    ['Wir wohnen in Frankfurt in der Gartenstraße 12.', 'Kein Komma: „in der“ verbindet die Teile der Adresse.'],
    'Am Montag, dem 3. März(,) beginnt das Schulfest.',
    ['Lies im Buch auf Seite 25 nach.', 'Kein Komma: „auf“ verbindet die Angabe.'],
    'Lies im Deutschbuch, Seite 25(,) nach.',
    'Das Konzert findet am Samstag, dem 20. Juni(,) statt.',
    'Die Bücherei ist in Offenbach, Marktplatz 3.',
    ['Die Bücherei ist in Offenbach am Marktplatz 3.', 'Kein Komma: „am“ verbindet die Teile der Adresse.'],
    'Das Gedicht steht in unserem Lesebuch, Kapitel 4, Seite 112.',
    ['Wir treffen uns am Freitag um 16 Uhr.', 'Kein Komma: „um 16 Uhr“ ist mit „um“ angeschlossen.'],
    'Am Dienstag, dem 9. Mai(,) schreiben wir die Arbeit.',
    'Herr Klein aus Mainz, Rosenweg 5(,) hat bei der Verlosung gewonnen.',
  ]},
  {id:'xteil', extra:true, page:'Extra', rule:'teil', title:'Teilsätze – neue Sätze', task:'Setze die Kommas an der richtigen Stelle.', items:[
    ['Ich bleibe zu Hause, weil ich krank bin.', '„weil ich krank bin“ ist ein Nebensatz (Verb „bin“).'],
    ['Als es klingelte, rannten alle Kinder auf den Hof.', '„Als es klingelte“ ist ein Nebensatz und steht vorne – danach Komma.'],
    ['Ich weiß nicht, ob morgen Sport ausfällt.', '„ob morgen Sport ausfällt“ ist ein indirekter Fragesatz.'],
    ['Mama sagt, dass wir um acht ins Bett müssen.', '„dass wir … müssen“ ist ein Nebensatz: Was sagt Mama?'],
    ['Das ist der Hund, der immer so laut bellt.', '„der immer so laut bellt“ ist ein Relativsatz.'],
    ['Das Buch, das du mir geschenkt hast, ist super spannend.', 'Der Relativsatz „das du mir geschenkt hast“ ist eingeschoben: Komma davor und danach.'],
    ['Wenn es morgen schneit, bauen wir einen Schneemann.', '„Wenn es morgen schneit“ ist ein Nebensatz (Bedingung).'],
    ['Obwohl ich müde war, habe ich weitergelesen.', '„Obwohl ich müde war“ ist ein Nebensatz (Gegengrund).'],
    ['Wir warten, bis der Bus kommt.', '„bis der Bus kommt“ ist ein Nebensatz (Zeit).'],
    ['Ich spiele Klavier(,) und meine Schwester singt.', 'Zwei Hauptsätze mit „und“: Das Komma darf stehen, muss aber nicht.'],
    ['Henry lacht, Emma kichert.', 'Zwei Hauptsätze ohne „und“ – dazwischen muss ein Komma stehen.'],
    ['Nachdem wir gegessen hatten, spielten wir Karten.', '„Nachdem wir gegessen hatten“ ist ein Nebensatz (Zeit).'],
    ['Er fragt, wann die Ferien beginnen.', '„wann die Ferien beginnen“ ist ein indirekter Fragesatz.'],
    ['Damit ich nichts vergesse, schreibe ich mir alles auf.', '„Damit ich nichts vergesse“ ist ein Nebensatz (Zweck).'],
    ['Die Lehrerin, die neu an unserer Schule ist, heißt Frau Sommer.', 'Der Relativsatz „die neu an unserer Schule ist“ ist eingeschoben: Komma davor und danach.'],
  ]},
  {id:'xkein', extra:true, page:'Extra', rule:'kein', title:'Komma oder nicht?', task:'Setze Kommas nur dort, wo sie hingehören. Manche Sätze brauchen keins!', items:[
    ['Wegen der Hitze haben wir hitzefrei.', 'Kein Komma: „Wegen der Hitze“ hat kein eigenes Verb.'],
    ['Weil es so heiß ist, haben wir hitzefrei.', '„Weil es so heiß ist“ hat ein eigenes Verb („ist“) – das ist ein Nebensatz.', 'teil'],
    ['Nach der Schule gehe ich zum Schwimmen.', 'Kein Komma: „Nach der Schule“ hat kein eigenes Verb.'],
    ['Nachdem die Schule aus ist, gehe ich zum Schwimmen.', '„Nachdem die Schule aus ist“ ist ein Nebensatz mit Verb („ist“).', 'teil'],
    ['Trotz des Regens spielten wir draußen.', 'Kein Komma: „Trotz des Regens“ hat kein eigenes Verb.'],
    ['Obwohl es regnete, spielten wir draußen.', '„Obwohl es regnete“ ist ein Nebensatz mit Verb („regnete“).', 'teil'],
    ['Vor dem Essen wasche ich mir die Hände.', 'Kein Komma: „Vor dem Essen“ hat kein eigenes Verb.'],
    ['Bevor ich esse, wasche ich mir die Hände.', '„Bevor ich esse“ ist ein Nebensatz mit Verb („esse“).', 'teil'],
    ['Mit einem lauten Knall platzte der Luftballon.', 'Kein Komma: „Mit einem lauten Knall“ ist nur ein Satzglied.'],
    ['Am Ende des langen und anstrengenden Schultags war ich total müde.', 'Kein Komma – auch wenn der Anfang lang ist: Er hat kein eigenes Verb.'],
    ['Beim Lesen im Bett schlafe ich oft ein.', 'Kein Komma: „Beim Lesen im Bett“ hat kein eigenes Verb.'],
    ['Wenn ich im Bett lese, schlafe ich oft ein.', '„Wenn ich im Bett lese“ ist ein Nebensatz mit Verb („lese“).', 'teil'],
  ]},
];

// Erklärungen für das gemischte Blatt (Teilsätze), Index = Satznummer − 1.
var WHY_S19 = {
  0:'„Weil mir langweilig war“ ist ein Nebensatz (Verb „war“). Er steht vorne – danach kommt das Komma.',
  1:'„dass ich zu ihm kommen solle“ ist ein Objektsatz: Was schlug er vor?',
  2:'„die gerade kochte“ ist ein eingeschobener Relativsatz (Komma davor und danach), „ob ich gehen könne“ ein indirekter Fragesatz. Im zweiten Satz trennen sich zwei Hauptsätze und der dass-Satz.',
  3:'„Nachdem … hatte“ ist ein Nebensatz. Vor „und sein Hund sprang“ darf ein Komma stehen (zwei Hauptsätze mit „und“), muss aber nicht.',
  4:'„Wenn er mich so stürmisch begrüsst“ ist ein Nebensatz (Konditionalsatz).',
  5:'„Bevor er mich fressen konnte“ ist ein Nebensatz (Temporalsatz).',
  6:'„Nachdem Struppi sich beruhigt hatte“ ist ein Nebensatz (Temporalsatz).',
  7:'„ob ich … sehen wollte“ ist ein indirekter Fragesatz, „das sie einstudiert hatten“ ein Relativsatz.',
  8:'Nur der Bevor-Satz wird abgetrennt. „brachte … und legte …“ hat dasselbe Subjekt (Struppi) – vor diesem „und“ kein Komma.',
  9:'„Als er … liess und … kicken wollte“ ist ein Nebensatz – Komma danach. Bei „begann damit zu jonglieren“ ist ein Komma erlaubt.',
  10:'„das sehr beeindruckend war“ ist ein eingeschobener Relativsatz, „Nachdem … hatte“ ein Nebensatz.',
  11:'„weil wir noch etwas sägen und hämmern wollten“ ist ein Nebensatz (Kausalsatz).',
  12:'„Als ich auf die Uhr sah“ und „weil ich … kommen wollte“ sind Nebensätze.',
  13:'Kein Komma: „Sein Husten“ ist nur ein Satzglied, kein Teilsatz.',
  14:'„Dass er hustet“ ist ein Subjektsatz (Wer/was ist alarmierend?) – danach Komma.',
  15:'Kein Komma: Der Satz hat nur ein konjugiertes Verb („finde“).',
  16:'„dass er Erfolg hat“ ist ein Subjektsatz.',
  17:'„was er will“ ist ein eingeschobener Relativsatz – Komma davor und danach.',
  18:'Kein Komma: „Wegen des Regens“ ist ein Adverbial ohne Verb.',
  19:'„Da es regnete“ ist ein Nebensatz (Kausalsatz).',
  20:'„wo ich bin“ ist ein Nebensatz (Lokalsatz).',
  21:'Kein Komma: nur ein Hauptsatz.',
  22:'Kein Komma: „der Tragweite seiner Fehler“ hat kein eigenes Verb.',
  23:'„dass er Fehler … gemacht hat“ ist ein Objektsatz (Wessen ist er sich bewusst?).',
  24:'Kein Komma: „bei diesem Anblick“ ist ein Adverbial ohne Verb.',
  25:'Kein Komma: „auf ein Wunder“ ist kein Teilsatz.',
  26:'„bis du alles aufgeräumt hast“ ist ein Nebensatz (Temporalsatz).',
  27:'„Obwohl Frank nie geraucht hat“ ist ein Nebensatz (Konzessivsatz).',
  28:'Kein Komma: „Trotz seiner gesunden Lebensweise“ ist ein Adverbial ohne Verb.',
  29:'„die wir bisher besprochen haben“ ist ein eingeschobener Relativsatz.',
  30:'Kein Komma: „durch ständiges Wiederholen“ ist ein Adverbial ohne Verb.',
  31:'„indem man sie ständig wiederholt“ ist ein Nebensatz (Modalsatz).',
  32:'„indem man sich … zusammensetzt“ ist ein Nebensatz (Modalsatz).',
  33:'„Damit es funktioniert“ ist ein Nebensatz (Finalsatz).',
  34:'„die einen abfragen und … beliefern“ ist ein eingeschobener Relativsatz.',
  35:'„die man bei Dr. Didaktikus gelernt hat“ ist ein eingeschobener Relativsatz.',
};

// ─── Sätze zerlegen ──────────────────────────────────────────────────────────
// Ergebnis: {words:[{w, it, sol:'req'|'opt'|'none'|'fixed', gap:bool}], …}
// sol beschreibt die Lücke NACH dem Wort. gap=false: dort kann man nichts
// setzen (Satzende, schon gedrucktes Komma).
function parseSentence(src){
  var toks = String(src).split(' ');
  var it = false, words = [];
  toks.forEach(function(t, i){
    var sol = 'none';
    if(/!,$/.test(t)){ sol = 'fixed'; t = t.slice(0, -2); }
    else if(/\(,\)$/.test(t)){ sol = 'opt'; t = t.slice(0, -3); }
    else if(/,$/.test(t)){ sol = 'req'; t = t.slice(0, -1); }
    var startIt = t.charAt(0)==='*', endIt = /\*[.,?!]*$/.test(t) && t.length>1;
    if(startIt){ it = true; t = t.slice(1); }
    var thisIt = it;
    if(endIt){ t = t.replace(/\*([.,?!]*)$/, '$1'); it = false; }
    var last = i===toks.length-1;
    // Hinter Satzende (. ? !) keine Lücke – außer bei Ordnungszahlen und Abkürzungen.
    var next = toks[i+1] || '';
    var ordinal = /^\d+\.$/.test(t) && /^\*?(Akt|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)/.test(next);
    var end = /[?!]$/.test(t) || (/\.$/.test(t) && !ordinal && t!=='Dr.');
    words.push({w:t, it:thisIt, sol:sol, gap:!last && !end && sol!=='fixed'});
  });
  return words;
}
function plainText(src, withSolution){
  return parseSentence(src).map(function(x){
    var c = x.sol==='fixed' ? ',' : (withSolution ? (x.sol==='req' ? ',' : x.sol==='opt' ? '(,)' : '') : '');
    return x.w + c;
  }).join(' ');
}

// Alle Übungssätze mit stabiler ID (Blatt + Nummer).
var K_ITEMS = [];
var K_ALL_SHEETS = K_SHEETS.concat(K_EXTRA);
K_ALL_SHEETS.forEach(function(s){
  s.items.forEach(function(e, i){
    var a = Array.isArray(e) ? e : [e];
    K_ITEMS.push({id:s.id+'-'+(i+1), sheet:s.id, nr:i+1, rule:a[2]||s.rule, t:a[0], why: a[1] || (s.id==='s19' ? WHY_S19[i] : null)});
  });
});
function itemById(id){ for(var i=0;i<K_ITEMS.length;i++) if(K_ITEMS[i].id===id) return K_ITEMS[i]; return null; }
function ruleById(id){ for(var i=0;i<K_RULES.length;i++) if(K_RULES[i].id===id) return K_RULES[i]; return null; }
function sheetById(id){ for(var i=0;i<K_ALL_SHEETS.length;i++) if(K_ALL_SHEETS[i].id===id) return K_ALL_SHEETS[i]; return null; }

// Standard-Erklärung, wenn der Satz keine eigene hat.
function whyText(item){
  if(item.why) return item.why;
  var words = parseSentence(item.t);
  var hasReq = words.some(function(x){ return x.sol==='req'; });
  var hasOpt = words.some(function(x){ return x.sol==='opt'; });
  var r = ruleById(item.rule);
  if(!hasReq) return 'Hier steht kein Komma. '+(item.rule==='angabe' ? 'Die Teile werden durch eine Präposition („an“, „um“) verbunden – dann entfällt das Komma.' : '');
  var s = r ? r.box : '';
  if(hasOpt) s += ' Das Komma in Klammern ist freiwillig.';
  return s;
}

// set: Objekt {Index: true} der gesetzten Kommas.
// Ergebnis je Lücke: 'ok' (Komma richtig), 'wrong' (Komma zu viel), 'miss'
// (Komma fehlt), 'opt' (freiwillig, egal was), '' (nichts und richtig so).
function gradeSentence(src, set){
  var words = parseSentence(src), marks = [], errors = 0, needed = 0;
  words.forEach(function(x, i){
    var on = !!(set && set[i]);
    var m = '';
    if(!x.gap) m = '';
    else if(x.sol==='req'){ needed++; if(on) m = 'ok'; else { m = 'miss'; errors++; } }
    else if(x.sol==='opt') m = on ? 'optset' : 'opt';
    else if(on){ m = 'wrong'; errors++; }
    marks.push(m);
  });
  return {marks:marks, errors:errors, needed:needed, ok:errors===0};
}

// ─── Welche Regel? (Quiz) ────────────────────────────────────────────────────
// Nur Sätze, in denen mindestens ein Pflicht-Komma steht; Antwort = Regel
// des Blatts. Für das Teilsatz-Blatt fragen wir „Teilsätze“.
function ruleQuizPool(){
  return K_ITEMS.filter(function(it){ return it.rule!=='kein' && parseSentence(it.t).some(function(x){ return x.sol==='req'; }) && it.t.length < 120; });
}

// ─── Fortschritt ─────────────────────────────────────────────────────────────
// p.it[id] = {n: Versuche, ok: richtige, last: 1|0}; p.sheets[id] = {best, done};
// p.own = [{rule, text, d}] eigene Sätze; p.day = {d, pts} Punkte-Deckel pro Tag.
function emptyProgress(){ return {v:1, ts:0, it:{}, sheets:{}, own:[], day:{d:'', pts:0}, rq:{n:0, ok:0}}; }
function kProgress(p){
  p = p || emptyProgress();
  var solved = K_ITEMS.filter(function(it){ return ((p.it||{})[it.id]||{}).ok > 0; }).length;
  var pct = Math.round(solved / K_ITEMS.length * 100);
  var bySheet = {};
  K_ALL_SHEETS.forEach(function(s){
    var ids = K_ITEMS.filter(function(it){ return it.sheet===s.id; });
    var ok = ids.filter(function(it){ return ((p.it||{})[it.id]||{}).ok > 0; }).length;
    bySheet[s.id] = {ok:ok, n:ids.length};
  });
  return {pct:pct, solved:solved, total:K_ITEMS.length, bySheet:bySheet};
}
function recordItem(p, id, ok){
  var it = Object.assign({}, p.it || {});
  var s = Object.assign({n:0, ok:0, last:0}, it[id] || {});
  s.n++; if(ok) s.ok++; s.last = ok ? 1 : 0; s.t = Date.now();
  it[id] = s;
  return Object.assign({}, p, {it:it});
}
// Gemischte Runde: erst nie geschaffte bzw. zuletzt falsche Sätze, dann der Rest.
function pickMix(p, n){
  var arr = K_ITEMS.slice().sort(function(){ return Math.random() - 0.5; });
  function prio(it){ var s = (p.it||{})[it.id]; if(!s) return 1; if(!s.last) return 0; if(!s.ok) return 0; return 2; }
  arr.sort(function(a, b){ return prio(a) - prio(b); });
  return arr.slice(0, n);
}

// Punkte: richtig beim ersten Versuch 2, Satz zum ersten Mal geschafft +3,
// höchstens 80 Punkte am Tag (Punkte werden nie abgezogen).
var DAY_CAP = 80;
function today(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function capPoints(p, pts){
  var day = p.day && p.day.d===today() ? p.day : {d:today(), pts:0};
  var give = Math.max(0, Math.min(pts, DAY_CAP - day.pts));
  return {give:give, p:Object.assign({}, p, {day:{d:day.d, pts:day.pts + give}})};
}

export {
  K_ALL_SHEETS, K_EXTRA, K_ITEMS, K_RULES, K_SHEETS, DAY_CAP,
  capPoints, emptyProgress, gradeSentence, itemById, kProgress, parseSentence, pickMix, plainText,
  recordItem, ruleById, ruleQuizPool, sheetById, today, whyText,
};

// ─── Speichern (wie Geschichte: localStorage + settings-Tabelle, neuere ts gewinnt)
import { HW_POST, SB_URL } from './config.js';
import { sbGet } from './api.js';
function lsKey(pid){ return 'deutsch_progress_'+pid; }
function loadLocal(pid){ try { var j = JSON.parse(localStorage.getItem(lsKey(pid))||'null'); return j && j.v ? j : null; } catch(e){ return null; } }
export function dLoad(pid){
  var local = loadLocal(pid);
  return sbGet('settings', 'key=eq.'+lsKey(pid)+'&select=value').then(function(d){
    var remote = null;
    if(Array.isArray(d) && d[0]){ try { remote = JSON.parse(d[0].value); } catch(e){} }
    var best = (remote && (!local || (remote.ts||0) >= (local.ts||0))) ? remote : local;
    return Object.assign(emptyProgress(), best || {});
  }).catch(function(){ return Object.assign(emptyProgress(), local || {}); });
}
export function dSave(pid, p, keepalive){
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
