// Wiederholung & Geschichten: Inhalte und Logik (Klasse 6, Englisch und Spanisch).
//
// Die Vokabelliste sind die Wörter, die in den bisherigen Übungen am häufigsten
// falsch waren (Stand 30.12.2026). Sie stehen in der Reihenfolge „schwierigste
// zuerst“. Die Geschichten benutzen möglichst viele davon.

var DAY_CAP = 60;
var ROUND_N = 12;

// Englisch: [Wort, Deutsch] bzw. für unregelmäßige Verben [Grundform, Deutsch, simple past]
var EN_WORDS = [
  ['set off','aufbrechen, loslaufen','set off'], ['hurt','wehtun, verletzen','hurt'], ['let','lassen','let'],
  ['bet','wetten','bet'], ['leave','verlassen, weggehen','left'], ['lead','führen','led'], ['cut','schneiden','cut'],
  ['wake up','aufwachen, aufwecken','woke up'], ['light','anzünden','lit'], ['hold','halten','held'],
  ['statement','Äußerung, Aussage'], ['write','schreiben','wrote'], ['mean','bedeuten, meinen','meant'],
  ['keep','(bei)behalten','kept'], ['get','bekommen','got'], ['embarrassing','peinlich, unangenehm'],
  ['choose','(aus)wählen','chose'], ['ride','reiten, (Rad) fahren','rode'], ['probably','wahrscheinlich'],
  ['learn','lernen, erfahren','learnt|learned'], ['drive','(Auto) fahren','drove'], ['break','(zer)brechen','broke'],
  ['suggestion','Vorschlag'], ['show','zeigen','showed'], ['sell','verkaufen','sold'], ['see','sehen','saw'],
  ['pay','(be)zahlen','paid'], ['be','sein','was|were|was/were'], ['upset','aufgeregt, bestürzt'],
  ['spend','(Geld) ausgeben, (Zeit) verbringen','spent'], ['lose','verlieren','lost'],
  ['lie','liegen, sich hinlegen','lay'], ['know','kennen, wissen','knew'], ['hide','(sich) verstecken','hid'],
  ['close','nah(e)'], ['annoying','ärgerlich, nervig'], ['serious','ernst'], ['even','selbst, sogar'],
  ['remember','sich erinnern; daran denken'], ['add','hinzufügen'], ['match','zuordnen'], ['worse','schlechter, schlimmer'],
  ['usual','gewöhnlich, üblich'], ['understand','verstehen','understood'], ['promise','versprechen'],
  ['meet','(sich) treffen','met'], ['how much','wie viel'], ['fly','fliegen','flew'], ['draw','zeichnen','drew'],
  ['burn','(ab)brennen','burnt|burned'], ['anyway','sowieso, jedenfalls'], ['already','schon, bereits'],
  ['suggest','vorschlagen'], ['prepare','vorbereiten'], ['invite','einladen'], ['disagree','nicht einverstanden sein'],
  ['compare','vergleichen'], ['accident','Unfall'], ['past','Vergangenheit'], ['wet','nass'], ['wear','(Kleidung) tragen','wore'],
];

// Spanisch: [Wort (Nomen mit Artikel), Deutsch]
var ES_WORDS = [
  ['nosotros|nosotras','wir'], ['el martes','(am) Dienstag'], ['el viernes','(am) Freitag'], ['la agenda','der Terminkalender'],
  ['uno','eins (beim Zählen)'], ['escuchar','hören, zuhören'], ['el rincón','die Ecke'], ['regular','geht so'],
  ['la letra','der Buchstabe'], ['el vecino|la vecina','der Nachbar / die Nachbarin'], ['el póster','das Poster'],
  ['quién|quiénes','wer?'], ['pues','also, na'], ['ellos|ellas','sie (Plural)'], ['el táper','die Brotdose'],
  ['descansar','sich ausruhen'], ['aquí','hier'], ['qué significa','Was bedeutet …?'], ['adiós','Tschüss!'],
  ['vosotros|vosotras','ihr'], ['la ciudad','die Stadt'], ['el patio','der Hof'], ['el altavoz','der Lautsprecher'],
  ['cuántos años tienes','Wie alt bist du?'], ['la mochila','der Rucksack'], ['la habitación','das Zimmer'],
  ['después','danach'], ['cómo','wie?'], ['qué tal','Wie geht’s?'], ['cómo te llamas','Wie heißt du?'],
  ['los deberes','die Hausaufgaben'], ['la pregunta','die Frage'], ['el amigo|la amiga','der Freund / die Freundin'],
  ['el sillón','der Sessel'], ['el parque','der Park'], ['el bolígrafo|el boli','der Kugelschreiber'],
  ['catorce','vierzehn'], ['de dónde','woher?'], ['siempre','immer'], ['seguro que','sicherlich, bestimmt'],
  ['la tienda','das Geschäft, der Laden'], ['la respuesta','die Antwort'], ['el estuche','die Federmappe'],
  ['el cuaderno','das Heft'], ['el barrio','das Stadtviertel'], ['quince','fünfzehn'], ['quedar','sich verabreden'],
  ['la regla','das Lineal'], ['el baño','das Bad, die Toilette'], ['el armario','der Schrank'],
  ['olvidar','vergessen'], ['la botella','die Flasche'], ['el lápiz','der (Blei-)Stift'], ['el jueves','(am) Donnerstag'],
  ['buscar','suchen'], ['la ropa','die Kleidung'], ['la pared','die Wand'], ['la estantería','das Regal'],
  ['el miércoles','(am) Mittwoch'], ['la alfombra','der Teppich'],
];

var WORDS = { en: EN_WORDS, es: ES_WORDS };

// Geschichten: s = [Satz, Übersetzung]; q = Fragen.
// Frage: {q, o:[…], a:Index} zum Auswählen oder {q, t:'Lösung|Alternative'} zum Schreiben.
var STORIES = {
en: [
{ id:'en1', icon:'🗺️', title:'The Lost Map', s:[
  ['On Saturday, Mia woke up very early.','Am Samstag wachte Mia sehr früh auf.'],
  ['She and her friend Ben wanted to go to an old castle near the town.','Sie und ihr Freund Ben wollten zu einer alten Burg in der Nähe der Stadt.'],
  ['They set off at eight o’clock with their bikes.','Sie brachen um acht Uhr mit ihren Fahrrädern auf.'],
  ['Ben held the map and led the way.','Ben hielt die Karte und ging voran.'],
  ['“I bet we will be there in an hour,” he said.','„Ich wette, wir sind in einer Stunde da“, sagte er.'],
  ['But then it started to rain, and the map got wet.','Aber dann fing es an zu regnen, und die Karte wurde nass.'],
  ['Ben could not read it any more. He was really upset.','Ben konnte sie nicht mehr lesen. Er war richtig aufgebracht.'],
  ['“Let me try,” said Mia. She remembered a tall tree next to the road.','„Lass mich versuchen“, sagte Mia. Sie erinnerte sich an einen hohen Baum neben der Straße.'],
  ['They rode to the tree, turned left and saw the castle.','Sie fuhren zum Baum, bogen links ab und sahen die Burg.'],
], q:[
  { q:'When did Mia and Ben set off?', o:['At seven o’clock','At eight o’clock','At nine o’clock'], a:1 },
  { q:'Who held the map?', o:['Mia','Ben','Ben’s dad'], a:1 },
  { q:'Why was Ben upset?', o:['The map got wet.','His bike was broken.','Mia was late.'], a:0 },
  { q:'How did they find the castle?', o:['They asked a man.','Mia remembered a tall tree.','They used a phone.'], a:1 },
  { q:'Simple past of “lead”: Ben ___ the way.', t:'led' },
  { q:'Simple past of “ride”: They ___ to the tree.', t:'rode' },
]},
{ id:'en2', icon:'🎂', title:'The Embarrassing Party', s:[
  ['Last Friday, Sam invited ten friends to a birthday party.','Letzten Freitag lud Sam zehn Freunde zu einer Geburtstagsparty ein.'],
  ['Sam’s mum prepared a big chocolate cake and lit twelve candles.','Sams Mutter bereitete einen großen Schokoladenkuchen vor und zündete zwölf Kerzen an.'],
  ['Sam wanted to show a new trick: cutting the cake with closed eyes.','Sam wollte einen neuen Trick zeigen: den Kuchen mit geschlossenen Augen schneiden.'],
  ['“That is probably not a good idea,” said Lily.','„Das ist wahrscheinlich keine gute Idee“, sagte Lily.'],
  ['But Sam did not listen. The cake fell off the table and broke into pieces.','Aber Sam hörte nicht. Der Kuchen fiel vom Tisch und zerbrach in Stücke.'],
  ['It was so embarrassing!','Es war so peinlich!'],
  ['Then the dog came and was even faster than Sam’s mum.','Dann kam der Hund und war sogar schneller als Sams Mutter.'],
  ['“Anyway,” Lily said, “I suggest we make pancakes.”','„Jedenfalls“, sagte Lily, „ich schlage vor, wir machen Pfannkuchen.“'],
  ['In the end, it was the best party of the year.','Am Ende war es die beste Party des Jahres.'],
], q:[
  { q:'How many candles did Sam’s mum light?', o:['Ten','Eleven','Twelve'], a:2 },
  { q:'What did Sam want to show?', o:['A new trick','A new dog','A new game'], a:0 },
  { q:'What did Lily think about the trick?', o:['It was a great idea.','It was probably not a good idea.','It was boring.'], a:1 },
  { q:'What did Lily suggest?', o:['Going home','Buying a cake','Making pancakes'], a:2 },
  { q:'Simple past of “light”: She ___ twelve candles.', t:'lit' },
  { q:'“peinlich” auf Englisch:', t:'embarrassing' },
]},
{ id:'en3', icon:'🐹', title:'Where Is Peanut?', s:[
  ['Tom has a hamster called Peanut.','Tom hat einen Hamster namens Peanut.'],
  ['On Tuesday, Tom left the cage open by accident.','Am Dienstag ließ Tom aus Versehen den Käfig offen.'],
  ['When he got home from school, the cage was empty.','Als er von der Schule nach Hause kam, war der Käfig leer.'],
  ['“Where did you hide, Peanut?” he asked.','„Wo hast du dich versteckt, Peanut?“, fragte er.'],
  ['He looked under the bed and behind the shelf, but he did not see him.','Er sah unter das Bett und hinter das Regal, aber er sah ihn nicht.'],
  ['His sister said, “I know a trick. Draw a way with pieces of apple.”','Seine Schwester sagte: „Ich kenne einen Trick. Leg mit Apfelstücken einen Weg.“'],
  ['Tom did not understand at first, but then he tried it.','Tom verstand zuerst nicht, aber dann probierte er es.'],
  ['At night, he heard a noise in his shoe.','In der Nacht hörte er ein Geräusch in seinem Schuh.'],
  ['Peanut lay there and slept. Tom promised to close the cage next time.','Peanut lag dort und schlief. Tom versprach, den Käfig nächstes Mal zu schließen.'],
], q:[
  { q:'When did Tom leave the cage open?', o:['On Tuesday','On Thursday','On Sunday'], a:0 },
  { q:'Whose idea was the trick with the apple?', o:['Tom’s mum','Tom’s sister','Tom’s teacher'], a:1 },
  { q:'Where was Peanut?', o:['Under the bed','Behind the shelf','In a shoe'], a:2 },
  { q:'What did Tom promise?', o:['To buy more apples','To close the cage','To clean his room'], a:1 },
  { q:'Simple past of “hide”: Peanut ___ very well.', t:'hid' },
  { q:'Simple past of “know”: His sister ___ a trick.', t:'knew' },
]},
{ id:'en4', icon:'🎆', title:'Bonfire Night', s:[
  ['Aisha is new in London. Her neighbour Oliver wants to show her Bonfire Night.','Aisha ist neu in London. Ihr Nachbar Oliver will ihr die Bonfire Night zeigen.'],
  ['“We celebrate it on the fifth of November,” he says.','„Wir feiern sie am fünften November“, sagt er.'],
  ['“People remember a man called Guy Fawkes and they light big fires.”','„Die Leute erinnern an einen Mann namens Guy Fawkes und zünden große Feuer an.“'],
  ['They are going to meet at the park at six o’clock.','Sie werden sich um sechs Uhr im Park treffen.'],
  ['Aisha is going to wear her warm red jacket.','Aisha wird ihre warme rote Jacke tragen.'],
  ['A man sells hot potatoes, and Aisha asks, “How much are they?”','Ein Mann verkauft heiße Kartoffeln, und Aisha fragt: „Wie viel kosten sie?“'],
  ['Oliver pays because Aisha has not got much money.','Oliver bezahlt, weil Aisha nicht viel Geld hat.'],
  ['Then the fireworks fly into the sky.','Dann fliegt das Feuerwerk in den Himmel.'],
  ['“This is more beautiful than I thought,” says Aisha.','„Das ist schöner, als ich dachte“, sagt Aisha.'],
], q:[
  { q:'When is Bonfire Night?', o:['5th November','5th December','31st October'], a:0 },
  { q:'Where are they going to meet?', o:['At school','At the park','At the station'], a:1 },
  { q:'What is Aisha going to wear?', o:['A blue coat','A red jacket','A green jumper'], a:1 },
  { q:'Who pays for the potatoes?', o:['Aisha','Oliver','Oliver’s mum'], a:1 },
  { q:'Comparative: The fireworks are ___ (beautiful) than she thought.', t:'more beautiful' },
  { q:'much oder many? Aisha has not got ___ money.', t:'much' },
]},
],
es: [
{ id:'es1', icon:'🏠', title:'La habitación de Lucía', s:[
  ['¡Hola! Me llamo Lucía y tengo doce años.','Hallo! Ich heiße Lucía und bin zwölf Jahre alt.'],
  ['Vivo en un barrio de Madrid.','Ich wohne in einem Stadtviertel von Madrid.'],
  ['Mi habitación es pequeña, pero mola mucho.','Mein Zimmer ist klein, aber echt cool.'],
  ['Hay una cama, un armario y una estantería con muchos libros.','Es gibt ein Bett, einen Schrank und ein Regal mit vielen Büchern.'],
  ['En la pared hay un póster de mi grupo favorito.','An der Wand hängt ein Poster meiner Lieblingsband.'],
  ['Al lado del armario hay un sillón rojo.','Neben dem Schrank steht ein roter Sessel.'],
  ['Mi gato siempre descansa en el sillón.','Meine Katze ruht sich immer im Sessel aus.'],
  ['Después del insti, hago los deberes y escucho música.','Nach der Schule mache ich die Hausaufgaben und höre Musik.'],
], q:[
  { q:'¿Cuántos años tiene Lucía?', o:['Once','Doce','Trece'], a:1 },
  { q:'¿Qué hay en la pared?', o:['Un póster','Una foto','Un reloj'], a:0 },
  { q:'¿Dónde está el sillón?', o:['Detrás de la cama','Al lado del armario','En el patio'], a:1 },
  { q:'¿Quién descansa en el sillón?', o:['El gato','El perro','El vecino'], a:0 },
  { q:'„das Regal“ (mit Artikel):', t:'la estantería' },
  { q:'Después del insti, Lucía hace los ___ . (Hausaufgaben)', t:'deberes' },
]},
{ id:'es2', icon:'🎒', title:'¿Dónde está la mochila?', s:[
  ['Es viernes por la mañana y Pablo busca su mochila.','Es ist Freitagmorgen und Pablo sucht seinen Rucksack.'],
  ['En la mochila están el estuche, dos cuadernos y el táper.','Im Rucksack sind die Federmappe, zwei Hefte und die Brotdose.'],
  ['— Mamá, ¿dónde está mi mochila?','— Mama, wo ist mein Rucksack?'],
  ['— Pues no sé. ¿Está en el baño?','— Na, ich weiß nicht. Ist er im Bad?'],
  ['Pablo mira en el baño, en el salón y debajo de la alfombra. ¡Nada!','Pablo schaut im Bad, im Wohnzimmer und unter den Teppich. Nichts!'],
  ['— Ay, seguro que está en casa de Nuria, la vecina.','— Oh, bestimmt ist er bei Nuria, der Nachbarin.'],
  ['Pablo siempre olvida cosas.','Pablo vergisst immer Sachen.'],
  ['Nuria abre la puerta: — ¡Buenos días! Aquí está tu mochila.','Nuria öffnet die Tür: — Guten Morgen! Hier ist dein Rucksack.'],
  ['— ¡Gracias! ¡Hasta luego!','— Danke! Bis später!'],
], q:[
  { q:'¿Qué día es?', o:['Martes','Jueves','Viernes'], a:2 },
  { q:'¿Qué NO está en la mochila?', o:['El estuche','La regla de Nuria','El táper'], a:1 },
  { q:'¿Dónde está la mochila?', o:['En el baño','En casa de Nuria','En el insti'], a:1 },
  { q:'¿Quién es Nuria?', o:['La vecina','La profesora','La hermana'], a:0 },
  { q:'„das Heft“ (mit Artikel):', t:'el cuaderno' },
  { q:'Pablo ___ (buscar, él) su mochila.', t:'busca' },
]},
{ id:'es3', icon:'🌳', title:'Quedamos en el parque', s:[
  ['Hoy es martes. Sofía y Diego quedan en el parque.','Heute ist Dienstag. Sofía und Diego verabreden sich im Park.'],
  ['— ¡Hola, Diego! ¿Qué tal?','— Hallo, Diego! Wie geht’s?'],
  ['— Regular. Tengo muchos deberes.','— Geht so. Ich habe viele Hausaufgaben.'],
  ['— ¿Qué haces por la tarde?','— Was machst du am Nachmittag?'],
  ['— Primero estudio en la biblioteca y después como un bocadillo.','— Zuerst lerne ich in der Bibliothek und danach esse ich ein belegtes Brötchen.'],
  ['— El jueves es el cumpleaños de Marta. ¡Apúntate!','— Am Donnerstag ist Martas Geburtstag. Mach mit!'],
  ['— ¿Dónde es la fiesta?','— Wo ist die Party?'],
  ['— En el patio de su casa. Hay música y un altavoz muy grande.','— Im Hof ihres Hauses. Es gibt Musik und einen sehr großen Lautsprecher.'],
  ['— ¡Mola! Entonces, hasta el jueves. ¡Adiós!','— Cool! Dann bis Donnerstag. Tschüss!'],
], q:[
  { q:'¿Qué día es hoy en la historia?', o:['Lunes','Martes','Miércoles'], a:1 },
  { q:'¿Qué tal está Diego?', o:['Muy bien','Regular','Fatal'], a:1 },
  { q:'¿Dónde estudia Diego?', o:['En la biblioteca','En su habitación','En el parque'], a:0 },
  { q:'¿Cuándo es el cumpleaños de Marta?', o:['El martes','El jueves','El sábado'], a:1 },
  { q:'„danach“ auf Spanisch:', t:'después' },
  { q:'Sofía y Diego ___ (quedar, ellos) en el parque.', t:'quedan' },
]},
{ id:'es4', icon:'🏪', title:'En mi barrio', s:[
  ['Nosotros somos Carlos y Elena, y vivimos en la misma ciudad.','Wir sind Carlos und Elena, und wir leben in derselben Stadt.'],
  ['En nuestro barrio hay un mercado, una heladería y una biblioteca.','In unserem Viertel gibt es einen Markt, eine Eisdiele und eine Bibliothek.'],
  ['También hay una tienda pequeña al lado del quiosco.','Es gibt auch einen kleinen Laden neben dem Kiosk.'],
  ['En la tienda compramos lápices, reglas y bolígrafos.','Im Laden kaufen wir Stifte, Lineale und Kugelschreiber.'],
  ['El señor de la tienda siempre pregunta: — ¿Qué tal, chicos?','Der Mann im Laden fragt immer: — Wie geht’s, Kinder?'],
  ['Los sábados comemos un helado en la heladería.','Samstags essen wir ein Eis in der Eisdiele.'],
  ['Elena tiene catorce años y Carlos tiene quince.','Elena ist vierzehn und Carlos ist fünfzehn.'],
  ['¿Y vosotros? ¿De dónde sois?','Und ihr? Woher seid ihr?'],
], q:[
  { q:'¿Dónde está la tienda?', o:['Al lado del quiosco','Detrás del insti','En el parque'], a:0 },
  { q:'¿Qué compran en la tienda?', o:['Helados','Lápices, reglas y bolígrafos','Ropa'], a:1 },
  { q:'¿Cuántos años tiene Elena?', o:['Doce','Catorce','Quince'], a:1 },
  { q:'¿Cuándo comen un helado?', o:['Los lunes','Los viernes','Los sábados'], a:2 },
  { q:'„wir“ auf Spanisch:', t:'nosotros|nosotras' },
  { q:'Nosotros ___ (vivir) en la misma ciudad.', t:'vivimos' },
]},
],
};

// ─── Antworten prüfen ────────────────────────────────────────────────────────
function norm(s){
  return String(s||'').toLowerCase().replace(/[¿?¡!.,;:…"„“”'’]/g,'').replace(/\s+/g,' ').trim();
}
function plain(s){ return norm(s).normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
var ARTICLE = /^(el|la|los|las|un|una|to) /;
// 'ok' | 'akzent' (nur Akzent/ñ falsch) | 'artikel' (Artikel fehlt oder falsch) | 'no'
function judge(typed, solution){
  var t = norm(typed), sols = String(solution).split('|').map(norm);
  if(!t) return 'no';
  if(sols.indexOf(t) >= 0 || (t.indexOf('to ') === 0 && sols.indexOf(t.slice(3)) >= 0)) return 'ok';
  if(sols.some(function(s){ return plain(s) === plain(t); })) return 'akzent';
  if(sols.some(function(s){ return ARTICLE.test(s) && plain(s).replace(ARTICLE,'') === plain(t).replace(ARTICLE,''); })) return 'artikel';
  return 'no';
}
function shown(solution){ return String(solution).split('|')[0]; }

// ─── Fortschritt ─────────────────────────────────────────────────────────────
// w[lang:Wort] = {n: richtig in Folge (erster Versuch), f: Fehler, ts}
// st[id] = {best, runs}
function emptyProgress(){ return {v:1, ts:0, w:{}, st:{}, day:{d:'', pts:0}}; }
function today(){ var d = new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
function wordKey(lang, w){ return lang+':'+w[0]; }
function recordWord(p, key, ok){
  var old = p.w[key] || {n:0, f:0};
  var w = Object.assign({}, p.w);
  w[key] = {n: ok ? old.n+1 : 0, f: old.f + (ok ? 0 : 1), ts: Date.now()};
  return Object.assign({}, p, {w:w});
}
// Sicher = zweimal in Folge im ersten Versuch richtig.
function sureCount(p, lang){
  return WORDS[lang].filter(function(w){ var r = p.w[wordKey(lang, w)]; return r && r.n >= 2; }).length;
}
// Runde: zuletzt falsche zuerst, dann neue (schwierigste zuerst), dann einmal
// richtige, zuletzt sichere (die am längsten nicht dran waren).
function pickRound(p, lang, n){
  function rank(w){
    var r = p.w[wordKey(lang, w)];
    if(!r) return 1;
    return r.n === 0 ? 0 : r.n === 1 ? 2 : 3;
  }
  return WORDS[lang].map(function(w, i){ var r = p.w[wordKey(lang, w)]; return {w:w, k:rank(w), ts:(r && r.ts) || 0, i:i}; })
    .sort(function(a, b){ return a.k - b.k || a.ts - b.ts || a.i - b.i; })
    .slice(0, n).map(function(x){ return x.w; })
    .map(function(w){ return {w:w, r:Math.random()}; }).sort(function(a, b){ return a.r - b.r; }).map(function(x){ return x.w; });
}
function capPoints(p, pts){
  var day = p.day && p.day.d === today() ? p.day : {d:today(), pts:0};
  var give = Math.max(0, Math.min(pts, DAY_CAP - day.pts));
  return {give:give, p:Object.assign({}, p, {day:{d:day.d, pts:day.pts + give}})};
}

export { DAY_CAP, ROUND_N, STORIES, WORDS, capPoints, emptyProgress, judge, pickRound, recordWord, shown, sureCount, today, wordKey };
